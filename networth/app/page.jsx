"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import Bisnis from "./bisnis";
import { Mascot, Confetti } from "./mascot";
import { queueSave, flushSaves, onSaveStatus, track } from "@/lib/autosave";

const BULAN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const rp = (n) => (n < 0 ? "-" : "") + "Rp" + Math.abs(Math.round(n || 0)).toLocaleString("id-ID");
const key = (y, m) => `${y}-${String(m).padStart(2, "0")}`;

export default function Home() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (session === undefined) return null;
  return session ? <App /> : <Login />;
}

function SaveBadge() {
  const [st, setSt] = useState("idle");
  useEffect(() => onSaveStatus(setSt), []);
  if (st === "idle") return null;
  const m = { saving: "⏳ Menyimpan…", saved: "✅ Tersimpan", error: "⚠️ Gagal menyimpan" };
  return <span role="status" className={`rounded-full px-3 py-1 text-xs font-bold border-2 border-ink ${st === "error" ? "bg-[#FFD3DA]" : "bg-white"}`}>{m[st]}</span>;
}

function Login() {
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setErr("");
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
    if (error) setErr("Email atau kata sandi salah.");
  };
  return (
    <main className="min-h-screen grid place-items-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 card p-7">
        <Mascot className="w-24 mx-auto" /><h1 className="text-3xl font-extrabold text-center">Catatan Hartaku</h1>
        <p className="text-dim">Hanya untuk kamu. Masuk untuk melihat catatanmu.</p>
        <input className="w-full field" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="w-full field" type="password" placeholder="Kata sandi" value={pw} onChange={(e) => setPw(e.target.value)} required />
        {err && <p className="text-rose text-sm">{err}</p>}
        <button className="sticker w-full rounded-full bg-[#FFD66B] text-ink font-bold py-2.5">Masuk</button>
      </form>
    </main>
  );
}

function App() {
  const [tab, setTab] = useState("target");
  const tabs = [["target", "🎯", "Target Harian"], ["harta", "💰", "Harta"], ["bisnis", "🏢", "Perusahaan"]];
  return (
    <>
      <span className="bgfloat text-4xl" style={{ top: "12%", left: "4%" }} aria-hidden>☁️</span>
      <span className="bgfloat text-3xl" style={{ top: "40%", right: "3%", animationDelay: "1s" }} aria-hidden>⭐</span>
      <span className="bgfloat text-3xl" style={{ bottom: "18%", left: "6%", animationDelay: "2s" }} aria-hidden>💖</span>
      <main className="max-w-5xl mx-auto p-4 md:p-8 pb-28 md:pb-10">
        <header className="flex items-center justify-between gap-3 mb-4">
          <div>
            <p className="text-2xl md:text-3xl font-extrabold">🌸 Catatan Hartaku</p>
            <p className="text-dim text-sm">Satu hari, satu langkah lebih dekat.</p>
          </div>
          <div className="flex items-center gap-2"><SaveBadge /><button onClick={async () => { await flushSaves(); await supabase.auth.signOut(); }} className="sticker rounded-full bg-white px-4 py-2 text-sm font-bold">Keluar</button></div>
        </header>
        <div className="card bg-[#FFF1B8] px-4 py-3 mb-6 text-sm md:text-base font-semibold">
          💖 Tujuanku: membantu sebanyak-banyaknya orang dan membahagiakan Ayah &amp; Ibu. Langkah kecil hari ini ya!
        </div>
        <nav className="fixed bottom-0 inset-x-0 z-10 flex gap-2 p-3 bg-[#FFF4F8]/95 border-t-[2.5px] border-ink md:static md:p-0 md:mb-8 md:bg-transparent md:border-0">
          {tabs.map(([k, icon, label]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`sticker flex-1 md:flex-none md:px-6 flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold ${tab === k ? "bg-[#FFD66B]" : "bg-white"}`}>
              <span className="text-lg">{icon}</span>{label}
            </button>
          ))}
        </nav>
        {tab === "target" ? <Berharga /> : tab === "harta" ? <Harta /> : <Bisnis />}
      </main>
    </>
  );
}

