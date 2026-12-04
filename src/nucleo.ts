type Registro = { id: string; criado_em: string; atualizado_em: string };
type ConfiguracaoIA = { apiKey: string; baseUrl: string; model: string };
type ConfiguracaoCRM = { endpoint: string; token: string };

const PREFIXO = "app:qualificacao-automatica-de-leads:";
const agora = () => new Date().toISOString();
const novoId = () => globalThis.crypto?.randomUUID?.() ?? `lead-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

function conferir(colecao: string) {
  if (!/^[a-z0-9_]{1,40}$/.test(colecao)) throw new Error("Nome de coleção inválido.");
}
function ler<T extends Registro>(colecao: string): T[] {
  try {
    const salvo = localStorage.getItem(PREFIXO + colecao);
    if (salvo === null) return [];
    const lista: unknown = JSON.parse(salvo);
    if (!Array.isArray(lista) || lista.some((item) => !item || typeof item !== "object" || typeof item.id !== "string")) throw new Error();
    return lista as T[];
  } catch {
    throw new Error("Não foi possível ler os dados locais. Os registros existentes foram preservados.");
  }
}
function gravar<T extends Registro>(colecao: string, lista: T[]) {
  try { localStorage.setItem(PREFIXO + colecao, JSON.stringify(lista)); }
  catch { throw new Error("O navegador não tem espaço disponível para guardar os dados."); }
}

export const db = {
  observar(callback: () => void) {
    const mudou = (ev: StorageEvent) => { if (!ev.key || ev.key.startsWith(PREFIXO)) callback(); };
    addEventListener("storage", mudou);
    return () => removeEventListener("storage", mudou);
  },
  colecao<T extends Registro>(nome: string) {
    return {
      listar: async (): Promise<T[]> => { conferir(nome); return ler<T>(nome); },
      obter: async (id: string): Promise<T | null> => { conferir(nome); return ler<T>(nome).find((x) => x.id === id) ?? null; },
      criar: async (dados: Omit<T, keyof Registro> & Partial<Registro>): Promise<T> => {
        conferir(nome);
        const lista = ler<T>(nome);
        const item = { ...dados, id: novoId(), criado_em: agora(), atualizado_em: agora() } as T;
        lista.unshift(item); gravar(nome, lista); return item;
      },
      atualizar: async (id: string, dados: Partial<T>): Promise<T> => {
        conferir(nome);
        const lista = ler<T>(nome); const i = lista.findIndex((x) => x.id === id);
        if (i < 0) throw new Error("Esse item não existe mais.");
        lista[i] = { ...lista[i], ...dados, id: lista[i].id, criado_em: lista[i].criado_em, atualizado_em: agora() };
        gravar(nome, lista); return lista[i];
      },
      remover: async (id: string): Promise<void> => {
        conferir(nome); const lista = ler<T>(nome); const i = lista.findIndex((x) => x.id === id);
        if (i < 0) throw new Error("Esse item não existe mais.");
        lista.splice(i, 1); gravar(nome, lista);
      },
    };
  },
};

export const compartilhados = { colecao: db.colecao, observar: db.observar };

function configuracaoIA(): ConfiguracaoIA {
  let salva: Partial<ConfiguracaoIA> = {};
  try { salva = JSON.parse(localStorage.getItem(PREFIXO + "integracao:ia") ?? "{}"); } catch { /* usa os padrões */ }
  return {
    apiKey: salva.apiKey ?? import.meta.env.VITE_OPENAI_API_KEY ?? "",
    baseUrl: salva.baseUrl ?? import.meta.env.VITE_OPENAI_BASE_URL ?? "https://api.openai.com/v1",
    model: salva.model ?? import.meta.env.VITE_OPENAI_MODEL ?? "gpt-4o-mini",
  };
}
export function lerConfiguracaoIA() { return configuracaoIA(); }
export function salvarConfiguracaoIA(config: ConfiguracaoIA) { localStorage.setItem(PREFIXO + "integracao:ia", JSON.stringify(config)); }
export async function testarConfiguracaoIA(config = configuracaoIA()) {
  if (!config.apiKey.trim()) throw new Error("Informe uma API Key para testar a conexão.");
  const resposta = await fetch(`${config.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify({ model: config.model, messages: [{ role: "user", content: "Responda somente: conexão OK" }], max_tokens: 20 }),
  });
  if (!resposta.ok) throw new Error(`Falha na API (${resposta.status}). Confira URL, chave, modelo e CORS.`);
  return "Conexão com o modelo confirmada.";
}

