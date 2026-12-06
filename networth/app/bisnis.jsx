"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const BULAN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const rp = (n) => (n < 0 ? "-" : "") + "Rp" + Math.abs(Math.round(n || 0)).toLocaleString("id-ID");
const key = (y, m) => `${y}-${String(m).padStart(2, "0")}`;

export default function Bisnis() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [rows, setRows] = useState([]);
  const k = key(year, month);

  const load = async () => {
    const { data } = await supabase.from("biz_entries").select("*").like("month", `${year}-%`).order("created_at");
    setRows(data || []);
  };
  useEffect(() => { load(); }, [year]);

  const sum = (m, kind) => rows.filter((x) => x.month === m && x.kind === kind).reduce((a, x) => a + Number(x.amount || 0), 0);
  const calc = (m) => {
    const rev = sum(m, "revenue"), cogs = sum(m, "cogs"), opex = sum(m, "opex"), tax = sum(m, "tax");
    const kotor = rev - cogs, operasional = kotor - opex, bersih = operasional - tax;
    return { rev, cogs, opex, tax, kotor, operasional, bersih, arus: sum(m, "cash_in") - sum(m, "cash_out") };
  };
  const c = calc(k);
  const saldo = Array.from({ length: month }, (_, i) => calc(key(year, i + 1)).arus).reduce((a, b) => a + b, 0);
  const margin = c.rev ? ((c.bersih / c.rev) * 100).toFixed(1) : "0";

  const add = async (kind) => {
    const { data } = await supabase.from("biz_entries").insert({ month: k, kind, name: "", amount: 0 }).select().single();
    if (data) setRows((p) => [...p, data]);
  };
  const edit = (id, patch) => setRows((p) => p.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const save = (id, patch) => supabase.from("biz_entries").update(patch).eq("id", id);
  const del = async (id) => { await supabase.from("biz_entries").delete().eq("id", id); setRows((p) => p.filter((x) => x.id !== id)); };

  const lines = (kind, title, hint) => (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-dim text-sm mb-2">{hint}</p>
      <ul>
        {rows.filter((x) => x.month === k && x.kind === kind).map((r) => (
          <li key={r.id} className="flex items-center gap-2 border-b border-line">
            <input className="flex-1 py-2 min-w-0" placeholder="Nama" value={r.name} onChange={(e) => edit(r.id, { name: e.target.value })} onBlur={() => save(r.id, { name: r.name })} />
            <input className="w-36 py-2 text-right" inputMode="numeric" placeholder="0" value={r.amount ? Number(r.amount).toLocaleString("id-ID") : ""}
              onChange={(e) => edit(r.id, { amount: Number(e.target.value.replace(/\D/g, "")) })} onBlur={() => save(r.id, { amount: r.amount })} />
            <button onClick={() => del(r.id)} className="text-dim hover:text-rose px-1" aria-label="Hapus">×</button>
          </li>
        ))}
      </ul>
      <button onClick={() => add(kind)} className="mt-2 text-sm text-mist hover:text-mint">+ Tambah</button>
      <p className="mt-2 text-sm text-dim">Total: <span className="text-mist font-semibold">{rp(sum(k, kind))}</span></p>
    </div>
  );

  const Line = ({ label, value, strong, tone }) => (
    <div className={`flex justify-between py-2 border-b border-line ${strong ? "font-semibold text-lg" : "text-dim"}`}>
      <span>{label}</span><span className={tone || (strong ? "text-mist" : "")}>{rp(value)}</span>
    </div>
  );

  return (
    <section className="space-y-10">
      <div>
        <p className="text-dim">Laba bersih {BULAN[month - 1]} {year} · margin {margin}%</p>
        <p className={`text-5xl md:text-7xl font-semibold tracking-tight mt-1 ${c.bersih < 0 ? "text-rose" : "text-mint"}`}>{rp(c.bersih)}</p>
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
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Laba rugi</h2>
        <div className="grid md:grid-cols-2 gap-8">
          {lines("revenue", "Pendapatan", "Penjualan, jasa, pemasukan usaha")}
          {lines("cogs", "HPP (harga pokok penjualan)", "Biaya bahan, barang dagang, produksi")}
          {lines("opex", "Biaya operasional", "Gaji, sewa, listrik, iklan, internet…")}
          {lines("tax", "Pajak & bunga", "Pajak usaha, bunga pinjaman")}
        </div>
        <div className="mt-6 max-w-xl">
          <Line label="Pendapatan" value={c.rev} />
          <Line label="– HPP" value={c.cogs} />
          <Line label="Laba kotor" value={c.kotor} strong />
          <Line label="– Biaya operasional" value={c.opex} />
          <Line label="Laba operasional" value={c.operasional} strong />
          <Line label="– Pajak & bunga" value={c.tax} />
          <Line label="Laba bersih" value={c.bersih} strong tone={c.bersih < 0 ? "text-rose" : "text-mint"} />
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Arus kas (cash flow)</h2>
        <div className="grid md:grid-cols-2 gap-8">
          {lines("cash_in", "Kas masuk", "Uang yang benar-benar diterima")}
          {lines("cash_out", "Kas keluar", "Uang yang benar-benar dibayarkan")}
        </div>
        <div className="mt-6 max-w-xl">
          <Line label="Arus kas bersih bulan ini" value={c.arus} strong tone={c.arus < 0 ? "text-rose" : "text-mint"} />
          <Line label={`Saldo kas kumulatif sejak Jan ${year}`} value={saldo} strong />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[620px]">
          <thead><tr className="text-dim text-left"><th className="py-2 font-normal">Bulan</th><th className="font-normal text-right">Pendapatan</th><th className="font-normal text-right">Laba kotor</th><th className="font-normal text-right">Laba bersih</th><th className="font-normal text-right">Arus kas</th></tr></thead>
          <tbody>
            {BULAN.map((b, i) => { const m = key(year, i + 1), x = calc(m), has = rows.some((r) => r.month === m); return (
              <tr key={b} className="border-t border-line cursor-pointer hover:bg-panel" onClick={() => setMonth(i + 1)}>
                <td className="py-2">{b}</td>
                <td className="text-right">{has ? rp(x.rev) : "–"}</td>
                <td className="text-right">{has ? rp(x.kotor) : "–"}</td>
                <td className="text-right font-semibold">{has ? rp(x.bersih) : "–"}</td>
                <td className="text-right">{has ? rp(x.arus) : "–"}</td>
              </tr>); })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