function Harta() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [entries, setEntries] = useState([]);
  const [snaps, setSnaps] = useState([]);
  const k = key(year, month);

  const load = async () => {
    const [e, s] = await Promise.all([
      supabase.from("entries").select("*").like("month", `${year}-%`).order("created_at"),
      supabase.from("snapshots").select("*").like("month", `${year}-%`),
    ]);
    setEntries(e.data || []); setSnaps(s.data || []);
  };
  useEffect(() => { load(); }, [year]);

  const sum = (m, kind) => entries.filter((x) => x.month === m && x.kind === kind).reduce((a, x) => a + Number(x.amount || 0), 0);
  const nw = (m) => sum(m, "asset") - sum(m, "liability");
  const rows = (kind) => entries.filter((x) => x.month === k && x.kind === kind);
  const cutoff = snaps.find((s) => s.month === k)?.cutoff_day ?? 25;

  const add = async (kind) => {
    const { data } = await supabase.from("entries").insert({ month: k, kind, name: "", amount: 0 }).select().single();
    if (data) setEntries((p) => [...p, data]);
  };
  const edit = (id, patch) => { setEntries((p) => p.map((x) => (x.id === id ? { ...x, ...patch } : x))); save(id, patch); };
  const save = (id, patch) => queueSave(`e${id}${Object.keys(patch)}`, () => supabase.from("entries").update(patch).eq("id", id));
  const del = async (id) => { await supabase.from("entries").delete().eq("id", id); setEntries((p) => p.filter((x) => x.id !== id)); };
  const setCutoff = async (d) => {
    await supabase.from("snapshots").upsert({ month: k, cutoff_day: d }, { onConflict: "user_id,month" });
    setSnaps((p) => [...p.filter((s) => s.month !== k), { month: k, cutoff_day: d }]);
  };
  const copyPrev = async () => {
    const py = month === 1 ? year - 1 : year, pm = month === 1 ? 12 : month - 1;
    const { data } = await supabase.from("entries").select("kind,name,amount").eq("month", key(py, pm));
    if (!data?.length) return alert("Bulan sebelumnya masih kosong.");
    await supabase.from("entries").insert(data.map((x) => ({ ...x, month: k })));
    load();
  };

  const filled = useMemo(() => BULAN.map((_, i) => ({ m: i + 1, v: nw(key(year, i + 1)), has: entries.some((x) => x.month === key(year, i + 1)) })), [entries, year]);

  return (
    <section className="space-y-8">
      <div className="card bg-[#D9F7EC] p-5 md:p-7 flex items-center gap-4 md:gap-6">
        <Mascot mood={nw(k) >= 0 ? "happy" : "calm"} className="w-16 sm:w-24 shrink-0" />
        <div>
        <p className="text-dim">Net worth {BULAN[month - 1]} {year} · cutoff tanggal {cutoff}</p>
        <p className={`text-5xl md:text-7xl font-semibold tracking-tight mt-1 ${nw(k) < 0 ? "text-rose" : "text-mint"}`}>{rp(nw(k))}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => setYear(year - 1)} className="text-dim hover:text-mist px-2" aria-label="Tahun sebelumnya">‹</button>
        <span className="font-semibold">{year}</span>
        <button onClick={() => setYear(year + 1)} className="text-dim hover:text-mist px-2" aria-label="Tahun berikutnya">›</button>
        <div className="flex flex-wrap gap-1 ml-2">
          {BULAN.map((b, i) => (
            <button key={b} onClick={() => setMonth(i + 1)} className={`px-3 py-1 rounded-full text-sm ${month === i + 1 ? "sticker bg-[#FFD66B] font-bold" : "bg-white/70 text-dim border-2 border-transparent hover:border-ink"}`}>{b}</button>
          ))}
        </div>
        <label className="ml-auto text-sm text-dim">Cutoff tanggal{" "}
          <select value={cutoff} onChange={(e) => setCutoff(Number(e.target.value))} className="field !py-1 !px-3 font-bold">
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d} className="bg-white">{d}</option>)}
          </select>
        </label>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <Group title="Aset" kind="asset" rows={rows("asset")} total={sum(k, "asset")} add={add} edit={edit} save={save} del={del} color="text-mint" hint="Saham, reksadana, cash, crypto, properti…" />
        <Group title="Liabilitas" kind="liability" rows={rows("liability")} total={sum(k, "liability")} add={add} edit={edit} save={save} del={del} color="text-rose" hint="Hutang CC, cicilan, pinjaman…" />
      </div>
      <button onClick={copyPrev} className="sticker rounded-full bg-white px-4 py-2 text-sm font-bold">Salin isi dari bulan sebelumnya</button>

      <Chart data={filled} />

      <div className="card p-3 overflow-x-auto">
        <table className="w-full text-sm min-w-[560px]">
          <thead><tr className="text-dim text-left"><th className="py-2 font-normal">Bulan</th><th className="font-normal text-right">Total aset</th><th className="font-normal text-right">Liabilitas</th><th className="font-normal text-right">Net worth</th></tr></thead>
          <tbody>
            {BULAN.map((b, i) => { const m = key(year, i + 1); const has = entries.some((x) => x.month === m); return (
              <tr key={b} className="border-t border-line cursor-pointer hover:bg-[#FFF4F8]" onClick={() => setMonth(i + 1)}>
                <td className="py-2">{b}</td>
                <td className="text-right">{has ? rp(sum(m, "asset")) : "–"}</td>
                <td className="text-right">{has ? rp(sum(m, "liability")) : "–"}</td>
                <td className="text-right font-semibold">{has ? rp(nw(m)) : "–"}</td>
              </tr>); })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Group({ title, kind, rows, total, add, edit, save, del, color, hint }) {
  return (
    <div className="card p-5">
      <h2 className="font-bold text-lg mb-1">{kind === "asset" ? "🐷 " : "🧾 "}{title}</h2>
      <p className="text-dim text-sm mb-3">{hint}</p>
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-2 border-b border-line">
            <input className="flex-1 py-2 min-w-0" placeholder="Nama" value={r.name} onChange={(e) => edit(r.id, { name: e.target.value })} onBlur={() => save(r.id, { name: r.name })} />
            <input className="w-36 py-2 text-right" inputMode="numeric" value={r.amount ? Number(r.amount).toLocaleString("id-ID") : ""} placeholder="0"
              onChange={(e) => edit(r.id, { amount: Number(e.target.value.replace(/\D/g, "")) })} onBlur={() => save(r.id, { amount: r.amount })} />
            <button onClick={() => del(r.id)} className="text-dim hover:text-rose px-1" aria-label="Hapus">×</button>
          </li>
        ))}
      </ul>
      <button onClick={() => add(kind)} className="sticker mt-3 rounded-full bg-[#FFD66B] px-4 py-1.5 text-sm font-bold">+ Tambah {title.toLowerCase()}</button>
      <p className={`mt-4 text-lg font-semibold ${color}`}>Total {title.toLowerCase()}: {rp(total)}</p>
    </div>
  );
}

