import { useState } from "react";
import type { Config, Lead } from "../lib/tipos";
import { NOME_STATUS } from "../lib/tipos";
import { BTN_PRI, BTN_SEC, INPUT, dataBR, dinheiro } from "../components/Comuns";

type Modo = "" | "nutrir" | "descartar" | "ganho" | "perdido";
const ROTULO: Record<string, string> = {
  nutrir: "Voltar a falar em que data?", descartar: "Motivo do descarte", ganho: "Valor da venda (R$)", perdido: "Motivo de ter perdido",
};

export default function Decidir({ lead, config, onSalvar }: { lead: Lead; config: Config; onSalvar: (p: Partial<Lead>) => Promise<unknown> }) {
  const [modo, setModo] = useState<Modo>("");
  const [v, setV] = useState("");
  const [erro, setErro] = useState("");

  async function ok(patch: Partial<Lead>, texto: string) {
    try {
      await onSalvar({ ...patch, eventos: [...lead.eventos, { quando: new Date().toISOString(), tipo: "decisao", texto, autor: config.meu_nome }] });
      setModo(""); setV(""); setErro("");
    } catch { setErro("Não consegui salvar. Tente de novo."); }
  }

  function confirmar() {
    if (modo === "nutrir") return v ? ok({ status: "nutrir", voltar_em: v }, `Nutrir até ${dataBR(v)}`) : setErro("Escolha a data.");
    if (modo === "descartar") return v.trim() ? ok({ status: "descartado", motivo: v.trim() }, `Descartado: ${v.trim()}`) : setErro("O motivo é obrigatório.");
    if (modo === "perdido") return v.trim() ? ok({ status: "perdido", motivo: v.trim() }, `Perdido: ${v.trim()}`) : setErro("O motivo é obrigatório.");
    const limpo = v.trim().replace(/R\$|\s/g, "");
    const normalizado = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
    const n = /^\d+(?:\.\d{1,2})?$/.test(normalizado) ? Number(normalizado) : NaN;
    if (modo === "ganho") return n > 0 ? ok({ status: "ganho", valor_ganho: n }, `Ganho: ${dinheiro(n)}`) : setErro("Informe o valor da venda.");
  }

  return (
    <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
      <h3 className="text-sm font-semibold text-slate-800">Decidir (a decisão é sempre sua)</h3>
      <p className="text-xs text-slate-500">
        Situação: {NOME_STATUS[lead.status]}{lead.motivo ? ` · ${lead.motivo}` : ""}{lead.valor_ganho ? ` · ${dinheiro(lead.valor_ganho)}` : ""}
        {lead.voltar_em ? ` · voltar em ${dataBR(lead.voltar_em)}` : ""}
      </p>
      {!modo ? (
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
          <button className={BTN_PRI} onClick={() => ok({ status: "em_contato", primeiro_contato_em: lead.primeiro_contato_em ?? new Date().toISOString() }, "Vai atender agora")}>Atender agora</button>
          <button className={BTN_SEC} onClick={() => setModo("nutrir")}>Nutrir</button>
          <button className={BTN_SEC} onClick={() => setModo("descartar")}>Descartar</button>
          <button className={BTN_SEC} onClick={() => setModo("ganho")}>Ganho</button>
          <button className={BTN_SEC} onClick={() => setModo("perdido")}>Perdido</button>
        </div>
      ) : (
        <div className="space-y-2">
          <label htmlFor="valor-decisao-lead" className="text-sm font-medium">{ROTULO[modo]}</label>
          <input id="valor-decisao-lead" className={INPUT} type={modo === "nutrir" ? "date" : "text"} inputMode={modo === "ganho" ? "decimal" : undefined} value={v} onChange={(e) => setV(e.target.value)} />
          {erro && <p className="text-sm text-red-600">{erro}</p>}
          <div className="flex gap-2">
            <button className={BTN_PRI} onClick={confirmar}>Confirmar</button>
            <button className={BTN_SEC} onClick={() => { setModo(""); setV(""); setErro(""); }}>Cancelar</button>
          </div>
        </div>
      )}
      {!modo && erro && <p className="text-sm text-red-600">{erro}</p>}
    </section>
  );
}
