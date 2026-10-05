// Pure helpers (safe to import anywhere) for the "green / red" colouring of
// inspected orders and items.

export type Tone = "ok" | "bad";

const SERIOUS = new Set(["MEDIUM", "HIGH"]);

// A finding row only counts once it has a description — addFinding creates
// blank rows that shouldn't turn an order red until they're filled in.
export function hasSeriousFinding(findings: { text: string; severity: string }[]): boolean {
  return findings.some((f) => f.text.trim() !== "" && SERIOUS.has(f.severity));
}

// null = nothing inspected yet. Only closed inspections count; "bad" wins
// over "ok" so a single medium/high finding colours the whole order red.
export function toneFromInspections(
  inspections: { status: string; findings: { text: string; severity: string }[] }[]
): Tone | null {
  const closed = inspections.filter((i) => i.status === "CLOSED");
  if (closed.length === 0) return null;
  return closed.some((i) => hasSeriousFinding(i.findings)) ? "bad" : "ok";
}

export const TONE_CLASSES: Record<Tone, string> = {
  ok: "bg-green-50 ring-green-300",
  bad: "bg-red-50 ring-red-300",
};
