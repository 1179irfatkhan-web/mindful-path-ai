import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { analyzeJournalEntry, type JournalAnalysis } from "@/lib/wellness.functions";
import {
  ArrowLeft,
  Brain,
  Flame,
  Gauge,
  HeartPulse,
  Sparkles,
  Wind,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/journal/$id")({
  head: () => ({ meta: [{ title: "Entry — Mindspring" }] }),
  component: JournalEditor,
});

function JournalEditor() {
  const { id } = useParams({ from: "/_authenticated/journal/$id" });
  const qc = useQueryClient();
  const analyze = useServerFn(analyzeJournalEntry);

  const entry = useQuery({
    queryKey: ["journal", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_entries")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [exam, setExam] = useState<string>("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (entry.data) {
      setTitle(entry.data.title);
      setContent(entry.data.content);
      setDirty(false);
    }
  }, [entry.data]);

  useEffect(() => {
    supabase.from("profiles").select("exam").maybeSingle().then(({ data }) => {
      if (data?.exam) setExam(data.exam);
    });
  }, []);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("journal_entries")
        .update({ title: title.trim() || "Untitled", content })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Saved");
      setDirty(false);
      qc.invalidateQueries({ queryKey: ["journal", id] });
      qc.invalidateQueries({ queryKey: ["journal-list"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed"),
  });

  const run = useMutation({
    mutationFn: async () => {
      if (dirty) await save.mutateAsync();
      return analyze({ data: { entryId: id, exam: exam || undefined } });
    },
    onSuccess: () => {
      toast.success("Analysis complete");
      qc.invalidateQueries({ queryKey: ["journal", id] });
      qc.invalidateQueries({ queryKey: ["journal-30d"] });
      qc.invalidateQueries({ queryKey: ["journal-list"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "AI analysis failed"),
  });

  const analysis = entry.data?.analysis as JournalAnalysis | null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/journal"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> All entries
      </Link>

      <section className="glass rounded-2xl p-6">
        <Input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setDirty(true);
          }}
          placeholder="Title"
          maxLength={120}
          className="border-0 bg-transparent text-xl font-semibold focus-visible:ring-0"
        />
        <Textarea
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            setDirty(true);
          }}
          placeholder="Pour it out. Nobody else can read this."
          rows={14}
          className="mt-3 resize-none border-0 bg-transparent focus-visible:ring-0"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {content.length} chars · {dirty ? "Unsaved" : "Saved"}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => save.mutate()}
              disabled={save.isPending || !dirty}
            >
              Save
            </Button>
            <Button onClick={() => run.mutate()} disabled={run.isPending || !content.trim()}>
              <Sparkles className="h-4 w-4" />{" "}
              {run.isPending ? "Analyzing..." : "Analyze with AI"}
            </Button>
          </div>
        </div>
      </section>

      {analysis && (
        <section className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat icon={Gauge} label="Wellness" value={`${analysis.wellness_score}/100`} />
            <Stat icon={HeartPulse} label="Stress" value={`${analysis.stress_level}/10`} />
            <Stat icon={Flame} label="Burnout" value={`${analysis.burnout_risk}/10`} />
            <Stat icon={Brain} label="Motivation" value={`${analysis.motivation_level}/10`} />
          </div>

          <Panel title="What we noticed" icon={Brain}>
            <p className="text-sm text-muted-foreground">{analysis.summary}</p>
            <p className="mt-3 text-xs uppercase tracking-wide text-muted-foreground">
              Emotion: <span className="text-foreground">{analysis.emotion}</span>
            </p>
            {analysis.triggers.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {analysis.triggers.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-destructive/15 px-2 py-1 text-xs text-destructive"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
          </Panel>

          <div className="grid gap-3 md:grid-cols-2">
            <RecGroup title="Coping strategies" icon={HeartPulse} items={analysis.recommendations.coping} />
            <RecGroup title="Breathing" icon={Wind} items={analysis.recommendations.breathing} />
            <RecGroup title="Mindfulness" icon={Sparkles} items={analysis.recommendations.mindfulness} />
            <RecGroup title="Study tweaks" icon={Brain} items={analysis.recommendations.study} />
            <RecGroup
              title="Motivation"
              icon={Flame}
              items={analysis.recommendations.motivation}
            />
          </div>

          {analysis.needs_support && (
            <div className="rounded-2xl border border-destructive/50 bg-destructive/10 p-5 text-sm">
              <strong>You don't have to carry this alone.</strong> If thoughts feel heavy or
              unsafe, please reach out: <em>iCall</em> +91 9152987821 or{" "}
              <em>Vandrevala Foundation</em> 1860 2662 345 (24/7, free).
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <div className="mt-1 text-xl font-semibold">{value}</div>
    </div>
  );
}

function Panel({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="glass rounded-2xl p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="h-4 w-4 text-primary" /> {title}
      </h2>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function RecGroup({
  title,
  icon: Icon,
  items,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: string[];
}) {
  if (!items?.length) return null;
  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="h-4 w-4 text-accent" /> {title}
      </h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </div>
  );
}
