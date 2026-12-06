"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import Bisnis from "./bisnis";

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

function Login() {
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setErr("");
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
    if (error) setErr("Email atau kata sandi salah.");
  };
  return (
    <main className="min-h-screen grid place-items-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <h1 className="text-3xl font-semibold">Catatan Hartaku</h1>
        <p className="text-dim">Hanya untuk kamu. Masuk untuk melihat catatanmu.</p>
        <input className="w-full border-b border-line py-2" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="w-full border-b border-line py-2" type="password" placeholder="Kata sandi" value={pw} onChange={(e) => setPw(e.target.value)} required />
        {err && <p className="text-rose text-sm">{err}</p>}
        <button className="w-full rounded-full bg-mint text-ink font-semibold py-2.5">Masuk</button>
      </form>
    </main>
  );
}

function App() {
  const [tab, setTab] = useState("harta");
  return (
    <main className="max-w-5xl mx-auto p-5 md:p-8">
      <header className="flex items-center justify-between mb-8">
        <nav className="flex flex-wrap gap-2">
          {[["harta", "Harta & Net Worth"], ["berharga", "Hal Paling Berharga"], ["bisnis", "Perusahaan"]].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-4 py-2 rounded-full text-sm transition ${tab === k ? "bg-mint text-ink font-semibold" : "text-dim hover:text-mist"}`}>{l}</button>
          ))}
        </nav>
        <button onClick={() => supabase.auth.signOut()} className="text-sm text-dim hover:text-mist">Keluar</button>
      </header>
      {tab === "harta" ? <Harta /> : tab === "berharga" ? <Berharga /> : <Bisnis />}
    </main>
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
  const edit = (id, patch) => setEntries((p) => p.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const save = (id, patch) => supabase.from("entries").update(patch).eq("id", id);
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
    <section className="space-y-10">
      <div>
        <p className="text-dim">Net worth {BULAN[month - 1]} {year} · cutoff tanggal {cutoff}</p>
        <p className={`text-5xl md:text-7xl font-semibold tracking-tight mt-1 ${nw(k) < 0 ? "text-rose" : "text-mint"}`}>{rp(nw(k))}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => setYear(year - 1)} className="text-dim hover:text-mist px-2" aria-label="Tahun sebelumnya">‹</button>
        <span className="font-semibold">{year}</span>
        <button onClick={() => setYear(year + 1)} className="text-dim hover:text-mist px-2" aria-label="Tahun berikutnya">›</button>
        <div className="flex flex-wrap gap-1 ml-2">
          {BULAN.map((b, i) => (
            <button key={b} onClick={() => setMonth(i + 1)} className={`px-3 py-1 rounded-full text-sm ${month === i + 1 ? "bg-panel text-mist ring-1 ring-mint" : "text-dim hover:text-mist"}`}>{b}</button>
          ))}
        </div>
        <label className="ml-auto text-sm text-dim">Cutoff tanggal{" "}
          <select value={cutoff} onChange={(e) => setCutoff(Number(e.target.value))} className="border border-line rounded px-2 py-1 text-mist">
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d} className="bg-ink">{d}</option>)}
          </select>
        </label>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <Group title="Aset" kind="asset" rows={rows("asset")} total={sum(k, "asset")} add={add} edit={edit} save={save} del={del} color="text-mint" hint="Saham, reksadana, cash, crypto, properti…" />
        <Group title="Liabilitas" kind="liability" rows={rows("liability")} total={sum(k, "liability")} add={add} edit={edit} save={save} del={del} color="text-rose" hint="Hutang CC, cicilan, pinjaman…" />
      </div>
      <button onClick={copyPrev} className="text-sm text-dim underline underline-offset-4 hover:text-mist">Salin isi dari bulan sebelumnya</button>

      <Chart data={filled} />

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[560px]">
          <thead><tr className="text-dim text-left"><th className="py-2 font-normal">Bulan</th><th className="font-normal text-right">Total aset</th><th className="font-normal text-right">Liabilitas</th><th className="font-normal text-right">Net worth</th></tr></thead>
          <tbody>
            {BULAN.map((b, i) => { const m = key(year, i + 1); const has = entries.some((x) => x.month === m); return (
              <tr key={b} className="border-t border-line cursor-pointer hover:bg-panel" onClick={() => setMonth(i + 1)}>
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
    <div>
      <h2 className="font-semibold mb-1">{title}</h2>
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
      <button onClick={() => add(kind)} className="mt-3 text-sm text-mist hover:text-mint">+ Tambah {title.toLowerCase()}</button>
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
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Grafik net worth per bulan">
      <polyline fill="none" stroke="#7FD1B9" strokeWidth="2.5" points={pts.map((p) => `${x(p.m)},${y(p.v)}`).join(" ")} />
      {pts.map((p) => <circle key={p.m} cx={x(p.m)} cy={y(p.v)} r="4" fill="#7FD1B9" />)}
      {BULAN.map((b, i) => <text key={b} x={x(i + 1)} y={H - 4} fontSize="10" textAnchor="middle" fill="#8FB0B3">{b}</text>)}
    </svg>
  );
}

function Berharga() {
  const [items, setItems] = useState([]);
  const load = async () => { const { data } = await supabase.from("treasures").select("*").order("pos"); setItems(data || []); };
  useEffect(() => { load(); }, []);
  const add = async () => {
    if (items.length >= 10) return;
    const { data } = await supabase.from("treasures").insert({ pos: items.length + 1, title: "" }).select().single();
    if (data) setItems((p) => [...p, data]);
  };
  const edit = (id, patch) => setItems((p) => p.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const save = (id, patch) => supabase.from("treasures").update(patch).eq("id", id);
  const del = async (id) => {
    await supabase.from("treasures").delete().eq("id", id);
    const rest = items.filter((x) => x.id !== id).map((x, i) => ({ ...x, pos: i + 1 }));
    setItems(rest); rest.forEach((x) => save(x.id, { pos: x.pos }));
  };
  return (
    <section className="max-w-2xl">
      <h1 className="text-3xl md:text-5xl font-semibold leading-tight">10 hal yang paling berharga di hidupku</h1>
      <p className="text-dim mt-2 mb-8">Tulis apa yang ingin kamu capai. Centang kalau sudah tercapai.</p>
      <ol className="space-y-3">
        {items.map((it, i) => (
          <li key={it.id} className="flex items-center gap-3">
            <span className="w-7 text-dim text-right">{i + 1}.</span>
            <input className={`flex-1 text-lg py-2 border-b border-line ${it.done ? "line-through text-dim" : ""}`} placeholder="Aku mau…" value={it.title}
              onChange={(e) => edit(it.id, { title: e.target.value })} onBlur={() => save(it.id, { title: it.title })} />
            <input type="checkbox" className="h-5 w-5 accent-[#7FD1B9]" checked={it.done} aria-label="Tercapai"
              onChange={(e) => { edit(it.id, { done: e.target.checked }); save(it.id, { done: e.target.checked }); }} />
            <button onClick={() => del(it.id)} className="text-dim hover:text-rose" aria-label="Hapus">×</button>
          </li>
        ))}
      </ol>
      {items.length < 10 && <button onClick={add} className="mt-6 text-mist hover:text-mint">+ Tambah hal berharga</button>}
    </section>
  );
}
