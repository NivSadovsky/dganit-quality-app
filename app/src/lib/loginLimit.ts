import "server-only";
import { headers } from "next/headers";

// Slows down guessing of login codes. In memory: the app runs as one instance.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 8;
const fails = new Map<string, number[]>();

export async function clientKey() {
  const h = await headers();
  // Set by the hosting proxy; the last X-Forwarded-For hop is the one it appended.
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",").pop()?.trim() ?? "unknown";
}

function recent(key: string) {
  const now = Date.now();
  const list = (fails.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length) fails.set(key, list);
  else fails.delete(key);
  return list;
}

export function isLocked(key: string) {
  return recent(key).length >= MAX_FAILS;
}

export function recordFailure(key: string) {
  fails.set(key, [...recent(key), Date.now()]);
}

export function clearFailures(key: string) {
  fails.delete(key);
}
