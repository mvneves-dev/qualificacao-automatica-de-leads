import { useCallback, useEffect, useState } from "react";
import { differenceInDays } from "date-fns";
import { db } from "../nucleo";
import type { Config, Criterio, Entrada, Lead } from "./tipos";
import { CONFIG_PADRAO, CRITERIOS_PADRAO, EXEMPLOS } from "./exemplos";
import { novoLead, requalificar } from "./motor";

const cLeads = db.colecao<Lead>("leads");
const cCrit = db.colecao<Criterio>("criterios");
const cConf = db.colecao<Config>("configuracoes");
let semeando: Promise<void> | null = null;

async function semear() {
  await cConf.criar(CONFIG_PADRAO);
  const crit: Criterio[] = [];
  for (const c of CRITERIOS_PADRAO) crit.push(await cCrit.criar(c));
  await Promise.all(EXEMPLOS.map((e) => cLeads.criar(novoLead(e, crit, { ...CONFIG_PADRAO, id: "", criado_em: "", atualizado_em: "" }))));
}

const dig = (s?: string) => (s || "").replace(/\D/g, "");

export function useDados() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [criterios, setCriterios] = useState<Criterio[]>([]);
  const [config, setConfig] = useState<Config | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      setErro("");
      let cf = await cConf.listar();
      if (!cf.length) { semeando = semeando ?? semear(); await semeando; cf = await cConf.listar(); }
      const [l, c] = await Promise.all([cLeads.listar(), cCrit.listar()]);
      setLeads(l); setCriterios(c.sort((a, b) => a.ordem - b.ordem)); setConfig(cf[0]);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não consegui carregar os dados locais.");
    } finally { setCarregando(false); }
  }, []);
  useEffect(() => {
    void carregar();
    return db.observar(() => { void carregar(); });
  }, [carregar]);

  const salvarLead = async (id: string, patch: Partial<Lead>) => {
    const n = await cLeads.atualizar(id, { ...patch, exemplo: false });
    setLeads((ls) => ls.map((l) => (l.id === id ? n : l)));
    return n;
  };

  const entrar = async (d: Entrada) => {
    const ex = leads.find((l) => differenceInDays(new Date(), new Date(l.criado_em)) <= 30 &&
      ((dig(d.telefone) && dig(l.telefone) === dig(d.telefone)) || (d.email && l.email === d.email)));
    if (ex) {
      const texto = `${ex.texto}\n---\n${d.texto}`;
      const q = requalificar({ ...ex, texto }, criterios, config!);
      const lead = await salvarLead(ex.id, {
        texto, ...q,
        eventos: [...ex.eventos, { quando: new Date().toISOString(), tipo: "entrou", texto: "Novo contato juntado a este lead", autor: "sistema" }],
      });
      return { lead, mesclado: true };
    }
    const n = await cLeads.criar(novoLead(d, criterios, config!));
    setLeads((ls) => [n, ...ls]);
    return { lead: n, mesclado: false };
  };

  const requalificarTodos = async () => {
    const alvo = leads.filter((l) => l.texto);
    await Promise.all(alvo.map((l) => cLeads.atualizar(l.id, requalificar(l, criterios, config!))));
    await carregar();
    return alvo.length;
  };

  const apagarExemplos = async () => {
    await Promise.all(leads.filter((l) => l.exemplo).map((l) => cLeads.remover(l.id)));
    setLeads((ls) => ls.filter((l) => !l.exemplo));
  };

  const salvarConfig = async (p: Partial<Config>) => setConfig(await cConf.atualizar(config!.id, p));

  const salvarCriterios = async (cs: Criterio[]) => {
    const n = await Promise.all(cs.map((c) => cCrit.atualizar(c.id, c)));
    setCriterios(n.sort((a, b) => a.ordem - b.ordem));
  };

  return { leads, criterios, config, carregando, erro, carregar, salvarLead, entrar, requalificarTodos, apagarExemplos, salvarConfig, salvarCriterios };
}
