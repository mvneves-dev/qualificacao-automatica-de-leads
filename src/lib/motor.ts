import type { Avaliacao, Config, Criterio, Entrada, Faixa, Lead, Novo, Opcao } from "./tipos";
import { NOME_FAIXA } from "./tipos";

export const norm = (s: string) =>
  s.toLowerCase().replace(/[áàâãä]/g, "a").replace(/[éèêë]/g, "e").replace(/[íìîï]/g, "i")
    .replace(/[óòôõö]/g, "o").replace(/[úùûü]/g, "u").replace(/ç/g, "c");

export const maxPts = (c: Criterio) => Math.max(0, ...c.opcoes.map((o) => o.pontos));

// Lê o texto do lead e escolhe uma opção por critério. O trecho sempre é copiado do próprio texto.
export function avaliar(texto: string, criterios: Criterio[], antes: Avaliacao[] = []): Avaliacao[] {
  const n = norm(texto);
  const vals = [...n.matchAll(/r\$\s*([\d.]+(?:,\d+)?)|([\d.]+)\s*reais/g)].map((m) => ({
    v: parseFloat((m[1] || m[2]).replace(/\./g, "").replace(",", ".")), i: m.index ?? 0, len: m[0].length,
  }));
  const corte = (i: number, len: number) => texto.slice(Math.max(0, i - 30), i + len + 30).replace(/\s+/g, " ").trim();
  return criterios.filter((c) => c.ativo).map((c) => {
    const manual = antes.find((a) => a.criterio_id === c.id && a.feita_por !== "ia");
    if (manual) return manual;
    const achados: { op: Opcao; i: number; len: number; hits: number }[] = [];
    let valorUsado = false;
    for (const op of c.opcoes) {
      let hits = 0;
      let ach: { i: number; len: number } | null = null;
      if (op.minReais !== undefined && !valorUsado) {
        const v = vals.find((x) => x.v >= op.minReais!);
        if (v) { valorUsado = true; hits++; ach = { i: v.i, len: v.len }; }
      }
      for (const p of op.palavras) {
        const k = norm(p).trim();
        const i = k ? n.indexOf(k) : -1;
        if (i >= 0) { hits++; ach = ach ?? { i, len: k.length }; }
      }
      if (ach) achados.push({ op, ...ach, hits });
    }
    if (!achados.length) return { criterio_id: c.id, opcao_id: null, trecho: "", confianca: "alta", feita_por: "ia" } as Avaliacao;
    const a = achados[0];
    return {
      criterio_id: c.id, opcao_id: a.op.id, trecho: corte(a.i, a.len),
      confianca: achados.length > 1 ? "baixa" : a.hits > 1 ? "alta" : "media", feita_por: "ia",
    } as Avaliacao;
  });
}

// A nota é só uma soma dos pontos das opções escolhidas.
export function montar(nome: string, texto: string, av: Avaliacao[], crit: Criterio[], conf: Config) {
  const ativos = crit.filter((c) => c.ativo);
  let nota = 0, descartar = false, conferir = false;
  const pesos: { txt: string; p: number; trecho: string }[] = [];
  for (const c of ativos) {
    const a = av.find((x) => x.criterio_id === c.id);
    const o = c.opcoes.find((x) => x.id === a?.opcao_id);
    if (!a || !o) continue;
    nota += o.pontos;
    if (o.elimina) descartar = true;
    if (a.confianca === "baixa" && maxPts(c) >= 25) conferir = true;
    pesos.push({ txt: `${c.nome}: ${o.rotulo} (+${o.pontos})`, p: o.pontos, trecho: a.trecho });
  }
  nota = Math.max(0, Math.min(100, nota));
  const faixa: Faixa = nota >= conf.quente_de ? "quente" : nota >= conf.morno_de ? "morno" : "frio";
  pesos.sort((a, b) => b.p - a.p);
  const falta = [...ativos].sort((a, b) => maxPts(b) - maxPts(a))
    .find((c) => !av.some((a) => a.criterio_id === c.id && a.opcao_id));
  const cit = pesos.find((p) => p.p > 0 && p.trecho)?.trecho.slice(0, 80);
  const resumo = (pesos.length
    ? `Nota ${nota} (${NOME_FAIXA[faixa].toLowerCase()}). Pesou: ${pesos.slice(0, 2).map((p) => p.txt).join("; ")}.`
    : "O lead ainda não disse o suficiente para pontuar.") +
    (descartar ? " Está fora do que a empresa atende: sugerimos descartar, mas quem decide é você." : "");
  const pergunta = falta?.pergunta ?? "";
  const primeiro = nome.split(" ")[0];
  const mensagem = `Oi, ${primeiro}, tudo bem? Aqui é da ${conf.empresa}. ${cit ? `Vi que você comentou "${cit}". ` : ""}${pergunta || "Posso te explicar como funciona?"}`;
  return {
    avaliacoes: av, nota, faixa, conferir, sugerir_descartar: descartar,
    resumo_ia: resumo, proxima_pergunta_ia: pergunta, mensagem_sugerida: mensagem,
  };
}

export const qualificar = (nome: string, texto: string, crit: Criterio[], conf: Config) =>
  montar(nome, texto, avaliar(texto, crit), crit, conf);

export const requalificar = (l: Lead, crit: Criterio[], conf: Config) =>
  montar(l.nome, l.texto, avaliar(l.texto, crit, l.avaliacoes), crit, conf);

export function novoLead(d: Entrada, crit: Criterio[], conf: Config): Novo<Lead> {
  const q = qualificar(d.nome, d.texto, crit, conf);
  return {
    nome: d.nome, telefone: d.telefone, email: d.email, origem: d.origem, campanha: d.campanha,
    texto: d.texto, status: d.status ?? "novo", valor_ganho: d.valor_ganho, motivo: d.motivo,
    exemplo: d.exemplo, ...q,
    eventos: [
      { quando: new Date().toISOString(), tipo: "entrou", texto: `Entrou por ${d.origem}`, autor: "sistema" },
      { quando: new Date().toISOString(), tipo: "nota", texto: `Nota ${q.nota} calculada`, autor: "sistema" },
    ],
  };
}
