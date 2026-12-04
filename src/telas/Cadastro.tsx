import { useState } from "react";
import type { Entrada, Lead, Origem } from "../lib/tipos";
import { ORIGENS } from "../lib/tipos";
import { BTN_PRI, BTN_SEC, Campo, INPUT } from "../components/Comuns";

type Props = { onEntrar: (d: Entrada) => Promise<{ lead: Lead; mesclado: boolean }>; onAbrir: (id: string) => void };

export default function Cadastro({ onEntrar, onAbrir }: Props) {
  const vazio = { nome: "", telefone: "", email: "", campanha: "", texto: "" };
  const [f, setF] = useState(vazio);
  const [origem, setOrigem] = useState<Origem>("manual");
  const [aut, setAut] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [feito, setFeito] = useState<{ lead: Lead; mesclado: boolean } | null>(null);
  const set = (k: keyof typeof vazio) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function enviar() {
    if (!f.nome.trim()) return setErro("Informe o nome.");
    if (!f.telefone.trim() && !f.email.trim()) return setErro("Informe o telefone ou o e-mail.");
    if (f.texto.trim().length < 10) return setErro("Cole a conversa ou anote o que o lead disse (mínimo 10 letras).");
    if (!aut) return setErro("Confirme que o lead autorizou o contato.");
    try {
      setSalvando(true); setErro("");
      const r = await onEntrar({ ...f, nome: f.nome.trim(), origem });
      setFeito(r); setF(vazio); setAut(false);
    } catch { setErro("Não consegui salvar. Tente de novo."); } finally { setSalvando(false); }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Novo lead</h1>
        <p className="text-sm text-slate-500">Cole a conversa do WhatsApp ou anote a ligação. A nota sai na hora.</p>
      </div>
      {feito && (
        <div className="space-y-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
          {feito.mesclado ? "Esse contato já existia nos últimos 30 dias. Juntei o texto e refiz a nota." : "Lead salvo."} Nota {feito.lead.nota}: {feito.lead.resumo_ia}
          <div><button className={BTN_SEC} onClick={() => onAbrir(feito.lead.id)}>Abrir a ficha</button></div>
        </div>
      )}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:grid-cols-2">
        <Campo rotulo="Nome *"><input className={INPUT} value={f.nome} onChange={set("nome")} /></Campo>
        <Campo rotulo="Telefone / WhatsApp"><input className={INPUT} inputMode="tel" value={f.telefone} onChange={set("telefone")} placeholder="(19) 99999-0000" /></Campo>
        <Campo rotulo="E-mail"><input className={INPUT} type="email" value={f.email} onChange={set("email")} /></Campo>
        <Campo rotulo="De onde veio">
          <select className={INPUT} value={origem} onChange={(e) => setOrigem(e.target.value as Origem)}>
            {ORIGENS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Campo>
        <div className="lg:col-span-2"><Campo rotulo="Campanha (opcional)"><input className={INPUT} value={f.campanha} onChange={set("campanha")} /></Campo></div>
        <div className="lg:col-span-2">
          <Campo rotulo="O que o lead disse *">
            <textarea className="min-h-[140px] w-full rounded-lg border border-slate-300 p-3 text-sm" value={f.texto} onChange={set("texto")}
              placeholder="Ex.: Tenho casa própria em Campinas, minha conta está em R$ 500 e quero instalar este mês." />
          </Campo>
        </div>
        <label className="flex items-start gap-2 text-sm text-slate-700 lg:col-span-2">
          <input type="checkbox" className="mt-1 h-5 w-5" checked={aut} onChange={(e) => setAut(e.target.checked)} />
          O lead autorizou a empresa a usar estes dados para retornar o contato. Não anote CPF, saúde nem religião.
        </label>
        {erro && <p className="text-sm text-red-600 lg:col-span-2">{erro}</p>}
        <div className="lg:col-span-2"><button className={BTN_PRI} disabled={salvando} onClick={enviar}>{salvando ? "Salvando..." : "Salvar e qualificar"}</button></div>
      </div>
      <p className="text-xs text-slate-500">
        Cadastre o lead aqui. A leitura inicial usa seus critérios por regras; na ficha você pode revisar o texto com sua conta OpenAI e confirmar as evidências.
      </p>
    </div>
  );
}
