// Simpan otomatis (debounce) + status, dan bisa dipaksa selesai sebelum keluar.
const timers = new Map(), pending = new Map(), subs = new Set();
let idleTimer;
const notify = (st) => {
  subs.forEach((f) => f(st));
  clearTimeout(idleTimer);
  if (st === "saved") idleTimer = setTimeout(() => subs.forEach((f) => f("idle")), 2500);
};
const run = async (key) => {
  const fn = pending.get(key); if (!fn) return;
  pending.delete(key); timers.delete(key);
  let bad = false;
  try { const r = await fn(); bad = !!r?.error; } catch { bad = true; }
  if (bad) notify("error"); else if (pending.size === 0) notify("saved");
};
export function queueSave(key, fn, ms = 500) {
  clearTimeout(timers.get(key)); pending.set(key, fn); notify("saving");
  timers.set(key, setTimeout(() => run(key), ms));
}
export async function flushSaves() {
  await Promise.all([...pending.keys()].map((k) => { clearTimeout(timers.get(k)); return run(k); }));
}
export async function track(p) {
  notify("saving");
  try { const r = await p; notify(r?.error ? "error" : "saved"); return r; } catch { notify("error"); }
}
export function onSaveStatus(cb) { subs.add(cb); return () => subs.delete(cb); }
if (typeof window !== "undefined") {
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushSaves(); });
}
