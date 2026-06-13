import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Brain,
  HeartPulse,
  LineChart,
  MessageCircleHeart,
  NotebookPen,
  Sparkles,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mindspring — Mental Wellness for JEE, NEET, UPSC aspirants" },
      {
        name: "description",
        content:
          "AI-powered mood tracking, journaling and an empathetic companion for students preparing for JEE, NEET, UPSC, CAT, GATE and CUET.",
      },
    ],
  }),
  component: Landing,
});

const exams = ["JEE", "NEET", "UPSC", "CAT", "GATE", "CUET"];

const features = [
  {
    icon: HeartPulse,
    title: "Daily mood check-ins",
    desc: "Five-point mood tracker built for high-pressure exam routines.",
  },
  {
    icon: NotebookPen,
    title: "Reflective journaling",
    desc: "Write freely. We auto-save your story, history and growth.",
  },
  {
    icon: Brain,
    title: "AI emotion analysis",
    desc: "Gemini-powered insights on stress, burnout and hidden triggers.",
  },
  {
    icon: MessageCircleHeart,
    title: "Empathetic companion",
    desc: "Chat with an AI tuned for aspirants — never preachy, never clinical.",
  },
  {
    icon: LineChart,
    title: "Wellness analytics",
    desc: "Trend lines, weekly score, trigger map and actionable insights.",
  },
  {
    icon: Sparkles,
    title: "Personal recommendations",
    desc: "Coping strategies, breathing, mindfulness and study tweaks.",
  },
];

function Landing() {
  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-glow">
            <HeartPulse className="h-4 w-4 text-primary-foreground" />
          </span>
          Mindspring
        </Link>
        <nav className="flex items-center gap-3">
          <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground">
            Sign in
          </Link>
          <Link
            to="/auth"
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-glow transition hover:opacity-90"
          >
            Get started
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-6 pt-10 pb-24 text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-white/5 px-3 py-1 text-xs text-muted-foreground">
          <Sparkles className="h-3 w-3 text-primary" /> Built for Indian aspirants
        </div>
        <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          Your mind matters as much as your <span className="text-gradient">rank</span>.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
          Mindspring is a private mental wellness companion for students preparing for the
          toughest exams. Track mood, journal what's heavy, and let AI help you spot stress
          before it spirals.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/auth"
            className="rounded-full bg-primary px-6 py-3 font-medium text-primary-foreground shadow-glow"
          >
            Start free
          </Link>
          <Link
            to="/auth"
            className="rounded-full border border-border px-6 py-3 font-medium hover:bg-white/5"
          >
            I already have an account
          </Link>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
          {exams.map((e) => (
            <span key={e} className="rounded-full border border-border px-3 py-1">
              {e}
            </span>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, desc }) => (
          <article key={title} className="glass rounded-2xl p-6">
            <Icon className="h-6 w-6 text-primary" aria-hidden />
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
          </article>
        ))}
      </section>

      <footer className="border-t border-border/60 py-8 text-center text-xs text-muted-foreground">
        Mindspring is not a replacement for professional mental health care. If you're in
        crisis, please call iCall: +91 9152987821 or Vandrevala Foundation: 1860 2662 345.
      </footer>
    </main>
  );
}
