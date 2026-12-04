import { useState } from "react";
import { differenceInMinutes } from "date-fns";
import { MessageCircle, Search } from "lucide-react";
import type { Config, Lead } from "../lib/tipos";
import { NOME_STATUS, ORIGENS } from "../lib/tipos";
import { norm } from "../lib/motor";
import { COR, INPUT, Nota, dataBR, zap } from "../components/Comuns";

const ORDEM = ["quente", "morno", "frio", "sem_nota"];
const ABERTOS = ["novo", "em_contato", "nutrir"];

export default function Fila({ leads, config, onAbrir }: { leads: Lead[]; config: Config; onAbrir: (id: string) => void }) {
  const [prioridade, setPrioridade] = useState("todos");
  const [q, setQ] = useState("");
  const [faixa, setFaixa] = useState("todas");
  const [origem, setOrigem] = useState("todas");
  const [status, setStatus] = useState("abertos");

  const atrasado = (l: Lead) =>
    l.faixa === "quente" && l.status === "novo" && !l.primeiro_contato_em &&
    differenceInMinutes(new Date(), new Date(l.criado_em)) > config.prazo_min;

  const retornoVencido = (l: Lead) => ABERTOS.includes(l.status) && !!l.voltar_em && new Date(l.voltar_em).getTime() <= Date.now();
  const filaAberta = leads.filter((l) => ABERTOS.includes(l.status));
  const prioridades = [
    { id: "todos", nome: "Em acompanhamento", total: filaAberta.length },
    { id: "prazo", nome: "Primeiro contato atrasado", total: filaAberta.filter(atrasado).length },
    { id: "retorno", nome: "Retorno vencido", total: filaAberta.filter(retornoVencido).length },
    { id: "revisar", nome: "Classificação para conferir", total: filaAberta.filter((l) => l.conferir).length },
  ];
  const lista = leads
    .filter((l) => (status === "abertos" ? ABERTOS.includes(l.status) : status === "todos" || l.status === status))
    .filter((l) => (faixa === "todas" || l.faixa === faixa) && (origem === "todas" || l.origem === origem))
    .filter((l) => prioridade === "todos" || (prioridade === "prazo" ? atrasado(l) : prioridade === "retorno" ? retornoVencido(l) : l.conferir))
    .filter((l) => norm(l.nome + " " + l.texto).includes(norm(q)))
    .sort((a, b) => ORDEM.indexOf(a.faixa) - ORDEM.indexOf(b.faixa) || b.nota - a.nota || a.criado_em.localeCompare(b.criado_em));

  const quentes = leads.filter((l) => l.faixa === "quente" && l.status === "novo").length;
  const nomeOrigem = (o: string) => ORIGENS.find((x) => x[0] === o)?.[1] ?? o;

  const Tags = ({ l }: { l: Lead }) => (
    <div className="mt-1 flex flex-wrap gap-1 text-[11px]">
      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">{nomeOrigem(l.origem)}</span>
      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">{NOME_STATUS[l.status]}</span>
      {l.conferir && <span className="rounded bg-violet-100 px-1.5 py-0.5 text-violet-700">? Conferir</span>}
      {l.sugerir_descartar && <span className="rounded bg-slate-800 px-1.5 py-0.5 text-white">Sugerido descartar</span>}
      {atrasado(l) && <span className="rounded bg-red-600 px-1.5 py-0.5 text-white">Sem contato há mais de {config.prazo_min} min</span>}
    </div>
  );

  const Zap = ({ l }: { l: Lead }) => (
    <a href={zap(l.telefone, l.mensagem_sugerida)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
      className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-emerald-600 px-3 text-sm font-medium text-white">
      <MessageCircle size={16} /> WhatsApp
    </a>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Fila de leads</h1>
          <p className="text-sm text-slate-500">Quem está mais perto de comprar aparece primeiro.</p>
        </div>
        <div className="rounded-xl bg-red-600 px-4 py-2 text-center text-white">
          <div className="text-2xl font-bold leading-none">{quentes}</div>
          <div className="text-[11px]">quentes esperando</div>
        </div>
      </div>

      <div className="grid grid-cols-2 border-y border-slate-200 py-2 lg:grid-cols-4">
        {prioridades.map((p) => <button key={p.id} aria-pressed={prioridade === p.id} className={`min-h-20 rounded-lg px-3 py-3 text-left ${prioridade === p.id ? "bg-amber-100 text-amber-950" : "text-slate-600 hover:bg-slate-100"}`} onClick={() => { setPrioridade(p.id); setStatus("abertos"); setFaixa("todas"); setOrigem("todas"); setQ(""); }}><span className="block text-2xl font-semibold">{p.total}</span><span className="text-xs">{p.nome}</span></button>)}
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        <div className="relative col-span-2">
          <Search size={16} className="absolute left-3 top-3.5 text-slate-400" />
          <input className={`${INPUT} pl-9`} aria-label="Buscar leads por nome ou texto" placeholder="Buscar por nome ou texto" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select aria-label="Faixa do lead" className={INPUT} value={faixa} onChange={(e) => setFaixa(e.target.value)}>
          <option value="todas">Todas as faixas</option>
          {ORDEM.map((f) => <option key={f} value={f}>{f.replace("_", " ")}</option>)}
        </select>
        <select aria-label="Origem do lead" className={INPUT} value={origem} onChange={(e) => setOrigem(e.target.value)}>
          <option value="todas">Todas as origens</option>
          {ORIGENS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Status do lead" className={`${INPUT} col-span-2 lg:col-span-1`} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="abertos">Em aberto</option>
          <option value="todos">Todos</option>
          {Object.entries(NOME_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {!lista.length && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          Nenhum lead aqui. Cadastre um na aba "Novo lead" ou mude os filtros.
        </div>
      )}

      <div className="space-y-2 lg:hidden">
        {lista.map((l) => (
          <div key={l.id} onClick={() => onAbrir(l.id)}
            className={`flex cursor-pointer gap-3 rounded-xl border bg-white p-3 ${atrasado(l) ? "border-red-500" : "border-slate-200"}`}>
            <Nota nota={l.nota} faixa={l.faixa} />
            <div className="min-w-0 flex-1">
              <button className="min-h-11 text-left font-medium text-slate-900 underline-offset-4 hover:underline" onClick={(e) => { e.stopPropagation(); onAbrir(l.id); }}>{l.nome}</button>
              <p className="line-clamp-2 text-xs text-slate-500">{l.resumo_ia}</p>
              <Tags l={l} />
              {l.telefone && <div className="mt-2"><Zap l={l} /></div>}
            </div>
          </div>
        ))}
      </div>

      {!!lista.length && (
        <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white lg:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="p-3">Nota</th><th>Lead e porquê</th><th>Entrada</th><th className="pr-3 text-right">Ação</th></tr>
            </thead>
            <tbody>
              {lista.map((l) => (
                <tr key={l.id} onClick={() => onAbrir(l.id)}
                  className={`cursor-pointer border-t border-slate-100 hover:bg-slate-50 ${atrasado(l) ? "bg-red-50" : ""}`}>
                  <td className="p-3"><Nota nota={l.nota} faixa={l.faixa} /></td>
                  <td className="max-w-xl py-2 pr-4">
                    <button className="min-h-11 text-left font-medium text-slate-900 underline-offset-4 hover:underline" onClick={(e) => { e.stopPropagation(); onAbrir(l.id); }}>{l.nome}</button>
                    <div className={`line-clamp-1 text-xs ${COR[l.faixa].suave.split(" ")[1]}`}>{l.resumo_ia}</div>
                    <Tags l={l} />
                  </td>
                  <td className="text-slate-500">{dataBR(l.criado_em)}</td>
                  <td className="pr-3 text-right">{l.telefone && <Zap l={l} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
