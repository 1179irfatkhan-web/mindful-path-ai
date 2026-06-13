import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const EXAMS = ["JEE", "NEET", "UPSC", "CAT", "GATE", "CUET", "Other"];

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — Mindspring" }] }),
  component: Profile,
});

function Profile() {
  const qc = useQueryClient();
  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, exam")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const me = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await supabase.auth.getUser()).data.user,
  });

  const [name, setName] = useState("");
  const [exam, setExam] = useState("");

  useEffect(() => {
    if (profile.data) {
      setName(profile.data.display_name ?? "");
      setExam(profile.data.exam ?? "");
    }
  }, [profile.data]);

  const save = useMutation({
    mutationFn: async () => {
      if (!me.data) throw new Error("Not signed in");
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: me.data.id, display_name: name.trim() || null, exam: exam || null });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Profile updated");
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          We use your exam to make AI insights more relevant.
        </p>
      </header>

      <section className="glass space-y-4 rounded-2xl p-6">
        <div className="space-y-1.5">
          <Label>Email</Label>
          <Input value={me.data?.email ?? ""} disabled />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="name">Display name</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Preparing for</Label>
          <Select value={exam} onValueChange={setExam}>
            <SelectTrigger>
              <SelectValue placeholder="Pick an exam" />
            </SelectTrigger>
            <SelectContent>
              {EXAMS.map((e) => (
                <SelectItem key={e} value={e}>
                  {e}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending ? "Saving..." : "Save changes"}
        </Button>
      </section>
    </div>
  );
}
