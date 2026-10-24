"use client";

import { useEffect, useState } from "react";
import type { Platform } from "@/types/api";

type Recent = { title: string; platform: Platform; at: number };
const KEY = "zyren-recent";

export default function RecentList() {
  const [items, setItems] = useState<Recent[]>([]);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Recent[];
      window.setTimeout(() => setItems(Array.isArray(stored) ? stored.slice(0, 10) : []), 0);
    } catch {
      window.setTimeout(() => setItems([]), 0);
    }
  }, []);
  if (!items.length) return null;
  return <section aria-labelledby="recent-title" className="recent-list">
    <div className="result-heading"><h2 id="recent-title">Recent downloads</h2><button type="button" onClick={() => { localStorage.removeItem(KEY); setItems([]); }}>Clear</button></div>
    <ul>{items.map((item) => <li key={`${item.at}-${item.title}`}>{item.title} <span>{item.platform}</span></li>)}</ul>
  </section>;
}

export function addRecent(item: Omit<Recent, "at">) {
  try {
    const current = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Recent[];
    localStorage.setItem(KEY, JSON.stringify([{ ...item, at: Date.now() }, ...current].slice(0, 10)));
  } catch {
    // localStorage is optional and can be unavailable in private browsing.
  }
}
