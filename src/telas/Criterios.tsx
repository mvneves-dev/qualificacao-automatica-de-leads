import { useState } from "react";
import type { Config, Criterio, Lead, Opcao } from "../lib/tipos";
import { NOME_FAIXA } from "../lib/tipos";
import { avaliar, maxPts, montar } from "../lib/motor";
import { BTN_PRI, BTN_SEC, INPUT } from "../components/Comuns";

type Props = { criterios: Criterio[]; leads: Lead[]; config: Config; onSalvar: (c: Criterio[]) => Promise<unknown> };

const limpar = (cs: Criterio[]): Criterio[] =>
  cs.map((c) => ({ ...c, opcoes: c.opcoes.map((o) => ({ ...o, palavras: o.palavras.map((p) => p.trim()).filter(Boolean) })) }));

export default function Criterios({ criterios, leads, config, onSalvar }: Props) {
  const [d, setD] = useState<Criterio[]>(() => JSON.parse(JSON.stringify(criterios)));
  const [sim, setSim] = useState<string[] | null>(null);
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");
  const soma = d.filter((c) => c.ativo).reduce((s, c) => s + maxPts(c), 0);

  const mudaC = (i: number, p: Partial<Criterio>) => setD(d.map((c, k) => (k === i ? { ...c, ...p } : c)));
  const mudaO = (i: number, j: number, p: Partial<Opcao>) =>
    mudaC(i, { opcoes: d[i].opcoes.map((o, k) => (k === j ? { ...o, ...p } : o)) });

  function simular() {
    const novo = limpar(d);
    const ultimos = leads.filter((l) => l.texto).slice(0, 30);
    const mudam = ultimos
      .map((l) => ({ l, f: montar(l.nome, l.texto, avaliar(l.texto, novo, l.avaliacoes), novo, config).faixa }))
      .filter((x) => x.f !== x.l.faixa)
      .map((x) => `${x.l.nome}: ${NOME_FAIXA[x.l.faixa]} para ${NOME_FAIXA[x.f]}`);
    setSim([`${mudam.length} de ${ultimos.length} leads mudariam de faixa.`, ...mudam.slice(0, 6)]);
  }

  async function salvar() {
    try { setErro(""); await onSalvar(limpar(d)); setMsg("Critérios salvos. Vá na aba I.A e refaça as notas para aplicar nos leads."); }
    catch { setErro("Não consegui salvar. Tente de novo."); }
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Critérios da nota</h2>
        <span className={`rounded px-2 py-1 text-xs ${soma === 100 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
          Soma dos pesos: {soma} {soma !== 100 && "(o ideal é 100)"}
        </span>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {d.map((c, i) => (
          <div key={c.id} className={`space-y-2 rounded-xl border bg-white p-3 ${c.ativo ? "border-slate-200" : "opacity-60"}`}>
            <div className="flex items-center gap-2">
              <input className={INPUT} value={c.nome} onChange={(e) => mudaC(i, { nome: e.target.value })} />
              <label className="flex min-h-11 shrink-0 items-center gap-1 text-xs"><input type="checkbox" className="h-5 w-5" checked={c.ativo} onChange={(e) => mudaC(i, { ativo: e.target.checked })} />Ativo</label>
            </div>
            <input className={INPUT} value={c.pergunta} onChange={(e) => mudaC(i, { pergunta: e.target.value })} aria-label="Pergunta ao lead" />
            {c.eliminatorio && <p className="text-xs text-slate-500">Eliminatório: só sugere descartar. Quem decide é uma pessoa.</p>}
            {c.opcoes.map((o, j) => (
              <div key={o.id} className="space-y-1 border-t border-slate-100 pt-2">
                <div className="flex gap-2">
                  <input className={INPUT} value={o.rotulo} onChange={(e) => mudaO(i, j, { rotulo: e.target.value })} aria-label="Opção" />
                  <input className={`${INPUT} w-20`} type="number" inputMode="numeric" value={o.pontos} onChange={(e) => mudaO(i, j, { pontos: Number(e.target.value) })} aria-label="Pontos" />
                </div>
                <input className={INPUT} value={o.palavras.join(", ")} placeholder="Palavras que provam esta opção, separadas por vírgula"
                  onChange={(e) => mudaO(i, j, { palavras: e.target.value.split(",").map((s) => s.trimStart()) })} />
                {o.minReais !== undefined && (
                  <label className="flex items-center gap-2 text-xs text-slate-600">Vale se citar valor a partir de R$
                    <input className={`${INPUT} w-28`} type="number" value={o.minReais} onChange={(e) => mudaO(i, j, { minReais: Number(e.target.value) })} />
                  </label>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
      {sim && <div className="rounded-lg bg-slate-100 p-3 text-sm">{sim.map((s, k) => <div key={k} className={k ? "text-xs text-slate-600" : "font-medium"}>{s}</div>)}</div>}
      {erro && <p className="text-sm text-red-600">{erro}</p>}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      <div className="flex flex-wrap gap-2">
        <button className={BTN_SEC} onClick={simular}>Simular nos últimos 30 leads</button>
        <button className={BTN_PRI} onClick={salvar}>Salvar critérios</button>
      </div>
    </section>
  );
}
