import { useEffect, useState } from "react";
import { Copy, MessageCircle, Phone, ShieldAlert, X, RefreshCw } from "lucide-react";
import type { Avaliacao, Config, Criterio, Lead } from "../lib/tipos";
import { montar } from "../lib/motor";
import { BTN_SEC, INPUT, Nota, dataBR, zap } from "../components/Comuns";
import Decidir from "./Decidir";
import { revisarLead } from "../lib/ia";
import { lerConfiguracaoCRM, sincronizarLeadCRM } from "../nucleo";

type Props = {
  lead: Lead; criterios: Criterio[]; config: Config;
  onSalvar: (patch: Partial<Lead>) => Promise<unknown>; onFechar: () => void;
};

export default function Ficha({ lead, criterios, config, onSalvar, onFechar }: Props) {
  const [msg, setMsg] = useState(lead.mensagem_sugerida);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState("");
  const [apagando, setApagando] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [crmMsg, setCrmMsg] = useState("");
  useEffect(() => setMsg(lead.mensagem_sugerida), [lead.mensagem_sugerida]);
  const apagado = lead.nome === "Dados apagados";
  const agora = () => new Date().toISOString();

  async function guardar(patch: Partial<Lead>) {
    try { setErro(""); await onSalvar({ ...patch, exemplo: false }); } catch { setErro("Não consegui salvar. Tente de novo."); }
  }

  async function revisar() {
    if (lendo) return;
    setLendo(true); setErro("");
    try { const r = await revisarLead(lead, criterios, config); await onSalvar({ ...r, exemplo: false }); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não consegui revisar. Sua ficha foi mantida."); }
    finally { setLendo(false); }
  }

  async function sincronizarCRM() {
    if (sincronizando || lead.crm_id) return;
    setSincronizando(true); setCrmMsg(""); setErro("");
    try {
      const resposta = await sincronizarLeadCRM(lerConfiguracaoCRM(), lead);
      await guardar({ crm_id: resposta.contactId ?? resposta.id ?? "sincronizado", eventos: [...lead.eventos, { quando: agora(), tipo: "crm_sync", texto: "Lead sincronizado com o CRM após confirmação humana", autor: config.meu_nome }] });
      setCrmMsg("Lead enviado ao CRM.");
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível sincronizar o lead."); }
    finally { setSincronizando(false); }
  }

  async function corrigir(c: Criterio, opcaoId: string) {
    const antigo = lead.avaliacoes.find((a) => a.criterio_id === c.id);
    const nova: Avaliacao = {
      criterio_id: c.id, opcao_id: opcaoId || null, trecho: opcaoId === antigo?.opcao_id ? antigo?.trecho ?? "" : "",
      confianca: "alta", feita_por: config.meu_nome,
    };
    const r = montar(lead.nome, lead.texto, [...lead.avaliacoes.filter((a) => a.criterio_id !== c.id), nova], criterios, config);
    const op = c.opcoes.find((x) => x.id === opcaoId);
    await guardar({ ...r, eventos: [...lead.eventos, { quando: agora(), tipo: "correcao", texto: `${c.nome} corrigido para "${op?.rotulo ?? "não disse"}"`, autor: config.meu_nome }] });
  }

  async function contato() {
    if (lead.primeiro_contato_em) return;
    await guardar({
      primeiro_contato_em: agora(), status: lead.status === "novo" ? "em_contato" : lead.status,
      eventos: [...lead.eventos, { quando: agora(), tipo: "contato", texto: "Contato confirmado pela equipe", autor: config.meu_nome }],
    });
  }

  async function apagarDados() {
    await guardar({
      nome: "Dados apagados", telefone: "", email: "", texto: "", campanha: "", resumo_ia: "", proxima_pergunta_ia: "", mensagem_sugerida: "",
      avaliacoes: lead.avaliacoes.map((a) => ({ ...a, trecho: "" })),
      eventos: [...lead.eventos, { quando: agora(), tipo: "apagado", texto: "Dados pessoais apagados. Ficaram só os números.", autor: config.meu_nome }],
    });
    setApagando(false);
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`Ficha de ${lead.nome}`} className="fixed inset-0 z-40 flex justify-end bg-black/40" onClick={onFechar}>
      <div className="h-full w-full space-y-5 overflow-y-auto bg-slate-50 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:max-w-2xl lg:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-4">
          <Nota nota={lead.nota} faixa={lead.faixa} grande />
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-xl font-semibold text-slate-900">{lead.nome}</h2>
            <p className="break-words text-sm text-slate-500">{lead.telefone} {lead.email} · entrou em {dataBR(lead.criado_em)}</p>
            <p className="mt-1 text-sm text-slate-700">{lead.resumo_ia}</p>
            {lead.conferir && <p className="mt-1 text-xs font-medium text-violet-700">? A leitura teve dúvida num critério de peso. Confira abaixo.</p>}
          </div>
          <button onClick={onFechar} aria-label="Fechar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-slate-200"><X /></button>
        </div>
        {erro && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{erro}</p>}

        {!apagado && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-800">O que o lead escreveu</h3>
            <p className="whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700">{lead.texto}</p>
            <div className="flex flex-wrap gap-2"><button className={BTN_SEC} disabled={lendo} onClick={revisar}>{lendo ? "Lendo..." : "Revisar com I.A"}</button></div>
            <p className="text-xs text-slate-500">Configure um provedor compatível com Chat Completions em Ajustes. A revisão confere evidências e preserva suas correções.</p>
          </section>
        )}

        {!apagado && <section className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
          <h3 className="text-sm font-semibold">Sincronização com CRM</h3>
          <p className="text-xs text-slate-600">Prévia: {lead.nome}; nota {lead.nota} ({lead.faixa}); status {lead.status}; próxima ação: {lead.proxima_pergunta_ia || "não definida"}.</p>
          <button className={BTN_SEC} disabled={sincronizando || !!lead.crm_id} onClick={() => { if (window.confirm("Enviar os dados deste lead ao endpoint de CRM configurado?")) void sincronizarCRM(); }}><RefreshCw size={16} />{sincronizando ? "Enviando..." : lead.crm_id ? "Sincronizado" : "Confirmar envio ao CRM"}</button>
          {crmMsg && <p role="status" className="text-sm text-emerald-700">{crmMsg}</p>}
          <p className="text-xs text-slate-500">O envio só acontece após confirmação. Configure endpoint compatível com webhook em Ajustes.</p>
        </section>}

        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-800">Por que esta nota</h3>
          {criterios.filter((c) => c.ativo).map((c) => {
            const a = lead.avaliacoes.find((x) => x.criterio_id === c.id);
            const op = c.opcoes.find((x) => x.id === a?.opcao_id);
            return (
              <div key={c.id} className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-sm font-medium">{c.nome}: {op ? op.rotulo : "não disse"} <span className="text-slate-400">({op?.pontos ?? 0} pts)</span></div>
                    {a?.trecho && <div className="text-xs italic text-slate-500">"{a.trecho}"</div>}
                    <div className="text-[11px] text-slate-400">
                      {a?.feita_por && a.feita_por !== "ia" ? `corrigido por ${a.feita_por}` : `confiança ${a?.confianca ?? "alta"}`}
                    </div>
                  </div>
                  <select aria-label={`Corrigir ${c.nome}`} className={`${INPUT} sm:max-w-[170px]`} value={a?.opcao_id ?? ""} onChange={(e) => corrigir(c, e.target.value)}>
                    <option value="">Não disse</option>
                    {c.opcoes.map((o) => <option key={o.id} value={o.id}>{o.rotulo} (+{o.pontos})</option>)}
                  </select>
                </div>
              </div>
            );
          })}
        </section>

        {!apagado && (
          <section className="space-y-2">
            {lead.proxima_pergunta_ia && <p className="text-sm text-slate-700"><b>Próxima pergunta:</b> {lead.proxima_pergunta_ia}</p>}
            <h3 className="text-sm font-semibold text-slate-800">Mensagem sugerida (você pode editar)</h3>
            <textarea className="min-h-[96px] w-full rounded-lg border border-slate-300 p-3 text-sm" value={msg}
              onChange={(e) => setMsg(e.target.value)} onBlur={() => msg !== lead.mensagem_sugerida && guardar({ mensagem_sugerida: msg })} />
            <div className="flex flex-wrap gap-2">
              <button className={BTN_SEC} onClick={() => { navigator.clipboard?.writeText(msg); setCopiado(true); setTimeout(() => setCopiado(false), 1500); }}>
                <Copy size={16} /> {copiado ? "Copiado" : "Copiar"}
              </button>
              {lead.telefone && (
                <a href={zap(lead.telefone, msg)} target="_blank" rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white">
                  <MessageCircle size={16} /> Chamar no WhatsApp
                </a>
              )}
              {lead.telefone && <a href={`tel:${lead.telefone}`} className={BTN_SEC}><Phone size={16} /> Ligar</a>}
              {!lead.primeiro_contato_em && <button className={BTN_SEC} onClick={contato}>Confirmar contato feito</button>}
            </div>
            <p className="text-xs text-slate-500">O WhatsApp abre com o texto pronto. Quem aperta enviar é você.</p>
          </section>
        )}

        <Decidir lead={lead} config={config} onSalvar={onSalvar} />

        <section className="space-y-1">
          <h3 className="text-sm font-semibold text-slate-800">Histórico</h3>
          {[...lead.eventos].reverse().map((e, i) => (
            <div key={i} className="text-xs text-slate-600">{dataBR(e.quando)} · {e.texto} <span className="text-slate-400">({e.autor})</span></div>
          ))}
        </section>

        {!apagado && (
          <section className="border-t border-slate-200 pt-4">
            {!apagando ? (
              <button className="flex items-center gap-2 text-sm text-red-600" onClick={() => setApagando(true)}><ShieldAlert size={16} /> Apagar dados (LGPD)</button>
            ) : (
              <div className="space-y-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">
                Isso apaga nome, telefone, e-mail e textos deste lead. Ficam só os números, sem identificação.
                <div className="flex gap-2">
                  <button className="min-h-[44px] rounded-lg bg-red-600 px-4 text-white" onClick={apagarDados}>Apagar de vez</button>
                  <button className={BTN_SEC} onClick={() => setApagando(false)}>Cancelar</button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
