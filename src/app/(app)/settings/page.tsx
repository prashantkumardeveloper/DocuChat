"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Palette, Save, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { ContactSupportSection } from "@/components/contact-support-section";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/input";

export default function SettingsPage() {
  const { setTheme } = useTheme();
  const [themePref, setThemePref] = React.useState<"light" | "dark" | "system">("system");
  const [ragTopK, setRagTopK] = React.useState(6);
  const [ragMinSimilarity, setRagMinSimilarity] = React.useState(0.25);
  const [responseStyle, setResponseStyle] = React.useState<
    "concise" | "balanced" | "detailed"
  >("balanced");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        const prefs = data.user?.preferences;
        if (prefs) {
          setThemePref(prefs.theme ?? "system");
          setRagTopK(prefs.ragTopK ?? 6);
          setRagMinSimilarity(prefs.ragMinSimilarity ?? 0.25);
          setResponseStyle(prefs.responseStyle ?? "balanced");
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          theme: themePref,
          ragTopK,
          ragMinSimilarity,
          responseStyle,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to save settings.");
      }
      setTheme(themePref);
      toast.success("Workspace & RAG settings saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Settings</h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          Customize theme preferences and tune the RAG retrieval & generation
          pipeline.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-[var(--primary)]" />
              Appearance
            </CardTitle>
            <CardDescription>
              Choose how DocuChat renders across your devices.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            {(["light", "dark", "system"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setThemePref(option);
                  setTheme(option);
                }}
                className={`rounded-xl border p-3.5 text-left text-sm font-medium capitalize transition-colors cursor-pointer ${
                  themePref === option
                    ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                    : "border-[var(--border)] hover:bg-[var(--accent)]"
                }`}
              >
                {option} Mode
              </button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-[var(--primary)]" />
              RAG Pipeline Tuning
            </CardTitle>
            <CardDescription>
              Control vector retrieval count, cosine similarity floor, and Gemini
              response verbosity.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="rag-topk">Top-K Retrieved Chunks</Label>
                <span className="font-mono text-xs font-semibold text-[var(--primary)]">
                  {ragTopK} chunks
                </span>
              </div>
              <input
                id="rag-topk"
                type="range"
                min={2}
                max={15}
                step={1}
                value={ragTopK}
                onChange={(e) => setRagTopK(Number(e.target.value))}
                className="w-full accent-[var(--primary)]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="rag-sim">Minimum Cosine Similarity Threshold</Label>
                <span className="font-mono text-xs font-semibold text-[var(--primary)]">
                  {(ragMinSimilarity * 100).toFixed(0)}%
                </span>
              </div>
              <input
                id="rag-sim"
                type="range"
                min={0.05}
                max={0.85}
                step={0.05}
                value={ragMinSimilarity}
                onChange={(e) => setRagMinSimilarity(Number(e.target.value))}
                className="w-full accent-[var(--primary)]"
              />
              <p className="text-xs text-[var(--muted-foreground)]">
                Higher thresholds reduce off-topic matches and prevent hallucinations.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="response-style">AI Response Style</Label>
              <select
                id="response-style"
                value={responseStyle}
                onChange={(e) =>
                  setResponseStyle(
                    e.target.value as "concise" | "balanced" | "detailed"
                  )
                }
                className="flex h-10 w-full rounded-xl border border-[var(--input)] bg-[var(--card)] px-3 text-sm"
              >
                <option value="concise">Concise (Quick bullet points)</option>
                <option value="balanced">Balanced (Clear & well-structured)</option>
                <option value="detailed">Detailed (In-depth analysis)</option>
              </select>
            </div>

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </CardContent>
        </Card>
      </form>

      <div className="space-y-3">
        <h2 className="text-lg font-bold">Contact & Support</h2>
        <ContactSupportSection compact />
      </div>
    </div>
  );
}
