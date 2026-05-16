// keeps track of which notifications the user has already seen
// using localStorage so it stays even after refresh

import Log from "../utils/logger";

const KEY = "viewed_notifs";

function getSet(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const saved = localStorage.getItem(KEY);
    if (!saved) return new Set();
    return new Set<string>(JSON.parse(saved));
  } catch {
    return new Set();
  }
}

function saveSet(s: Set<string>) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(Array.from(s)));
}

export function markAsViewed(id: string) {
  const s = getSet();
  if (!s.has(id)) {
    s.add(id);
    saveSet(s);
    Log("debug", "state", `marked ${id} as viewed`);
  }
}

export function markAllAsViewed(ids: string[]) {
  const s = getSet();
  ids.forEach((id) => s.add(id));
  saveSet(s);
  Log("info", "state", `marked ${ids.length} notifications as viewed`);
}

export function isViewed(id: string): boolean {
  return getSet().has(id);
}

export function getViewedIds(): Set<string> {
  return getSet();
}
