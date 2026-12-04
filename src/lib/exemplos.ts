import type { Config, Criterio, Entrada, Novo, Opcao } from "./tipos";

const o = (id: string, rotulo: string, pontos: number, o_que_conta: string, palavras: string[], extra: Partial<Opcao> = {}): Opcao =>
  ({ id, rotulo, pontos, o_que_conta, palavras, ...extra });

export const CONFIG_PADRAO: Novo<Config> = {
  empresa: "Solar Brilho", o_que_vende: "Energia solar para casas e empresas",
  area_atendida: "Interior de São Paulo (Campinas, Sorocaba, Jundiaí e região)",
  tom: "simpático e direto", quente_de: 70, morno_de: 40, prazo_min: 15, meu_nome: "Camila",
};

export const CRITERIOS_PADRAO: Novo<Criterio>[] = [
  { nome: "Perfil", pergunta: "Você mora em casa própria ou tem empresa?", ordem: 1, eliminatorio: false, ativo: true, opcoes: [
    o("p0", "Não encaixa", 0, "Mora de aluguel, só curiosidade ou estudo", ["aluguel", "alugad", "curios", "faculdade"]),
    o("p25", "Encaixa", 25, "Casa ou empresa própria", ["casa propria", "minha casa", "minha empresa", "meu comercio", "minha loja", "sou dono", "sou dona"]),
    o("p10", "Em parte", 10, "Apartamento ou condomínio", ["apartamento", "condominio"]),
  ] },
  { nome: "Orçamento", pergunta: "Qual o valor da sua conta de luz hoje?", ordem: 2, eliminatorio: false, ativo: true, opcoes: [
    o("o30", "Cabe", 30, "Conta de luz a partir de R$ 300", ["conta alta", "conta cara"], { minReais: 300 }),
    o("o15", "Perto", 15, "Conta entre R$ 150 e R$ 299", [], { minReais: 150 }),
    o("o0", "Não cabe", 0, "Disse que não tem condição", ["sem grana", "sem dinheiro", "nao tenho condicao"]),
  ] },
  { nome: "Urgência", pergunta: "Para quando você quer resolver isso?", ordem: 3, eliminatorio: false, ativo: true, opcoes: [
    o("u0", "Sem prazo", 0, "Sem pressa ou só pesquisando", ["sem pressa", "so pesquisando", "um dia", "futuramente"]),
    o("u25", "Este mês", 25, "Quer resolver agora", ["urgente", "o quanto antes", "este mes", "esse mes", "pressa", "essa semana"]),
    o("u12", "Em até 3 meses", 12, "Tem prazo mais longo", ["proximos meses", "fim do ano", "uns meses"]),
  ] },
  { nome: "Decisão", pergunta: "Você decide sozinho ou com mais alguém?", ordem: 4, eliminatorio: false, ativo: true, opcoes: [
    o("d0", "Não decide", 0, "Outra pessoa decide tudo", ["meu pai decide", "nao decido", "quem paga e"]),
    o("d10", "Decide com outra pessoa", 10, "Precisa falar com sócio ou família", ["socio", "esposa", "marido", "minha mulher"]),
    o("d20", "Decide sozinho", 20, "Decide sozinho", ["decido sozinho", "eu decido"]),
  ] },
  { nome: "Região", pergunta: "Em que cidade você está?", ordem: 5, eliminatorio: true, ativo: true, opcoes: [
    o("r0", "Na área atendida", 0, "Cidade que a empresa atende", ["campinas", "sorocaba", "jundiai", "indaiatuba", "valinhos", "vinhedo", "itu"]),
    o("rx", "Fora da área", 0, "Cidade que a empresa não atende", ["manaus", "belem", "recife", "fortaleza", "curitiba"], { elimina: true }),
  ] },
];

type Ex = Entrada & { telefone: string };
const t = (n: number) => `(19) 99999-00${String(n).padStart(2, "0")}`;
export const EXEMPLOS: Ex[] = [
  { nome: "Marcos Lima", origem: "anuncio", telefone: t(1), texto: "Minha conta de luz veio R$ 850 este mês, um absurdo. Tenho casa própria em Campinas e quero instalar o quanto antes. Decido sozinho." },
  { nome: "Patrícia Souza", origem: "site", telefone: t(2), texto: "Sou dona de uma padaria em Sorocaba, a conta está em R$ 1.200. Preciso resolver este mês, mas vou falar com meu sócio." },
  { nome: "Rafael Torres", origem: "formulario", telefone: t(3), texto: "Moro de aluguel, só estou curioso para saber como funciona." },
  { nome: "Juliana Prado", origem: "indicacao", telefone: t(4), texto: "Minha casa fica em Valinhos, conta de R$ 420. Quero instalar nos próximos meses. Preciso falar com meu marido." },
  { nome: "Carlos Mendes", origem: "anuncio", telefone: t(5), texto: "quanto custa?" },
  { nome: "Fernanda Alves", origem: "formulario", telefone: t(6), texto: "Meu comércio fica em Manaus, conta de R$ 900, é urgente!" },
  { nome: "Roberto Dias", origem: "site", telefone: t(7), texto: "Moro em apartamento em Jundiaí, conta de R$ 200, sem pressa, só pesquisando." },
  { nome: "Aline Costa", origem: "manual", telefone: t(8), texto: "Minha loja fica em Indaiatuba, conta de R$ 650. Quero instalar até o fim do ano, mas falo com meu sócio." },
  { nome: "Bianca Rocha", origem: "anuncio", telefone: t(9), status: "perdido", motivo: "Fechou com concorrente", texto: "Vi o anúncio. Tenho casa própria em Sorocaba. Conta de uns R$ 380. Sem pressa, estou pesquisando." },
  { nome: "Thiago Nunes", origem: "indicacao", telefone: t(10), texto: "Meu pai decide tudo, mas a casa própria é dele, em Itu. A conta vem R$ 500." },
  { nome: "Lúcia Ferraz", origem: "formulario", telefone: t(11), status: "ganho", valor_ganho: 41000, texto: "Preciso de energia solar urgente na minha empresa em Vinhedo. A conta chegou a R$ 2.300." },
  { nome: "Pedro Gomes", origem: "site", telefone: t(12), texto: "Estou só pesquisando preços para um trabalho da faculdade." },
  { nome: "Camila Ribeiro", origem: "anuncio", telefone: t(13), texto: "Tenho interesse. Minha casa é em Campinas, conta de R$ 280. Quero instalar nos próximos meses." },
  { nome: "Daniel Martins", origem: "importado", telefone: t(14), texto: "Lead antigo, pediu orçamento em março. Falou da casa própria em Itu e conta de R$ 600." },
  { nome: "Eduardo Silva", origem: "manual", telefone: t(15), status: "ganho", valor_ganho: 28000, texto: "Ligou ontem: minha casa em Campinas, conta R$ 700, quer instalar esse mês, decido sozinho." },
].map((e) => ({ ...e, exemplo: true })) as Ex[];
