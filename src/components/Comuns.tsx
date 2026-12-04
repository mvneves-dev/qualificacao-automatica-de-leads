import type { ReactNode } from "react";
import { format } from "date-fns";
import type { Faixa } from "../lib/tipos";
import { NOME_FAIXA } from "../lib/tipos";

export const COR: Record<Faixa, { bg: string; suave: string; hex: string }> = {
  quente: { bg: "bg-red-600", suave: "bg-red-50 text-red-700", hex: "#dc2626" },
  morno: { bg: "bg-amber-500", suave: "bg-amber-50 text-amber-700", hex: "#f59e0b" },
  frio: { bg: "bg-blue-600", suave: "bg-blue-50 text-blue-700", hex: "#2563eb" },
  sem_nota: { bg: "bg-slate-400", suave: "bg-slate-100 text-slate-600", hex: "#94a3b8" },
};

export function Nota({ nota, faixa, grande }: { nota: number; faixa: Faixa; grande?: boolean }) {
  return (
    <div className={`${COR[faixa].bg} shrink-0 rounded-xl text-center text-white ${grande ? "w-28 py-4" : "w-14 py-2"}`}>
      <div className={`font-bold leading-none ${grande ? "text-5xl" : "text-2xl"}`}>{faixa === "sem_nota" ? "?" : nota}</div>
      <div className={`uppercase tracking-wide ${grande ? "mt-1 text-xs" : "mt-0.5 text-[9px]"}`}>{NOME_FAIXA[faixa]}</div>
    </div>
  );
}

export const dataBR = (iso?: string) => {
  if (!iso) return "-";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
  return isNaN(d.getTime()) ? "-" : format(d, "dd/MM/yyyy");
};
export const dinheiro = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const zap = (tel: string | undefined, msg: string) =>
  tel ? `https://wa.me/${tel.replace(/\D/g, "").replace(/^(?!55)/, "55")}?text=${encodeURIComponent(msg)}` : "";

export const INPUT = "min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200";
export const BTN = "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium";
export const BTN_PRI = `${BTN} bg-slate-900 text-white hover:bg-slate-700 disabled:opacity-50`;
export const BTN_SEC = `${BTN} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50`;

export function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-600">{rotulo}</span>
      {children}
    </label>
  );
}
