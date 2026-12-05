> **Aplicação online:** [https://mvneves-dev.github.io/qualificacao-automatica-de-leads/](https://mvneves-dev.github.io/qualificacao-automatica-de-leads/)

﻿# Qualificação Automática de Leads

[![React](https://img.shields.io/badge/React-18.3-149eca?logo=react)](https://react.dev/) [![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6?logo=typescript)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/Vite-5.4-646cff?logo=vite)](https://vite.dev/) [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-CDN-06b6d4?logo=tailwindcss)](https://tailwindcss.com/)

Aplicação local-first para receber leads, pontuar critérios comerciais e organizar o acompanhamento da equipe. A qualificação automática é explicável e configurável, e decisões como descartar ou abordar continuam sob controle humano.

## O Problema & A Solução

Equipes recebem contatos com níveis diferentes de intenção, orçamento e aderência, mas acabam priorizando manualmente em planilhas ou perdendo o prazo de retorno. O sistema reúne os leads em uma fila ordenada por pontuação, identifica retornos vencidos e mostra os critérios que compõem cada nota. A pontuação por regras funciona sem chave externa; um modelo de linguagem pode auxiliar a leitura quando configurado.

## Arquitetura & Decisões Técnicas

- **Local-first:** leads, critérios e preferências operacionais ficam no `localStorage` do navegador, organizados por coleção e sincronizados reativamente entre abas da mesma origem via `StorageEvent`.
- **Domínio separado da interface:** regras de pontuação e modelos ficam em `src/lib`; telas e fluxos React ficam em `src/telas`.
- **TypeScript:** tipos explícitos para leads, critérios, avaliações e estados comerciais, com compilação sem emissão.
- **Adaptador de IA agnóstico:** a revisão usa o formato Chat Completions, permitindo configurar URL base e modelo compatíveis (OpenAI, Groq, OpenRouter ou Ollama com endpoint compatível).
- **Integração CRM controlada:** envio a um endpoint webhook é configurável, testável e requer confirmação humana na ficha. Um backend pode encaminhar o payload ao HubSpot ou outro CRM.
- **Privacidade operacional:** o cadastro exige autorização do lead; a interface permite remover os dados identificáveis preservando indicadores agregados.

```mermaid
flowchart LR
  U[Equipe comercial] --> UI[Telas React]
  UI --> DOM[Regras e modelos em src/lib]
  DOM --> DB[(localStorage por coleção)]
  DB --> SYNC[StorageEvent entre abas]
  UI --> API[API compatível com Chat Completions]
  UI --> WEBHOOK[Webhook CRM após confirmação]
  WEBHOOK --> CRM[Adaptador servidor / CRM]
```

## Funcionalidades & Fluxos Principais

- **Novo lead (`Cadastro.tsx`):** registro manual com nome, contato, origem, campanha e texto; valida consentimento e combina contatos duplicados recentes por telefone ou e-mail.
- **Fila (`Fila.tsx`):** priorização por faixa e nota, pesquisa, filtros por origem/status, alerta de primeiro contato atrasado, retorno vencido e classificação que precisa de conferência.
- **Ficha (`Ficha.tsx`):** critérios com evidência textual, correção manual, revisão opcional por IA, próxima pergunta, edição de mensagem sugerida, abertura manual do WhatsApp, registro de contato e remoção de dados identificáveis. Inclui prévia e confirmação para enviar dados ao CRM configurado.
- **Qualificação (`Qualificar.tsx`):** revisão da classificação e recálculo dos leads com as regras vigentes.
- **Painel (`Painel.tsx`):** indicadores e gráficos operacionais por status, faixa e resultados comerciais.
- **Ajustes (`Config.tsx`, `Criterios.tsx`):** dados da empresa, faixas de pontuação e critérios; API key, URL base e modelo de IA; endpoint e token do webhook CRM, ambos com teste de conectividade.
- **Critérios (`motor.ts`):** combinação de palavras-chave e faixas de orçamento com pontos e evidências. Leads fora da região podem receber sugestão de descarte, que não é executada automaticamente.

## Stack Tecnológica

| Tecnologia | Papel | Justificativa |
|---|---|---|
| React 18 | Interface e estado das telas | Componentização dos fluxos da equipe |
| TypeScript 5.6 | Tipos de domínio e checagem | Ajuda a manter critérios e registros consistentes |
| Vite 5 | Servidor de desenvolvimento e build | Ciclo local rápido e bundle de produção |
| Tailwind CSS via CDN | Estilização utilitária | Mantém o estilo visual existente sem etapa adicional de CSS |
| Recharts | Gráficos do painel | Visualização dos indicadores comerciais |
| date-fns | Datas e prazos | Cálculo de atrasos e apresentação de datas |
| React Router, Lucide, clsx, tailwind-merge | Rotas, ícones e utilitários de interface | Dependências instaladas no projeto; a navegação principal é por abas locais |
| Web APIs (`localStorage`, `StorageEvent`, `fetch`, `FileReader`) | Persistência e integrações do navegador | Mantém o núcleo local e permite chamadas explícitas a serviços configurados |

## Estrutura do Projeto

```text
src/
├── App.tsx                 # Navegação por abas e composição da aplicação
├── main.tsx                # Ponto de entrada React
├── nucleo.ts               # Persistência local, IA e adaptadores de integração
├── components/
│   └── Comuns.tsx          # Campos, botões e componentes compartilhados
├── lib/
│   ├── dados.ts            # Hooks de leitura e atualização das coleções
│   ├── exemplos.ts         # Configuração, critérios e leads demonstrativos
│   ├── ia.ts               # Revisão assistida com validação de evidências
│   ├── motor.ts            # Qualificação, pontuação e requalificação
│   └── tipos.ts            # Tipos de domínio
└── telas/
    ├── Cadastro.tsx        # Entrada de leads
    ├── Config.tsx          # Preferências e integrações
    ├── Criterios.tsx       # Edição e simulação dos critérios
    ├── Decidir.tsx         # Decisão comercial e status
    ├── Ficha.tsx           # Detalhe, revisão e CRM
    ├── Fila.tsx            # Busca e priorização
    ├── Painel.tsx          # Indicadores e gráficos
    └── Qualificar.tsx      # Revisão da classificação
```

## Como Executar Localmente

```bash
git clone <URL_DO_REPOSITORIO>
cd qualificacao-automatica-de-leads
npm install
```

Copie `.env.example` para `.env.local` se quiser fornecer valores padrão para a API de IA. Também é possível configurar e testar credenciais pela tela Ajustes; os valores salvos ali ficam no `localStorage` deste navegador.

```bash
npm run dev
npm run build
```

Para executar sem IA, deixe a API key vazia: qualificação por regras, cadastro, fila e painel continuam disponíveis. O teste da API e a revisão assistida precisam de um endpoint compatível e de CORS para a origem local. O webhook CRM recebe `GET ?action=health` para teste e `POST` JSON no formato `{ "action": "upsert_lead", "idempotencyKey": "<id local>", "lead": { ... } }`. O adaptador do servidor deve autenticar o endpoint e encaminhar os campos ao CRM. Chaves no `localStorage` são adequadas apenas para uso local controlado; em produção, use um backend/proxy e não publique segredos no bundle do navegador.

## Roadmap de Evolução

1. Adicionar exportação e importação versionada de backup local, com validação de esquema.
2. Criar adaptador backend de CRM com mapeamento configurável de propriedades, deduplicação remota e registro de falhas/retries.
3. Persistir auditoria de mudanças de critérios e notas para facilitar revisão de decisões comerciais.
4. Incluir testes unitários para pontuação, mesclagem de leads e validação das respostas de IA.

## Configuração de IA

`.env.example` documenta `VITE_OPENAI_API_KEY`, `VITE_OPENAI_BASE_URL` e `VITE_OPENAI_MODEL`. A tela Ajustes permite editar e testar esses valores para uma API compatível com Chat Completions. Variáveis `VITE_*` são incorporadas no bundle durante o build; não use segredos em builds públicos.
