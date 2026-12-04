import { useState } from "react";
import type { Config, Criterio, Lead } from "../lib/tipos";
import { BTN_PRI, BTN_SEC, Campo, INPUT } from "../components/Comuns";
import { lerConfiguracaoCRM, lerConfiguracaoIA, salvarConfiguracaoCRM, salvarConfiguracaoIA, testarConfiguracaoCRM, testarConfiguracaoIA } from "../nucleo";
import Criterios from "./Criterios";

type Props = {
  config: Config; criterios: Criterio[]; leads: Lead[];
  onSalvarConfig: (p: Partial<Config>) => Promise<unknown>; onSalvarCriterios: (c: Criterio[]) => Promise<unknown>;
};

export default function Ajustes({ config, criterios, leads, onSalvarConfig, onSalvarCriterios }: Props) {
  const [f, setF] = useState(config);
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");
  const [ia, setIa] = useState(lerConfiguracaoIA);
  const [crm, setCrm] = useState(lerConfiguracaoCRM);
  const [integracaoMsg, setIntegracaoMsg] = useState("");
  const [integracaoErro, setIntegracaoErro] = useState("");
  const [testando, setTestando] = useState(false);
  const txt = (k: "empresa" | "o_que_vende" | "area_atendida" | "tom" | "meu_nome") => (
    <input className={INPUT} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
  );
  const num = (k: "quente_de" | "morno_de" | "prazo_min") => (
    <input className={INPUT} type="number" inputMode="numeric" value={f[k]} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} />
  );

  async function salvar() {
    setMsg("");
    if (!f.empresa.trim() || !f.meu_nome.trim()) return setErro("Preencha o nome da empresa e o seu nome.");
    if (f.morno_de >= f.quente_de || f.morno_de < 1 || f.quente_de > 100) return setErro("O morno precisa começar abaixo do quente (entre 1 e 100).");
    try {
      setErro("");
      const { id, criado_em, atualizado_em, ...resto } = f;
      void id; void criado_em; void atualizado_em;
      await onSalvarConfig(resto);
      setMsg("Salvo. Para aplicar as faixas nos leads, use 'Refazer a nota' na aba I.A.");
    } catch { setErro("Não consegui salvar. Tente de novo."); }
  }

  function salvarIntegracoes() {
    try {
      salvarConfiguracaoIA(ia); salvarConfiguracaoCRM(crm);
      setIntegracaoErro(""); setIntegracaoMsg("Integrações salvas neste navegador.");
    } catch { setIntegracaoErro("Não foi possível salvar as integrações neste navegador."); }
  }

  async function testar(teste: () => Promise<string>) {
    setTestando(true); setIntegracaoMsg(""); setIntegracaoErro("");
    try { setIntegracaoMsg(await teste()); }
    catch (e) { setIntegracaoErro(e instanceof Error ? e.message : "Falha ao testar a integração."); }
    finally { setTestando(false); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">Ajustes</h1>
      <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:grid-cols-2">
        <h2 className="text-sm font-semibold lg:col-span-2">Sua empresa e o time</h2>
        <Campo rotulo="Nome da empresa">{txt("empresa")}</Campo>
        <Campo rotulo="Seu nome (aparece nas decisões)">{txt("meu_nome")}</Campo>
        <Campo rotulo="O que vende">{txt("o_que_vende")}</Campo>
        <Campo rotulo="Área atendida">{txt("area_atendida")}</Campo>
        <Campo rotulo="Tom das mensagens">{txt("tom")}</Campo>
        <Campo rotulo="Prazo do 1º contato com quente (min)">{num("prazo_min")}</Campo>
        <Campo rotulo="Quente a partir de (nota)">{num("quente_de")}</Campo>
        <Campo rotulo="Morno a partir de (nota)">{num("morno_de")}</Campo>
        {erro && <p className="text-sm text-red-600 lg:col-span-2">{erro}</p>}
        {msg && <p className="text-sm text-emerald-700 lg:col-span-2">{msg}</p>}
        <div className="lg:col-span-2"><button className={BTN_PRI} onClick={salvar}>Salvar ajustes</button></div>
        <p className="text-xs text-slate-500 lg:col-span-2">
          O aviso de lead quente aparece só na fila (o card pisca depois do prazo). E-mail, som e rodízio entre vendedores precisam de servidor e não estão ligados.
        </p>
      </section>
      <Criterios criterios={criterios} leads={leads} config={config} onSalvar={onSalvarCriterios} />
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
        <div><h2 className="font-semibold">Integrações locais</h2><p className="mt-1 text-sm text-slate-600">Credenciais ficam neste navegador. Use endpoints que permitam CORS para a origem local.</p></div>
        <div className="grid gap-3 md:grid-cols-3">
          <Campo rotulo="API Key do modelo"><input className={INPUT} type="password" autoComplete="off" value={ia.apiKey} onChange={e => setIa({ ...ia, apiKey: e.target.value })} placeholder="sk-…" /></Campo>
          <Campo rotulo="URL base (API compatível) "><input className={INPUT} value={ia.baseUrl} onChange={e => setIa({ ...ia, baseUrl: e.target.value })} placeholder="https://api.openai.com/v1" /></Campo>
          <Campo rotulo="Modelo"><input className={INPUT} value={ia.model} onChange={e => setIa({ ...ia, model: e.target.value })} placeholder="gpt-4o-mini" /></Campo>
        </div>
        <div className="flex flex-wrap gap-2"><button className={BTN_SEC} disabled={testando} onClick={() => testar(() => testarConfiguracaoIA(ia))}>Testar API de I.A</button></div>
        <div className="grid gap-3 md:grid-cols-2">
          <Campo rotulo="Endpoint de webhook/integração de CRM"><input className={INPUT} value={crm.endpoint} onChange={e => setCrm({ ...crm, endpoint: e.target.value })} placeholder="https://seu-servidor/api/leads" /></Campo>
          <Campo rotulo="Token do webhook (opcional)"><input className={INPUT} type="password" autoComplete="off" value={crm.token} onChange={e => setCrm({ ...crm, token: e.target.value })} /></Campo>
        </div>
        <p className="text-xs text-slate-500">O endpoint deve aceitar GET com ?action=health e POST JSON {`{ action: "upsert_lead", idempotencyKey, lead }`}. Um adaptador seguro no servidor pode encaminhar os dados ao HubSpot.</p>
        <div className="flex flex-wrap gap-2"><button className={BTN_SEC} disabled={testando} onClick={() => testar(() => testarConfiguracaoCRM(crm))}>Testar endpoint CRM</button><button className={BTN_PRI} onClick={salvarIntegracoes}>Salvar integrações</button></div>
        {integracaoErro && <p role="alert" className="text-sm text-red-700">{integracaoErro}</p>}{integracaoMsg && <p role="status" className="text-sm text-emerald-700">{integracaoMsg}</p>}
        <p className="text-xs text-amber-700">Em produção, não exponha chaves privadas em um frontend público. Prefira um proxy backend com controle de acesso.</p>
      </section>
    </div>
  );
}
