import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { differenceInMinutes } from "date-fns";
import type { Faixa, Lead } from "../lib/tipos";
import { NOME_FAIXA, ORIGENS } from "../lib/tipos";
import { COR, dinheiro } from "../components/Comuns";

const FAIXAS: Faixa[] = ["quente", "morno", "frio", "sem_nota"];

export default function Painel({ leads }: { leads: Lead[] }) {
  const por = FAIXAS.map((f) => {
    const ls = leads.filter((l) => l.faixa === f);
    const g = ls.filter((l) => l.status === "ganho");
    const p = ls.filter((l) => l.status === "perdido");
    return {
      f, nome: NOME_FAIXA[f], total: ls.length, ganhos: g.length,
      valor: g.reduce((s, l) => s + (l.valor_ganho || 0), 0),
      taxa: g.length + p.length ? g.length / (g.length + p.length) : null,
    };
  });
  const origens = ORIGENS.map(([k, v]) => ({ nome: v, total: leads.filter((l) => l.origem === k).length }));
  const totalVendido = por.reduce((s, x) => s + x.valor, 0);
  const contatos = leads.filter((l) => l.primeiro_contato_em);
  const tempo = contatos.length
    ? Math.round(contatos.reduce((s, l) => s + differenceInMinutes(new Date(l.primeiro_contato_em!), new Date(l.criado_em)), 0) / contatos.length)
    : null;
  const q = por[0], m = por[1];
  const alerta = q.taxa !== null && m.taxa !== null && q.taxa <= m.taxa;

  const Card = ({ t, v }: { t: string; v: string | number }) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-xs text-slate-500">{t}</div>
      <div className="text-2xl font-bold text-slate-900">{v}</div>
    </div>
  );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Painel</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card t="Leads no total" v={leads.length} />
        <Card t="Quentes esperando" v={leads.filter((l) => l.faixa === "quente" && l.status === "novo").length} />
        <Card t="Vendido" v={dinheiro(totalVendido)} />
        <Card t="Tempo médio até o 1º contato" v={tempo === null ? "sem dados" : `${tempo} min`} />
      </div>

      {alerta && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Os quentes não estão vendendo mais que os mornos. A régua precisa de ajuste: revise os pontos em Ajustes.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-semibold">Leads por faixa</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={por}>
                <XAxis dataKey="nome" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} width={28} /><Tooltip />
                <Bar dataKey="total" name="Leads" radius={[6, 6, 0, 0]}>{por.map((x) => <Cell key={x.f} fill={COR[x.f].hex} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-semibold">Leads por origem</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={origens}>
                <XAxis dataKey="nome" fontSize={11} /><YAxis allowDecimals={false} fontSize={12} width={28} /><Tooltip />
                <Bar dataKey="total" name="Leads" fill="#475569" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="p-3">Faixa</th><th>Leads</th><th>Vendas</th><th>Taxa de venda</th><th>Vendido</th></tr>
          </thead>
          <tbody>
            {por.map((x) => (
              <tr key={x.f} className="border-t border-slate-100">
                <td className="p-3"><span className={`rounded px-2 py-0.5 text-xs ${COR[x.f].suave}`}>{x.nome}</span></td>
                <td>{x.total}</td><td>{x.ganhos}</td>
                <td>{x.taxa === null ? "sem resultado ainda" : `${Math.round(x.taxa * 100)}%`}</td>
                <td>{dinheiro(x.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
