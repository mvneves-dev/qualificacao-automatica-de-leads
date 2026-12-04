import { useMemo, useState } from "react";
import type { Config, Criterio, Lead } from "../lib/tipos";
import { avaliar, montar } from "../lib/motor";
import { BTN_PRI, COR, Nota } from "../components/Comuns";

type Props = { leads: Lead[]; criterios: Criterio[]; config: Config; onRefazer: () => Promise<number>; onAbrir: (id: string) => void };

export default function Qualificar({ leads, criterios, config, onRefazer, onAbrir }: Props) {
  const [texto, setTexto] = useState("Tenho casa própria em Campinas, minha conta está em R$ 520. Quero instalar o quanto antes, mas vou falar com minha esposa.");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const r = useMemo(() => montar("Teste", texto, avaliar(texto, criterios), criterios, config), [texto, criterios, config]);
  const conferir = leads.filter((l) => l.conferir && !["ganho", "perdido", "descartado"].includes(l.status));

  async function refazer() {
    try { setBusy(true); setMsg(""); const n = await onRefazer(); setMsg(`Pronto: refiz a nota de ${n} leads. Correções feitas por pessoas foram mantidas.`); }
    catch { setMsg("Não consegui refazer agora. Tente de novo."); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Onde a I.A trabalha</h1>
      <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
        <b>Como funciona, com honestidade:</b> a leitura aqui é feita por regras de palavras que você edita em Ajustes. Não há I.A externa ligada, porque este sistema não conversa com serviços de fora.
        Para cada critério ele escolhe uma opção e copia o trecho do texto que prova a escolha. Se o lead não disse, vale "não disse". A nota é só a soma dos pontos, então o mesmo texto dá sempre a mesma nota. Quem decide é sempre uma pessoa.
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold">Teste ao vivo: escreva como um lead</h2>
          <textarea className="min-h-[140px] w-full rounded-lg border border-slate-300 p-3 text-sm" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <p className="text-xs text-slate-500">Nada é salvo aqui. É só para ver a leitura funcionando.</p>
        </div>
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <Nota nota={r.nota} faixa={r.faixa} grande />
            <p className="text-sm text-slate-700">{r.resumo_ia}</p>
          </div>
          {criterios.filter((c) => c.ativo).map((c) => {
            const a = r.avaliacoes.find((x) => x.criterio_id === c.id);
            const o = c.opcoes.find((x) => x.id === a?.opcao_id);
            return (
              <div key={c.id} className="border-t border-slate-100 pt-2 text-sm">
                <b>{c.nome}:</b> {o ? `${o.rotulo} (+${o.pontos})` : "não disse"}
                {a?.trecho && <span className="italic text-slate-500"> "{a.trecho}"</span>}
                {a?.confianca === "baixa" && <span className="ml-1 text-xs text-violet-700">(achou mais de uma opção, confira)</span>}
              </div>
            );
          })}
          {r.proxima_pergunta_ia && <p className="border-t border-slate-100 pt-2 text-sm"><b>Próxima pergunta:</b> {r.proxima_pergunta_ia}</p>}
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold">Refazer as notas depois de mudar os critérios</h2>
        <button className={BTN_PRI} disabled={busy} onClick={refazer}>{busy ? "Refazendo..." : "Refazer a nota de todos os leads"}</button>
        {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Leads para conferir ({conferir.length})</h2>
        {!conferir.length && <p className="text-sm text-slate-500">Nenhum lead com dúvida na leitura.</p>}
        {conferir.map((l) => (
          <button key={l.id} onClick={() => onAbrir(l.id)} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left">
            <Nota nota={l.nota} faixa={l.faixa} />
            <div className="text-sm"><b>{l.nome}</b><div className={`text-xs ${COR[l.faixa].suave.split(" ")[1]}`}>{l.resumo_ia}</div></div>
          </button>
        ))}
      </div>
    </div>
  );
}
