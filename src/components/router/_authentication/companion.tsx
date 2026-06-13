import { createFileRoute, useNavigate, Outlet, Link, useRouterState } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { createChatThread, deleteChatThread } from "@/lib/wellness.functions";
import { format } from "date-fns";
import { MessageCircleHeart, Plus, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/companion")({
  head: () => ({ meta: [{ title: "Companion — Mindspring" }] }),
  component: CompanionLayout,
});

function CompanionLayout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const create = useServerFn(createChatThread);
  const remove = useServerFn(deleteChatThread);

  const threads = useQuery({
    queryKey: ["threads"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_threads")
        .select("id, title, updated_at")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const newThread = useMutation({
    mutationFn: () => create({ data: {} }),
    onSuccess: (t) => {
      qc.invalidateQueries({ queryKey: ["threads"] });
      navigate({ to: "/companion/$threadId", params: { threadId: t.id } });
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["threads"] });
      if (pathname.includes(id)) navigate({ to: "/companion" });
    },
  });

  const onIndex = pathname === "/companion" || pathname === "/companion/";

  return (
    <div className="grid h-[calc(100vh-3rem)] gap-4 md:h-[calc(100vh-5rem)] md:grid-cols-[260px_1fr]">
      <aside className="glass flex flex-col rounded-2xl p-3">
        <Button
          onClick={() => newThread.mutate()}
          disabled={newThread.isPending}
          className="w-full justify-center"
        >
          <Plus className="h-4 w-4" /> New chat
        </Button>
        <ul className="mt-3 flex-1 space-y-1 overflow-y-auto">
          {threads.data?.length === 0 && (
            <li className="px-2 py-6 text-center text-xs text-muted-foreground">
              No conversations yet
            </li>
          )}
          {threads.data?.map((t) => {
            const active = pathname.includes(t.id);
            return (
              <li key={t.id} className="flex items-center gap-1">
                <Link
                  to="/companion/$threadId"
                  params={{ threadId: t.id }}
                  className={`flex-1 truncate rounded-lg px-3 py-2 text-sm ${
                    active ? "bg-primary/15 text-foreground" : "text-muted-foreground hover:bg-white/5"
                  }`}
                >
                  {t.title}
                  <span className="block text-[10px] text-muted-foreground">
                    {format(new Date(t.updated_at), "MMM d, h:mm a")}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Delete chat?")) del.mutate(t.id);
                  }}
                  className="rounded-md p-2 text-muted-foreground hover:bg-white/5 hover:text-destructive"
                  aria-label="Delete chat"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      <section className="glass overflow-hidden rounded-2xl">
        {onIndex ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-10 text-center">
            <MessageCircleHeart className="h-10 w-10 text-primary" />
            <h2 className="text-xl font-semibold">Your AI Companion</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              An empathetic listener tuned for aspirants. Vent, ask for a study reset, or work
              through a tough moment. Not a substitute for professional care.
            </p>
            <Button onClick={() => newThread.mutate()} disabled={newThread.isPending}>
              Start a conversation
            </Button>
          </div>
        ) : (
          <Outlet />
        )}
      </section>
    </div>
  );
}
