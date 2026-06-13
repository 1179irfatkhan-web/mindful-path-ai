import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider, requireLovableApiKey } from "./ai-gateway.server";

const ANALYSIS_MODEL = "google/gemini-3-flash-preview";

const AnalysisSchema = z.object({
  emotion: z.string(),
  stress_level: z.number().min(0).max(10),
  burnout_risk: z.number().min(0).max(10),
  motivation_level: z.number().min(0).max(10),
  wellness_score: z.number().min(0).max(100),
  triggers: z.array(z.string()).default([]),
  patterns: z.array(z.string()).default([]),
  recommendations: z.object({
    coping: z.array(z.string()).default([]),
    breathing: z.array(z.string()).default([]),
    mindfulness: z.array(z.string()).default([]),
    study: z.array(z.string()).default([]),
    motivation: z.array(z.string()).default([]),
  }),
  summary: z.string(),
  needs_support: z.boolean().default(false),
});

export type JournalAnalysis = z.infer<typeof AnalysisSchema>;

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model returned no JSON");
  return JSON.parse(raw.slice(start, end + 1));
}

export const analyzeJournalEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ entryId: z.string().uuid(), exam: z.string().optional() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: entry, error } = await supabase
      .from("journal_entries")
      .select("id, content, title")
      .eq("id", data.entryId)
      .eq("user_id", userId)
      .single();
    if (error || !entry) throw new Error("Journal entry not found");

    const gateway = createLovableAiGatewayProvider(requireLovableApiKey());
    const exam = data.exam ?? "competitive exam";
    const system = `You are an empathetic mental wellness analyst for Indian students preparing for ${exam}. Analyze the journal entry. Be supportive, never give medical diagnoses. Return STRICT JSON only — no prose, no markdown fences.`;
    const prompt = `Journal title: ${entry.title}\nEntry:\n${entry.content}\n\nReturn JSON with this exact shape:\n{\n  "emotion": string,\n  "stress_level": number 0-10,\n  "burnout_risk": number 0-10,\n  "motivation_level": number 0-10,\n  "wellness_score": number 0-100,\n  "triggers": string[],\n  "patterns": string[],\n  "recommendations": { "coping": string[], "breathing": string[], "mindfulness": string[], "study": string[], "motivation": string[] },\n  "summary": string,\n  "needs_support": boolean\n}`;

    const { text } = await generateText({
      model: gateway(ANALYSIS_MODEL),
      system,
      prompt,
      temperature: 0.6,
    });

    const analysis = AnalysisSchema.parse(extractJson(text));

    const { error: upErr } = await supabase
      .from("journal_entries")
      .update({
        analysis: analysis as never,
        wellness_score: analysis.wellness_score,
        stress_level: Math.round(analysis.stress_level),
        burnout_risk: Math.round(analysis.burnout_risk),
        motivation_level: Math.round(analysis.motivation_level),
        emotion: analysis.emotion,
        triggers: analysis.triggers,
      })
      .eq("id", data.entryId)
      .eq("user_id", userId);
    if (upErr) throw upErr;

    return analysis;
  });

export const createChatThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ title: z.string().min(1).max(120).optional() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: thread, error } = await context.supabase
      .from("chat_threads")
      .insert({ user_id: context.userId, title: data.title ?? "New conversation" })
      .select("id, title, created_at, updated_at")
      .single();
    if (error || !thread) throw error ?? new Error("Failed to create thread");
    return thread;
  });

export const deleteChatThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("chat_threads")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw error;
    return { ok: true };
  });
