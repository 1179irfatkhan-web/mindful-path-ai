import { cn } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";

type Mood = Database["public"]["Enums"]["mood_type"];

export const MOODS: { value: Mood; label: string; emoji: string; color: string }[] = [
  { value: "happy", label: "Happy", emoji: "😊", color: "var(--mood-happy)" },
  { value: "neutral", label: "Neutral", emoji: "😐", color: "var(--mood-neutral)" },
  { value: "sad", label: "Sad", emoji: "😔", color: "var(--mood-sad)" },
  { value: "stressed", label: "Stressed", emoji: "😣", color: "var(--mood-stressed)" },
  { value: "burnout", label: "Burnout", emoji: "🥵", color: "var(--mood-burnout)" },
];

export const moodScore: Record<Mood, number> = {
  happy: 5,
  neutral: 4,
  sad: 3,
  stressed: 2,
  burnout: 1,
};

export function MoodPicker({
  value,
  onChange,
  disabled,
}: {
  value: Mood | null;
  onChange: (m: Mood) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="Select your mood" className="grid grid-cols-5 gap-2">
      {MOODS.map((m) => {
        const active = value === m.value;
        return (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(m.value)}
            className={cn(
              "flex flex-col items-center gap-1 rounded-xl border border-border p-3 text-xs transition",
              active
                ? "scale-[1.03] border-primary/60 bg-primary/10 shadow-glow"
                : "hover:bg-white/5",
            )}
            style={active ? { boxShadow: `0 0 0 1px ${m.color}` } : undefined}
          >
            <span className="text-2xl" aria-hidden>
              {m.emoji}
            </span>
            <span>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}