function Chart({ data }) {
  const pts = data.filter((d) => d.has);
  if (pts.length < 2) return <p className="text-dim text-sm">Isi minimal dua bulan untuk melihat grafik net worth.</p>;
  const W = 700, H = 160, vs = pts.map((p) => p.v), lo = Math.min(...vs, 0), hi = Math.max(...vs, 1);
  const x = (m) => 20 + ((m - 1) / 11) * (W - 40), y = (v) => H - 20 - ((v - lo) / (hi - lo || 1)) * (H - 40);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full card p-2" role="img" aria-label="Grafik net worth per bulan">
      <polyline fill="none" stroke="#22B58A" strokeWidth="4" strokeLinejoin="round" points={pts.map((p) => `${x(p.m)},${y(p.v)}`).join(" ")} />
      {pts.map((p) => <circle key={p.m} cx={x(p.m)} cy={y(p.v)} r="5" fill="#FFD66B" stroke="#3B2A4A" strokeWidth="2" />)}
      {BULAN.map((b, i) => <text key={b} x={x(i + 1)} y={H - 4} fontSize="10" textAnchor="middle" fill="#75658A">{b}</text>)}
    </svg>
  );
}

const QUOTES = [
  "Kebiasaan kecil yang diulang setiap hari mengalahkan niat besar yang hanya sekali.",
  "Hari ini cukup lakukan satu hal. Besok lakukan lagi.",
  "Yang kamu tulis di sini adalah alasanmu bangun pagi.",
  "Pelan-pelan tidak apa-apa, asal tidak berhenti.",
  "Satu centang hari ini adalah bukti kamu serius.",
  "Mimpi yang dicicil setiap hari akan sampai juga.",
  "Jangan putus rantainya. Satu hari lagi.",
];
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toDate = (s) => new Date(s + "T12:00:00");
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function Berharga() {
  const today = ymd(new Date());
  const [items, setItems] = useState([]);
  const [checks, setChecks] = useState([]);
  const [day, setDay] = useState(today);
  const [newTitle, setNewTitle] = useState("");

  const load = async () => {
    const [t, c] = await Promise.all([
      supabase.from("treasures").select("*").order("pos"),
      supabase.from("daily_checks").select("goal_id,day").limit(5000),
    ]);
    setItems(t.data || []); setChecks(c.data || []);
  };
  useEffect(() => { load(); }, []);

  const isDone = (id, d) => checks.some((c) => c.goal_id === id && c.day === d);
  const toggle = async (id, d) => {
    if (isDone(id, d)) {
      setChecks((p) => p.filter((c) => !(c.goal_id === id && c.day === d)));
      await track(supabase.from("daily_checks").delete().eq("goal_id", id).eq("day", d));
    } else {
      setChecks((p) => [...p, { goal_id: id, day: d }]);
      await track(supabase.from("daily_checks").insert({ goal_id: id, day: d }));
    }
  };
  const streak = (id) => {
    let d = today, n = 0;
    if (!isDone(id, d)) d = addDays(d, -1);
    while (isDone(id, d)) { n++; d = addDays(d, -1); }
    return n;
  };

  const add = async () => {
    const t = newTitle.trim();
    if (!t || items.length >= 10) return;
    const r = await track(supabase.from("treasures").insert({ pos: items.length + 1, title: t }).select().single());
    if (r?.data) { setItems((p) => [...p, r.data]); setNewTitle(""); }
  };
  const edit = (id, patch) => { setItems((p) => p.map((x) => (x.id === id ? { ...x, ...patch } : x))); save(id, patch); };
  const save = (id, patch) => queueSave(`t${id}${Object.keys(patch)}`, () => supabase.from("treasures").update(patch).eq("id", id));
  const del = async (id) => {
    if (!confirm("Hapus target ini beserta riwayat centangnya?")) return;
    await supabase.from("treasures").delete().eq("id", id);
    const rest = items.filter((x) => x.id !== id).map((x, i) => ({ ...x, pos: i + 1 }));
    setItems(rest); rest.forEach((x) => save(x.id, { pos: x.pos }));
  };

  const active = items.filter((x) => !x.done);
  const doneCount = active.filter((x) => isDone(x.id, day)).length;
  const pct = active.length ? doneCount / active.length : 0;
  const R = 46, C = 2 * Math.PI * R;
  const all = active.length > 0 && doneCount === active.length;
  const quote = QUOTES[Math.floor(Date.now() / 86400000) % QUOTES.length];
  const week = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6));
  const label = day === today ? "Hari ini" : day === addDays(today, -1) ? "Kemarin" : toDate(day).toLocaleDateString("id-ID", { weekday: "long" });

  return (
    <section className="space-y-6">
      <div className="card bg-[#FFE3EF] p-5 md:p-7 flex items-center gap-4 md:gap-6">
        <Mascot mood={doneCount > 0 ? "happy" : "calm"} className="w-16 sm:w-24 shrink-0" /><svg viewBox="0 0 110 110" className="w-28 h-28 shrink-0 -rotate-90" role="img" aria-label={`${doneCount} dari ${active.length} target selesai`}>
          <circle cx="55" cy="55" r={R} fill="none" stroke="#fff" strokeWidth="10" />
          <circle cx="55" cy="55" r={R} fill="none" stroke="#22B58A" strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ transition: "stroke-dashoffset .5s" }} />
          <text x="55" y="55" textAnchor="middle" dominantBaseline="central" fontSize="22" fontWeight="700" fill="#3B2A4A" className="rotate-90 origin-center">{doneCount}/{active.length}</text>
        </svg>
        <div>
          <p className="text-dim text-sm">{toDate(day).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
          <h1 className="text-2xl md:text-4xl font-semibold leading-tight mt-1">
            {active.length && doneCount === active.length ? "Semua target hari ini selesai! 🎉" : `${label}: ${doneCount} dari ${active.length} target`}
          </h1>
          <p className="text-dim mt-2 max-w-md">{quote}</p>{all && <Confetti />}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button onClick={() => setDay(addDays(day, -1))} className="sticker rounded-full bg-white px-4 py-2 text-sm font-bold">‹ Sebelumnya</button>
        <button onClick={() => setDay(today)} disabled={day === today} className="sticker rounded-full bg-white px-4 py-2 text-sm font-bold disabled:opacity-40">Hari ini</button>
        <button onClick={() => setDay(addDays(day, 1))} disabled={day >= today} className="sticker rounded-full bg-white px-4 py-2 text-sm font-bold disabled:opacity-40">Berikutnya ›</button>
      </div>

      <div className="card bg-white p-4 md:p-5">
        <p className="font-bold text-lg">✍️ Tulis hal paling berharga di hidupmu</p>
        <p className="text-dim text-sm mb-3">Tulis namanya lalu tekan Simpan. Tiap hari, ketuk lingkaran ✓ kalau sudah kamu kerjakan. Ketuk nama target untuk mengubahnya. ({items.length}/10)</p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input className="field flex-1" placeholder="Contoh: Membahagiakan Ayah & Ibu" value={newTitle} maxLength={120}
            onChange={(e) => setNewTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} disabled={items.length >= 10} />
          <button onClick={add} disabled={!newTitle.trim() || items.length >= 10} className="sticker rounded-2xl bg-[#FFD66B] px-5 py-3 font-bold disabled:opacity-50">＋ Simpan target</button>
        </div>
        {items.length >= 10 && <p className="text-sm text-dim mt-2">Sepuluh target sudah penuh. Hapus satu kalau mau menambah.</p>}
      </div>

      <ul className="space-y-3">
        {items.map((it, i) => {
          const ok = isDone(it.id, day), s = streak(it.id);
          return (
            <li key={it.id} className={`card p-4 md:p-5 ${it.done ? "bg-[#FFF1B8]" : ok ? "bg-[#D9F7EC]" : "bg-white"}`}>
              <div className="flex items-center gap-4">
                {it.done ? (
                  <span className="h-12 w-12 shrink-0 grid place-items-center text-3xl" aria-hidden>🏆</span>
                ) : (
                  <button onClick={() => toggle(it.id, day)} aria-pressed={ok} aria-label={ok ? "Batalkan centang" : "Centang selesai"}
                    className={`h-12 w-12 shrink-0 rounded-full border-[2.5px] border-ink grid place-items-center text-2xl font-bold transition active:scale-90 ${ok ? "bg-mint text-ink pop" : "bg-white text-transparent hover:text-mint/50"}`}>✓</button>
                )}
                <div className="flex-1 min-w-0">
                  <input className={`w-full bg-transparent text-lg md:text-xl font-bold border-b-2 border-dashed border-line focus:border-ink ${it.done ? "text-[#B77900]" : ok ? "text-mist" : ""}`} placeholder="Aku mau…" value={it.title}
                    onChange={(e) => edit(it.id, { title: e.target.value })} onBlur={() => save(it.id, { title: it.title })} />
                  <p className="text-sm text-dim mt-0.5">{it.done ? "Tercapai. Selamat!" : s > 0 ? `🔥 ${s} hari beruntun` : "Mulai rantaimu hari ini"}</p>
                </div>
              </div>
              {!it.done && (
                <div className="flex gap-1.5 mt-3 pl-16">
                  {week.map((d) => (
                    <button key={d} onClick={() => toggle(it.id, d)} title={d} aria-label={`Centang ${d}`}
                      className={`h-9 w-9 rounded-xl text-xs flex flex-col items-center justify-center leading-none transition ${isDone(it.id, d) ? "bg-mint text-ink font-bold border-2 border-ink" : "bg-white text-dim border-2 border-line hover:border-ink"} ${d === day ? "ring-2 ring-[#FF8FB8]" : ""}`}>
                      <span>{HARI[toDate(d).getDay()]}</span><span className="mt-0.5">{toDate(d).getDate()}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="flex gap-2 mt-3 pl-16">
                <button onClick={() => { edit(it.id, { done: !it.done }); save(it.id, { done: !it.done }); }} className="sticker rounded-full bg-white px-3 py-1.5 text-xs font-bold">
                  {it.done ? "↩️ Batalkan tercapai" : "🏆 Tandai tercapai"}
                </button>
                <button onClick={() => del(it.id)} className="sticker rounded-full bg-white px-3 py-1.5 text-xs font-bold text-rose">🗑️ Hapus</button>
              </div>
            </li>
          );
        })}
      </ul>

      
    </section>
  );
}
