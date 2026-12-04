export type Faixa = "quente" | "morno" | "frio" | "sem_nota";
export type Status = "novo" | "em_contato" | "nutrir" | "descartado" | "ganho" | "perdido";
export type Origem = "formulario" | "anuncio" | "site" | "indicacao" | "importado" | "manual";

export type Opcao = {
  id: string;
  rotulo: string;
  pontos: number;
  o_que_conta: string;
  palavras: string[];
  minReais?: number;
  elimina?: boolean;
};

export type Criterio = {
  id: string; criado_em: string; atualizado_em: string;
  nome: string; pergunta: string; ordem: number;
  eliminatorio: boolean; ativo: boolean; opcoes: Opcao[];
};

export type Avaliacao = {
  criterio_id: string;
  opcao_id: string | null;
  trecho: string;
  confianca: "alta" | "media" | "baixa";
  feita_por: string;
};

export type Evento = { quando: string; tipo: string; texto: string; autor: string };

export type Lead = {
  id: string; criado_em: string; atualizado_em: string;
  nome: string; telefone?: string; email?: string;
  origem: Origem; campanha?: string; texto: string;
  nota: number; faixa: Faixa; conferir: boolean; sugerir_descartar: boolean;
  status: Status; voltar_em?: string; primeiro_contato_em?: string;
  motivo?: string; valor_ganho?: number;
  crm_id?: string;
  resumo_ia: string; proxima_pergunta_ia: string; mensagem_sugerida: string;
  exemplo?: boolean;
  avaliacoes: Avaliacao[]; eventos: Evento[];
};

export type Config = {
  id: string; criado_em: string; atualizado_em: string;
  empresa: string; o_que_vende: string; area_atendida: string; tom: string;
  quente_de: number; morno_de: number; prazo_min: number; meu_nome: string;
};

export type Novo<T> = Omit<T, "id" | "criado_em" | "atualizado_em">;

export type Entrada = {
  nome: string; telefone?: string; email?: string; origem: Origem;
  campanha?: string; texto: string; exemplo?: boolean;
  status?: Status; valor_ganho?: number; motivo?: string;
};

export const NOME_FAIXA: Record<Faixa, string> = { quente: "Quente", morno: "Morno", frio: "Frio", sem_nota: "Sem nota" };
export const NOME_STATUS: Record<Status, string> = {
  novo: "Novo", em_contato: "Em contato", nutrir: "Nutrir", descartado: "Descartado", ganho: "Ganho", perdido: "Perdido",
};
export const ORIGENS: [Origem, string][] = [
  ["formulario", "Formulário"], ["anuncio", "Anúncio"], ["site", "Site"],
  ["indicacao", "Indicação"], ["importado", "Importado"], ["manual", "Manual"],
];