function configuracaoCRM(): ConfiguracaoCRM {
  try { return JSON.parse(localStorage.getItem(PREFIXO + "integracao:crm") ?? "{}"); }
  catch { return { endpoint: "", token: "" }; }
}
export function lerConfiguracaoCRM() { return configuracaoCRM(); }
export function salvarConfiguracaoCRM(config: ConfiguracaoCRM) { localStorage.setItem(PREFIXO + "integracao:crm", JSON.stringify(config)); }
export async function testarConfiguracaoCRM(config = configuracaoCRM()) {
  if (!config.endpoint.trim()) throw new Error("Informe o endpoint do webhook de CRM.");
  const url = new URL(config.endpoint);
  url.searchParams.set("action", "health");
  const headers: HeadersInit = config.token ? { Authorization: `Bearer ${config.token}` } : {};
  const resposta = await fetch(url, { headers });
  if (!resposta.ok) throw new Error(`Falha no teste do webhook (${resposta.status}). Confira o endpoint, token e CORS.`);
  return "Endpoint de CRM respondeu com sucesso.";
}
export async function sincronizarLeadCRM(config: ConfiguracaoCRM, lead: unknown) {
  if (!config.endpoint.trim()) throw new Error("Configure o endpoint de CRM em Ajustes antes de sincronizar.");
  const resposta = await fetch(config.endpoint, {
    method: "POST", headers: { "Content-Type": "application/json", ...(config.token ? { Authorization: `Bearer ${config.token}` } : {}) },
    body: JSON.stringify({ action: "upsert_lead", idempotencyKey: (lead as { id: string }).id, lead }),
  });
  if (!resposta.ok) throw new Error(`CRM recusou o envio (${resposta.status}). O lead continua salvo localmente.`);
  const dados: unknown = await resposta.json().catch(() => ({}));
  return dados as { id?: string; contactId?: string };
}

export const ia = {
  async perguntar(pergunta: string, opcoes: { model?: string; max_tokens?: number; response_format?: { type: string }; messages?: { role: string; content: string }[] }) {
    const config = configuracaoIA();
    if (!config.apiKey.trim()) throw new Error("Configure a API Key, URL base e modelo em Ajustes para usar a revisão por I.A. A qualificação por regras continua disponível.");
    const resposta = await fetch(`${config.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({ ...opcoes, model: opcoes.model ?? config.model }),
    });
    if (!resposta.ok) throw new Error(`Falha na API de I.A (${resposta.status}). Confira os ajustes de integração e CORS.`);
    return resposta.json() as Promise<unknown>;
  },
};

export const arquivos = {
  async enviar(arquivo: Blob): Promise<{ id: string; url: string }> {
    if (!arquivo || !arquivo.type.startsWith("image/") || arquivo.type.includes("svg")) throw new Error("Envie uma imagem JPG, PNG, WebP ou GIF.");
    const url = await new Promise<string>((resolve, reject) => {
      const leitor = new FileReader(); leitor.onload = () => resolve(String(leitor.result));
      leitor.onerror = () => reject(new Error("Não foi possível abrir a imagem.")); leitor.readAsDataURL(arquivo);
    });
    return { id: novoId(), url };
  },
  async apagar(_id: string) {},
};
