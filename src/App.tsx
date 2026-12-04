import { useState } from "react";
import { BarChart3, ListOrdered, Settings, Sparkles, Sun, UserPlus } from "lucide-react";
import { useDados } from "./lib/dados";
import { BTN_SEC } from "./components/Comuns";
import Fila from "./telas/Fila";
import Painel from "./telas/Painel";
import Cadastro from "./telas/Cadastro";
import Qualificar from "./telas/Qualificar";
import Ajustes from "./telas/Config";
import Ficha from "./telas/Ficha";

const ABAS = [
  { id: "fila", nome: "Fila", Icone: ListOrdered },
  { id: "painel", nome: "Painel", Icone: BarChart3 },
  { id: "novo", nome: "Novo lead", Icone: UserPlus },
  { id: "ia", nome: "I.A", Icone: Sparkles },
  { id: "ajustes", nome: "Ajustes", Icone: Settings },
];

export default function App() {
  const d = useDados();
  const [aba, setAba] = useState("fila");
  const [aberto, setAberto] = useState<string | null>(null);
  const [apagando, setApagando] = useState(false);

  if (d.carregando) return <div className="flex min-h-screen items-center justify-center text-slate-500">Carregando seus leads...</div>;
  if (d.erro || !d.config)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-slate-700">{d.erro || "Algo deu errado."}</p>
        <button className={BTN_SEC} onClick={d.carregar}>Tentar de novo</button>
      </div>
    );

  const config = d.config;
  const lead = d.leads.find((l) => l.id === aberto);
  const temExemplo = d.leads.some((l) => l.exemplo);
  const abrir = (id: string) => setAberto(id);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col bg-slate-900 p-4 text-slate-200 lg:flex">
        <div className="mb-6 flex items-center gap-2 text-lg font-semibold text-white"><Sun className="text-amber-400" /> Qualificação de Leads</div>
        {ABAS.map(({ id, nome, Icone }) => (
          <button key={id} onClick={() => setAba(id)}
            className={`mb-1 flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm ${aba === id ? "bg-amber-500 text-slate-900" : "hover:bg-slate-800"}`}>
            <Icone size={18} /> {nome}
          </button>
        ))}
        <div className="mt-auto text-xs text-slate-400">{config.empresa}<br />Logado como {config.meu_nome}</div>
      </aside>

      <main className="px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 lg:ml-60 lg:p-8">
        {temExemplo && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-100 p-3 text-sm text-amber-900">
            <span>Você está vendo dados de exemplo.</span>
            {!apagando ? (
              <button className="min-h-[44px] rounded-lg bg-amber-500 px-4 font-medium text-slate-900" onClick={() => setApagando(true)}>Apagar exemplos</button>
            ) : (
              <span className="flex items-center gap-2">
                Apagar todos os exemplos?
                <button className="min-h-[44px] rounded-lg bg-red-600 px-4 font-medium text-white" onClick={async () => { await d.apagarExemplos(); setApagando(false); }}>Sim, apagar</button>
                <button className={BTN_SEC} onClick={() => setApagando(false)}>Não</button>
              </span>
            )}
          </div>
        )}
        {aba === "fila" && <Fila leads={d.leads} config={config} onAbrir={abrir} />}
        {aba === "painel" && <Painel leads={d.leads} />}
        {aba === "novo" && <Cadastro onEntrar={d.entrar} onAbrir={abrir} />}
        {aba === "ia" && <Qualificar leads={d.leads} criterios={d.criterios} config={config} onRefazer={d.requalificarTodos} onAbrir={abrir} />}
        {aba === "ajustes" && (
          <Ajustes config={config} criterios={d.criterios} leads={d.leads} onSalvarConfig={d.salvarConfig} onSalvarCriterios={d.salvarCriterios} />
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)] z-30 flex min-h-16 border-t border-slate-200 bg-white lg:hidden">
        {ABAS.map(({ id, nome, Icone }) => (
          <button key={id} onClick={() => setAba(id)}
            className={`flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${aba === id ? "font-semibold text-amber-600" : "text-slate-500"}`}>
            <Icone size={20} /> {nome}
          </button>
        ))}
      </nav>

      {lead && (
        <Ficha lead={lead} criterios={d.criterios} config={config} onSalvar={(p) => d.salvarLead(lead.id, p)} onFechar={() => setAberto(null)} />
      )}
    </div>
  );
}
