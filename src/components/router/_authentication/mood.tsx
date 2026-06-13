import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MOODS, MoodPicker } from "@/components/mood-picker";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { format } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

type Mood = Database["public"]["Enums"]["mood_type"];

export const Route = createFileRoute("/_authenticated/mood")({
  head: () => ({ meta: [{ title: "Mood — Mindspring" }] }),
  component: MoodPage,
});

function MoodPage() {
  const qc = useQueryClient();
  const [mood, setMood] = useState<Mood | null>(null);
  const [note, setNote] = useState("");

  const history = useQuery({
    queryKey: ["mood-history"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mood_entries")
        .select("id, mood, note, logged_at")
        .order("logged_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!mood) throw new Error("Pick a mood");
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Not signed in");
      const { error } = await supabase.from("mood_entries").insert({
        user_id: userData.user.id,
        mood,
        note: note.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Mood saved");
      setMood(null);
      setNote("");
      qc.invalidateQueries({ queryKey: ["mood-history"] });
      qc.invalidateQueries({ queryKey: ["mood-30d"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">How are you feeling?</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          A 10-second check-in. We'll track the pattern, you focus on prep.
        </p>
      </header>

      <section className="glass rounded-2xl p-6">
        <MoodPicker value={mood} onChange={setMood} disabled={save.isPending} />
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="(Optional) anything fueling this mood?"
          maxLength={500}
          className="mt-4"
        />
        <div className="mt-4 flex justify-end">
          <Button onClick={() => save.mutate()} disabled={!mood || save.isPending}>
            {save.isPending ? "Saving..." : "Log mood"}
          </Button>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-muted-foreground">Recent</h2>
        <ul className="mt-3 space-y-2">
          {history.isLoading && <li className="text-sm text-muted-foreground">Loading…</li>}
          {history.data?.length === 0 && (
            <li className="glass rounded-xl p-4 text-sm text-muted-foreground">
              No entries yet. Your first check-in starts the streak.
            </li>
          )}
          {history.data?.map((h) => {
            const m = MOODS.find((x) => x.value === h.mood)!;
            return (
              <li
                key={h.id}
                className="glass flex items-start gap-3 rounded-xl px-4 py-3"
              >
                <span className="text-2xl" aria-hidden>
                  {m.emoji}
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{m.label}</span>
                    <time className="text-xs text-muted-foreground">
                      {format(new Date(h.logged_at), "MMM d, h:mm a")}
                    </time>
                  </div>
                  {h.note && (
                    <p className="mt-1 text-sm text-muted-foreground">{h.note}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
