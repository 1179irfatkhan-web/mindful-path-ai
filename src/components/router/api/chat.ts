import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createClient } from "@supabase/supabase-js";
import {
  createLovableAiGatewayProvider,
  requireLovableApiKey,
} from "@/lib/ai-gateway.server";

const SYSTEM_PROMPT = `You are Mindspring, an empathetic mental wellness companion for students preparing for India's toughest competitive exams (JEE, NEET, UPSC, CAT, GATE, CUET).

GUIDELINES:
- Listen first. Validate feelings before offering anything else.
- Be warm, conversational, never preachy. Short paragraphs, plain language.
- Offer practical coping ideas, breathing, study resets, or perspective — when asked or clearly helpful.
- NEVER diagnose, prescribe, or claim to replace a therapist or doctor.
- If the user shows signs of self-harm, suicidal ideation, severe crisis, or abuse, gently encourage them to reach out for help:
  • iCall: +91 9152987821 (Mon–Sat, 8am–10pm)
  • Vandrevala Foundation: 1860 2662 345 (24/7, free)
  • Emergency: 112
- Respect privacy. Never ask for identifying details.
- Keep responses focused and human. Use markdown sparingly for lists when helpful.`;

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const authHeader = request.headers.get("authorization");
          const threadId = request.headers.get("x-thread-id");
          if (!authHeader?.startsWith("Bearer ") || !threadId) {
            return new Response("Unauthorized", { status: 401 });
          }
          const token = authHeader.slice(7);

          const SUPABASE_URL = process.env.SUPABASE_URL!;
          const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY!;
          const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
            global: { headers: { Authorization: `Bearer ${token}` } },
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data: claims, error: claimsErr } = await supabase.auth.getClaims(token);
          if (claimsErr || !claims?.claims?.sub) {
            return new Response("Unauthorized", { status: 401 });
          }
          const userId = claims.claims.sub as string;

          // Verify thread ownership
          const { data: thread } = await supabase
            .from("chat_threads")
            .select("id, title")
            .eq("id", threadId)
            .eq("user_id", userId)
            .single();
          if (!thread) return new Response("Thread not found", { status: 404 });

          const body = (await request.json()) as { messages?: UIMessage[] };
          if (!Array.isArray(body.messages)) {
            return new Response("messages required", { status: 400 });
          }

          const lastUser = [...body.messages].reverse().find((m) => m.role === "user");
          const lastUserText =
            lastUser?.parts.map((p) => (p.type === "text" ? p.text : "")).join("") ?? "";

          // Persist user message
          if (lastUserText) {
            await supabase.from("chat_messages").insert({
              thread_id: threadId,
              user_id: userId,
              role: "user",
              content: lastUserText,
            });
            // Title from first user message
            if (thread.title === "New conversation") {
              await supabase
                .from("chat_threads")
                .update({
                  title: lastUserText.slice(0, 60),
                  updated_at: new Date().toISOString(),
                })
                .eq("id", threadId);
            } else {
              await supabase
                .from("chat_threads")
                .update({ updated_at: new Date().toISOString() })
                .eq("id", threadId);
            }
          }

          const gateway = createLovableAiGatewayProvider(requireLovableApiKey());
          const result = streamText({
            model: gateway("google/gemini-3-flash-preview"),
            system: SYSTEM_PROMPT,
            messages: await convertToModelMessages(body.messages),
          });

          return result.toUIMessageStreamResponse({
            originalMessages: body.messages,
            onFinish: async ({ messages }) => {
              const finalAssistant = messages
                .filter((m) => m.role === "assistant")
                .at(-1);
              if (!finalAssistant) return;
              const text = finalAssistant.parts
                .map((p) => (p.type === "text" ? p.text : ""))
                .join("");
              if (!text.trim()) return;
              await supabase.from("chat_messages").insert({
                thread_id: threadId,
                user_id: userId,
                role: "assistant",
                content: text,
              });
            },
          });
        } catch (err) {
          console.error("[/api/chat]", err);
          const msg = err instanceof Error ? err.message : "Server error";
          return new Response(msg, { status: 500 });
        }
      },
    },
  },
});
