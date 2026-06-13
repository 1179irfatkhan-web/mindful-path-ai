import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { format } from "date-fns";
import { Plus, Sparkles, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/journal")({
  head: () => ({ meta: [{ title: "Journal — Mindspring" }] }),
  component: JournalList,
});

function JournalList() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const entries = useQuery({
    queryKey: ["journal-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_entries")
        .select("id, title, content, emotion, wellness_score, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("journal_entries")
        .insert({
          user_id: userData.user.id,
          title: format(new Date(), "MMM d, yyyy"),
          content: "",
        })
        .select("id")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (row) => {
      qc.invalidateQueries({ queryKey: ["journal-list"] });
      navigate({ to: "/journal/$id", params: { id: row.id } });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("journal_entries").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Entry deleted");
      qc.invalidateQueries({ queryKey: ["journal-list"] });
    },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Journal</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Write it out. Let AI surface what's underneath.
          </p>
        </div>
        <Button onClick={() => create.mutate()} disabled={create.isPending}>
          <Plus className="h-4 w-4" /> New entry
        </Button>
      </header>

      <ul className="space-y-3">
        {entries.isLoading && <li className="text-sm text-muted-foreground">Loading…</li>}
        {entries.data?.length === 0 && (
          <li className="glass rounded-2xl p-8 text-center text-sm text-muted-foreground">
            Your first entry starts your story. Tap “New entry” above.
          </li>
        )}
        {entries.data?.map((e) => (
          <li key={e.id} className="glass rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <Link
                to="/journal/$id"
                params={{ id: e.id }}
                className="flex-1 min-w-0"
              >
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-semibold">{e.title}</h2>
                  {e.emotion && (
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary">
                      {e.emotion}
                    </span>
                  )}
                  {e.wellness_score !== null && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent-foreground">
                      <Sparkles className="h-3 w-3" /> {e.wellness_score}/100
                    </span>
                  )}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {e.content || "Empty entry"}
                </p>
                <time className="mt-2 block text-xs text-muted-foreground">
                  {format(new Date(e.created_at), "MMM d, yyyy · h:mm a")}
                </time>
              </Link>
              <button
                onClick={() => {
                  if (confirm("Delete this entry?")) del.mutate(e.id);
                }}
                className="rounded-md p-2 text-muted-foreground hover:bg-white/5 hover:text-destructive"
                aria-label="Delete entry"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
