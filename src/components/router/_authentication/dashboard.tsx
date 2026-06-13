import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { moodScore, MOODS } from "@/components/mood-picker";
import { Brain, Flame, HeartPulse, Sparkles, TrendingUp } from "lucide-react";
import { format, subDays } from "date-fns";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Mindspring" }] }),
  component: Dashboard,
});

function Dashboard() {
  const since = subDays(new Date(), 30).toISOString();

  const moods = useQuery({
    queryKey: ["mood-30d"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mood_entries")
        .select("mood, logged_at")
        .gte("logged_at", since)
        .order("logged_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const journals = useQuery({
    queryKey: ["journal-30d"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_entries")
        .select("created_at, wellness_score, stress_level, burnout_risk, motivation_level, triggers")
        .gte("created_at", since)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const moodSeries =
    moods.data?.map((m) => ({
      date: format(new Date(m.logged_at), "MMM d"),
      mood: moodScore[m.mood],
    })) ?? [];

  const journalSeries =
    journals.data?.map((j) => ({
      date: format(new Date(j.created_at), "MMM d"),
      stress: j.stress_level ?? 0,
      burnout: j.burnout_risk ?? 0,
      motivation: j.motivation_level ?? 0,
      wellness: j.wellness_score ?? 0,
    })) ?? [];

  const triggerCounts = new Map<string, number>();
  journals.data?.forEach((j) => {
    (j.triggers ?? []).forEach((t) => triggerCounts.set(t, (triggerCounts.get(t) ?? 0) + 1));
  });
  const triggers = Array.from(triggerCounts.entries())
    .map(([trigger, count]) => ({ trigger, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const weeklyWellness =
    journals.data && journals.data.length
      ? Math.round(
          journals.data
            .filter((j) => new Date(j.created_at) > subDays(new Date(), 7))
            .reduce((acc, j, _, arr) => acc + (j.wellness_score ?? 0) / arr.length, 0),
        )
      : null;

  const avgMood = moodSeries.length
    ? (moodSeries.reduce((a, m) => a + m.mood, 0) / moodSeries.length).toFixed(1)
    : "—";

  const latestBurnout = journals.data?.at(-1)?.burnout_risk ?? null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Your wellness, at a glance</h1>
        <p className="mt-1 text-sm text-muted-foreground">Last 30 days</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <InsightCard
          icon={Sparkles}
          label="Weekly wellness score"
          value={weeklyWellness !== null ? `${weeklyWellness}/100` : "—"}
        />
        <InsightCard icon={HeartPulse} label="Avg mood (1-5)" value={avgMood} />
        <InsightCard
          icon={Flame}
          label="Burnout risk (latest)"
          value={latestBurnout !== null ? `${latestBurnout}/10` : "—"}
        />
        <InsightCard
          icon={TrendingUp}
          label="Journals logged"
          value={String(journals.data?.length ?? 0)}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card title="Mood trend">
          {moodSeries.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={moodSeries}>
                <CartesianGrid strokeOpacity={0.08} />
                <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} />
                <YAxis domain={[1, 5]} stroke="var(--muted-foreground)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="mood"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState label="Log a mood to see your trend" />
          )}
        </Card>

        <Card title="Stress, burnout & motivation">
          {journalSeries.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={journalSeries}>
                <CartesianGrid strokeOpacity={0.08} />
                <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} />
                <YAxis domain={[0, 10]} stroke="var(--muted-foreground)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
                <Line type="monotone" dataKey="stress" stroke="var(--chart-4)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="burnout" stroke="var(--destructive)" strokeWidth={2} dot={false} />
                <Line
                  type="monotone"
                  dataKey="motivation"
                  stroke="var(--chart-3)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState label="Write & analyze a journal to see insights" />
          )}
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card title="Top stress triggers">
          {triggers.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={triggers}>
                <CartesianGrid strokeOpacity={0.08} />
                <XAxis dataKey="trigger" stroke="var(--muted-foreground)" fontSize={11} />
                <YAxis allowDecimals={false} stroke="var(--muted-foreground)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="count" fill="var(--accent)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState label="Triggers appear after journal analysis" />
          )}
        </Card>

        <Card title="Mood distribution">
          <ul className="space-y-3 pt-2">
            {MOODS.map((m) => {
              const count = moods.data?.filter((x) => x.mood === m.value).length ?? 0;
              const total = moods.data?.length ?? 0;
              const pct = total ? Math.round((count / total) * 100) : 0;
              return (
                <li key={m.value}>
                  <div className="flex justify-between text-sm">
                    <span>
                      {m.emoji} {m.label}
                    </span>
                    <span className="text-muted-foreground">
                      {count} · {pct}%
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/5">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, background: m.color }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>

      <Card title="What this means" icon={Brain}>
        <p className="text-sm text-muted-foreground">
          Your dashboard updates as you log moods and journal. Use the AI analysis in your
          journal entries to surface hidden triggers, and chat with your Companion when you
          need a thinking partner. None of this replaces professional care — if you're
          struggling, please reach out to a counsellor or call iCall (+91 9152987821).
        </p>
      </Card>
    </div>
  );
}

function InsightCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
    </div>
  );
}

function Card({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="glass rounded-2xl p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        {Icon ? <Icon className="h-4 w-4" /> : null}
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="grid h-[200px] place-items-center text-sm text-muted-foreground">
      {label}
    </div>
  );
}
