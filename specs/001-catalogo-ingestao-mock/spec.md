# Feature Specification: Mock Navegável — Catálogo e Ingestão de Ativos de Aplicação

**Feature Branch**: `001-catalogo-ingestao-mock`

**Created**: 2026-08-12

**Status**: Draft

**Input**: User description: mock navegável, funcional e local (React + TypeScript + Vite) para a POC "Catálogo e Ingestão de Ativos de Aplicação" da Fiserv, cobrindo cadastro de aplicação, importação por Git/ZIP, acompanhamento visual do processamento simulado, consulta semântica simulada e visualização de expiração (TTL) do índice RAG temporário. Sem integrações reais.

---

## Contexto e propósito

Este mock é uma ferramenta de **demonstração e validação** para a POC descrita no SDD (`SDD_Catalogo_Ingestao_Ativos_Aplicacao.md`). Seu objetivo é validar fluxo, experiência do usuário, modelo de informação e narrativa técnica **sem** implementar integrações reais (GitLab/Endeavor, MongoDB Atlas, Atlas Vector Search, Voyage AI, LLM, secrets, Private Link ou upload persistente em nuvem). Toda a lógica de importação, chunking, embedding e busca é **simulada localmente**.

O escopo do mock corresponde às Telas 1–3 e aos fluxos 8.1–8.3 do SDD, com estados de execução `QUEUED → FETCHING → CLASSIFYING → CHUNKING → EMBEDDING → READY` (além de `FAILED` e `EXPIRED`) conforme a seção 7.3 do SDD.

## Clarifications

### Session 2026-08-12

- Q: Histórico de execuções — armazenar/exibir várias execuções ou apenas a última? → A: Apenas a última execução por aplicação; "nova importação" substitui a execução anterior.
- Q: Múltiplas fontes de código por aplicação? → A: Uma fonte por aplicação no mock (fixa); não há UI para adicionar fontes.
- Q: "Reimportar"/"Nova importação"/"Tentar novamente" — reeditar a origem ou reutilizar? → A: Reutiliza a origem já cadastrada e reexecuta a simulação (sem reeditar URL/branch/ZIP).
- Q: Máximo de resultados exibidos na busca (topK)? → A: Até 8 resultados, alinhado a `SEARCH_TOP_K = 8` do SDD.
- Q: Arquivamento de aplicação (status `ARCHIVED`) está no escopo? → A: Fora de escopo; todas as aplicações permanecem `ACTIVE` (o campo é mantido no modelo por fidelidade ao SDD, sem ação de UI).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cadastrar aplicação e acompanhar a importação simulada (Priority: P1)

Como usuário (desenvolvedor/arquiteto), quero cadastrar uma aplicação informando nome, descrição e origem do código (URL Git ou arquivo ZIP) e acompanhar visualmente o progresso da importação simulada, para validar o fluxo de ponta a ponta de ingestão de ativos e a narrativa de estados de processamento.

**Why this priority**: É o ponto de entrada da POC e a base para todos os demais fluxos. Sem cadastro e ingestão simulada não há índice para consultar nem expiração para visualizar. Entrega valor sozinho ao demonstrar o modelo de informação e a jornada de importação.

**Independent Test**: Abrir o mock, clicar em "Nova aplicação", preencher nome/descrição, escolher origem Git (com URL válida) ou ZIP (com arquivo `.zip`), submeter e observar a aplicação avançar automaticamente pelos seis estados até `READY`, com métricas atualizadas e chunks criados ao final.

**Acceptance Scenarios**:

1. **Given** o formulário "Nova aplicação" aberto com origem `Repositório Git`, **When** o usuário informa nome, descrição e uma URL HTTP(S) válida e submete, **Then** o sistema cria a aplicação, a fonte e uma execução, direciona ao detalhe da aplicação e inicia a simulação automaticamente a partir de `QUEUED`.
2. **Given** o formulário "Nova aplicação" aberto com origem `Arquivo ZIP`, **When** o usuário seleciona um arquivo `.zip` e submete, **Then** o sistema exibe nome e tamanho do arquivo, cria a execução e inicia a simulação.
3. **Given** uma importação em andamento, **When** os estados avançam automaticamente a cada 700–1.000 ms, **Then** a interface exibe o estado atual, um indicador de progresso, mensagens coerentes por etapa e as métricas evoluindo progressivamente.
4. **Given** uma importação que chega a `READY`, **When** a simulação conclui, **Then** o sistema registra data de expiração de 7 dias, cria chunks mock e habilita a ação de consulta ao índice.
5. **Given** origem Git com URL em formato inválido, **When** o usuário tenta submeter, **Then** o sistema bloqueia a submissão e exibe mensagem de validação de URL HTTP(S).
6. **Given** uma importação em andamento, **When** o usuário aciona "Simular erro de importação", **Then** a execução conclui em `FAILED` com uma mensagem de erro fictícia compreensível.

---

### User Story 2 - Consultar o índice de código de forma contextualizada (Priority: P2)

Como usuário, quero fazer uma pergunta em linguagem natural sobre uma aplicação com índice pronto e receber apenas os trechos de código (chunks) relevantes daquela aplicação e execução, para validar a proposta de recuperação contextualizada que reduz o contexto enviado a uma LLM.

**Why this priority**: É o diferencial de valor da POC (RAG temporário), mas depende de haver uma execução `READY`. Demonstrável de forma independente usando as aplicações pré-carregadas.

**Independent Test**: A partir do detalhe de uma aplicação `READY`, abrir "Consultar índice", digitar (ou clicar em um exemplo) uma pergunta e verificar que a lista de resultados retorna chunks plausíveis com score, linguagem, caminho, intervalo de linhas e trecho, restritos àquela aplicação/execução.

**Acceptance Scenarios**:

1. **Given** uma aplicação `READY` com TTL válido, **When** o usuário abre "Consultar índice", **Then** vê o título, o texto de apoio sobre recuperação de chunks, o campo de pergunta e exemplos clicáveis.
2. **Given** a consulta contém termos como "valor", "transação" ou "calcula", **When** o usuário busca, **Then** os resultados priorizam `PAGT001.cbl` e `TRANSACAO.cpy`.
3. **Given** a consulta contém termos como "layout", "arquivo" ou "liquidação", **When** o usuário busca, **Then** os resultados priorizam `LIQUIDACAO.jcl` e `TRANSACAO.cpy`.
4. **Given** a consulta contém "Riachuelo" ou "cliente", **When** o usuário busca, **Then** os resultados priorizam `CLIENTE-RIA.cbl`.
5. **Given** uma consulta sem correspondência de palavras-chave, **When** o usuário busca, **Then** o sistema exibe estado vazio com sugestão de reformular a pergunta.
6. **Given** um resultado de busca, **When** o usuário expande um chunk, **Then** vê o conteúdo detalhado e um aviso amigável com a data/hora de expiração do índice.
7. **Given** os resultados retornados, **When** exibidos, **Then** pertencem exclusivamente à aplicação e execução selecionadas (nenhum repositório completo é enviado ou exibido).

---

### User Story 3 - Visualizar catálogo, estados e expiração (TTL) do índice (Priority: P3)

Como usuário, quero visualizar o catálogo de aplicações com seus estados de execução (pronto, processando, falhou, expirado) e a expiração do índice temporário, para entender rapidamente a saúde de cada ativo e a próxima ação recomendada.

**Why this priority**: Melhora a navegação e a narrativa de governança/retenção temporária, mas os fluxos P1 e P2 já entregam o núcleo da demonstração.

**Independent Test**: Abrir o catálogo pré-carregado, aplicar filtros por status, buscar por nome, e abrir uma aplicação `EXPIRED` para confirmar o aviso de índice indisponível e a ação de reimportação.

**Acceptance Scenarios**:

1. **Given** o catálogo carregado, **When** exibido, **Then** mostra título, texto curto, botão "Nova aplicação" e, por aplicação, nome, descrição, fonte, status da última execução, contadores resumidos, data de expiração e ações.
2. **Given** o filtro por status, **When** o usuário seleciona "pronto", "processando", "falhou" ou "expirado", **Then** a lista exibe apenas aplicações no estado escolhido; "todos" remove o filtro.
3. **Given** a busca textual, **When** o usuário digita parte do nome, **Then** a lista filtra por correspondência de nome.
4. **Given** uma aplicação `EXPIRED`, **When** o usuário abre o detalhe, **Then** vê alerta de que a busca está indisponível até nova importação e um botão "Reimportar para renovar índice".
5. **Given** uma aplicação `FAILED`, **When** o usuário abre o detalhe, **Then** vê a mensagem de erro acessível e um botão "Tentar novamente".
6. **Given** estados distintos, **When** exibidos, **Then** usam cores coerentes: `READY` verde, em processamento azul/âmbar com indicador de progresso, `FAILED` vermelho, `EXPIRED` cinza.

---

### Edge Cases

- **URL Git inválida ou vazia**: submissão bloqueada com mensagem de validação; branch assume `main` quando não informado.
- **Arquivo não-ZIP selecionado**: validação de interface rejeita extensões diferentes de `.zip` e orienta o usuário.
- **Consulta em aplicação não `READY` (processando, `FAILED` ou `EXPIRED`)**: a ação "Consultar índice" fica indisponível/desabilitada, com indicação do motivo.
- **Índice expirado (TTL vencido)**: busca indisponível; sistema orienta reimportação para renovar o índice.
- **Consulta sem correspondência**: estado vazio com sugestão de reformular a pergunta.
- **Dados de demonstração alterados pelo usuário**: ação discreta "Restaurar dados de demonstração" retorna o estado pré-carregado.
- **Recarregar a página durante uma simulação em andamento**: comportamento definido em Assumptions (o mock retoma a partir do estado persistido ou marca a execução como interrompida — a critério da implementação, sem quebrar a navegação).

## Requirements *(mandatory)*

### Functional Requirements

**Catálogo (Tela 1)**

- **FR-001**: O sistema MUST exibir uma página inicial de catálogo com título "Catálogo de Aplicações", o texto "Ativos de código preparados para busca contextualizada temporária." e um botão primário "Nova aplicação".
- **FR-002**: O sistema MUST listar as aplicações (em cards ou tabela) com nome, descrição, fonte, status da última execução, contadores resumidos, data de expiração e ações.
- **FR-003**: O sistema MUST oferecer filtro por status da execução (todos, pronto, processando, falhou, expirado) e busca textual por nome da aplicação.
- **FR-004**: O sistema MUST aplicar estilo visual por estado: `READY` verde; estados em processamento azul/âmbar com indicador de progresso; `FAILED` vermelho com mensagem acessível; `EXPIRED` cinza com aviso de indisponibilidade da busca.

**Nova aplicação (Tela 2)**

- **FR-005**: O sistema MUST oferecer um formulário (modal ou página) "Nova aplicação" com campos obrigatórios nome, descrição e tipo de origem (`Repositório Git` ou `Arquivo ZIP`).
- **FR-006**: Para origem Git, o sistema MUST exigir a URL do repositório, aceitar branch opcional com padrão `main` e validar que a URL tem formato HTTP(S).
- **FR-007**: Para origem ZIP, o sistema MUST oferecer seleção de arquivo, exibir nome e tamanho do arquivo e aceitar apenas `.zip` na validação de interface (sem descompactar nem analisar conteúdo).
- **FR-008**: Ao submeter, o sistema MUST criar a aplicação, a fonte e a execução mock, direcionar ao detalhe da aplicação e iniciar a simulação automaticamente.

**Detalhe da aplicação (Tela 3)**

- **FR-009**: O sistema MUST exibir no detalhe: nome, descrição e status; origem cadastrada (Git com URL/branch ou ZIP com nome/tamanho); e a última execução com status, início, fim, expiração e métricas.
- **FR-010**: O sistema MUST exibir uma linha do tempo dos seis passos de processamento (`QUEUED`, `FETCHING`, `CLASSIFYING`, `CHUNKING`, `EMBEDDING`, `READY`).
- **FR-011**: O sistema MUST oferecer o botão "Executar nova importação" e disponibilizar o botão "Consultar índice" somente quando o estado for `READY` e o TTL for válido. A nova importação MUST reutilizar a origem já cadastrada (sem reeditar URL/branch/ZIP) e MUST substituir a última execução da aplicação.
- **FR-012**: Para execução `FAILED`, o sistema MUST mostrar o erro e um botão "Tentar novamente"; para execução `EXPIRED`, MUST mostrar alerta e um botão "Reimportar para renovar índice". Ambas as ações MUST reutilizar a origem cadastrada e substituir a última execução.

**Simulação de processamento (Fluxo 4)**

- **FR-013**: Ao iniciar uma importação, o sistema MUST avançar automaticamente pelos estados `QUEUED → FETCHING → CLASSIFYING → CHUNKING → EMBEDDING → READY`, com cada transição ocorrendo a cada 700–1.000 ms.
- **FR-014**: Durante a simulação, o sistema MUST atualizar as métricas progressivamente e exibir mensagens coerentes por etapa (ex.: "Classificando arquivos COBOL, copybooks e JCL").
- **FR-015**: Ao concluir em `READY`, o sistema MUST criar chunks mock e registrar uma data de expiração de 7 dias.
- **FR-016**: O sistema MUST oferecer uma ação secundária "Simular erro de importação" que conclui a execução em `FAILED` com uma mensagem de erro fictícia compreensível.

**Consulta contextualizada (Tela/Fluxo 5)**

- **FR-017**: O sistema MUST oferecer uma consulta (página ou modal) acessível pelo detalhe da aplicação, com título "Consulta ao índice de código", texto de apoio informando que a busca retorna apenas chunks relevantes do índice temporário, campo de pergunta e exemplos clicáveis.
- **FR-018**: O sistema MUST retornar uma lista de resultados com score, linguagem, caminho do arquivo, intervalo de linhas e trecho de conteúdo, limitada a no máximo 8 resultados (topK), com opção de expandir o chunk em painel/bloco detalhado.
- **FR-019**: A busca MUST ser simulada por palavras-chave, priorizando: "valor"/"transação"/"calcula" → `PAGT001.cbl` e `TRANSACAO.cpy`; "layout"/"arquivo"/"liquidação" → `LIQUIDACAO.jcl` e `TRANSACAO.cpy`; "Riachuelo"/"cliente" → `CLIENTE-RIA.cbl`.
- **FR-020**: Para consulta sem correspondência, o sistema MUST exibir estado vazio com sugestão de reformular a pergunta.
- **FR-021**: Os resultados MUST ser restritos à aplicação e execução selecionadas; o sistema MUST NOT enviar nem exibir repositórios completos e MUST NOT realizar chamada a LLM (apenas recuperação).
- **FR-022**: A consulta MUST exibir um aviso de expiração com data/hora amigável do índice.

**Dados, persistência e escopo do mock**

- **FR-023**: O sistema MUST pré-carregar três aplicações fictícias: "Interface de Pagamentos" (Git, última execução `READY`, execução `run-interface-001` com métricas e quatro chunks de exemplo), "Emissor de Cartões" (ZIP, `FAILED` com erro "Arquivo contém extensão não permitida: .exe") e "Antiga Aplicação de Relatórios" (Git, `EXPIRED` com expiração no passado).
- **FR-024**: O sistema MUST persistir as alterações do usuário localmente (em memória ou `localStorage`) e oferecer uma ação discreta "Restaurar dados de demonstração".
- **FR-025**: O sistema MUST usar identificadores fictícios estáveis para os dados pré-carregados.
- **FR-026**: O sistema MUST NOT chamar APIs externas, MUST NOT incluir credenciais/tokens/URLs reais nem conteúdo real de cliente, e MUST validar apenas o formato da URL Git (importação sempre simulada).
- **FR-027**: O sistema MUST apresentar toda a interface em português do Brasil.
- **FR-028**: O sistema MUST fornecer feedback de carregamento, estados vazios, mensagens de erro e tooltips curtos para "RAG temporário", "chunk" e "TTL", garantindo contraste adequado e navegação básica por teclado.
- **FR-029**: O sistema MUST ser executável totalmente de forma local, sem backend, banco de dados ou autenticação.
- **FR-030**: O sistema MUST NOT incluir telas fora do escopo do MVP (CI/CD, geração de SDD oficial, aprovação humana, GraphRAG, diagramas ou modernização automática COBOL→Java).

### Key Entities *(include if feature involves data)*

- **Application (Aplicação)**: Ativo de aplicação cadastrado. Atributos: id, nome, descrição, status (`ACTIVE`/`ARCHIVED`), datas de criação/atualização. No mock, todas as aplicações permanecem `ACTIVE` — o valor `ARCHIVED` existe por fidelidade ao SDD, mas não há ação de arquivamento na UI.
- **CodeSource (Fonte de código)**: Origem do código de uma aplicação. Atributos: id, aplicação, tipo (`GIT`/`ZIP`), URL do repositório e branch (Git) ou nome/tamanho do arquivo (ZIP). No mock, cada aplicação possui exatamente uma fonte (sem UI para adicionar novas fontes).
- **IngestionRun (Execução de importação)**: Uma execução de ingestão simulada. Atributos: id, aplicação, fonte, status (`QUEUED`/`FETCHING`/`CLASSIFYING`/`CHUNKING`/`EMBEDDING`/`READY`/`FAILED`/`EXPIRED`), branch/commit opcionais, início/fim, expiração (TTL), estatísticas (arquivos descobertos/indexados/ignorados, chunks e embeddings criados) e erro opcional. O mock mantém apenas a última execução por aplicação; uma nova importação substitui a anterior.
- **CodeChunk (Chunk de código)**: Trecho de código indexado (mock). Atributos: id, aplicação, execução, caminho, linguagem, linha inicial/final, conteúdo, score opcional (na busca) e expiração.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A partir do catálogo, o usuário consegue cadastrar uma nova aplicação (Git ou ZIP) e vê-la atingir o estado `READY` em menos de 10 segundos, sem intervenção manual além da submissão.
- **SC-002**: 100% das importações simuladas percorrem visivelmente os seis estados na ordem `QUEUED → FETCHING → CLASSIFYING → CHUNKING → EMBEDDING → READY`, com métricas evoluindo a cada etapa.
- **SC-003**: Para as consultas de exemplo fornecidas, o chunk esperado aparece entre os resultados priorizados em 100% dos casos, e consultas sem correspondência exibem estado vazio com sugestão de reformulação.
- **SC-004**: 100% dos resultados de busca pertencem exclusivamente à aplicação e execução selecionadas (nenhum resultado de outra aplicação é exibido).
- **SC-005**: Toda aplicação com índice pronto exibe uma data/hora de expiração amigável, e aplicações expiradas bloqueiam a busca com orientação de reimportação em 100% dos casos.
- **SC-006**: Um revisor consegue completar a jornada de demonstração (cadastrar → acompanhar → consultar → observar expiração) sem instruções externas, apenas navegando pela interface.
- **SC-007**: A ação "Restaurar dados de demonstração" retorna o estado inicial pré-carregado em 100% das execuções, mesmo após alterações do usuário.
- **SC-008**: O projeto compila e executa localmente sem erros de build, e a interface funciona adequadamente em resoluções de notebook e desktop.

## Assumptions

- **Escopo de demonstração**: Todas as integrações do SDD (GitLab/Endeavor, MongoDB Atlas, Atlas Vector Search, Voyage AI, LLM, secrets, Private Link, upload persistente) são deliberadamente **simuladas ou omitidas**. O mock valida fluxo, UX e narrativa, não comportamento de produção.
- **TTL de 7 dias**: Adotado o valor sugerido no SDD (`RAG_TTL_DAYS = 7`, seção 10) como padrão do mock, contado a partir da criação do dado/execução. GAP do SDD sobre o prazo exato é resolvido usando esse padrão.
- **Persistência local**: Alterações do usuário são mantidas em `localStorage` (ou memória), sem backend. Não há multiusuário, autenticação nem RBAC (fora de escopo no SDD, seção 4.2).
- **Validação de origem**: Para Git valida-se apenas o formato HTTP(S) da URL; para ZIP valida-se apenas a extensão `.zip`, o nome e o tamanho do arquivo selecionado, sem descompactar ou analisar conteúdo.
- **Sem dados reais**: Todos os dados, URLs, nomes de arquivo e trechos de código são fictícios; nenhum conteúdo real da Fiserv é utilizado. O exemplo "Riachuelo/RIA" é um cenário fictício de regra por cliente/adquirente.
- **Simulação de busca**: A recuperação é feita por correspondência de palavras-chave sobre os chunks mock; não há geração de embeddings nem chamada de LLM. Scores exibidos são plausíveis, porém sintéticos.
- **Comportamento ao recarregar durante simulação**: O mock persiste o estado corrente da execução; ao recarregar, retoma a exibição a partir do estado persistido (uma execução interrompida pode ser reiniciada pelo usuário via "Executar nova importação"), sem quebrar a navegação.
- **Idioma**: Interface integralmente em português do Brasil.
- **Uma fonte e uma execução por aplicação**: O mock modela exatamente uma fonte de código por aplicação e mantém apenas a última execução; ações de nova importação, "Tentar novamente" e "Reimportar" reutilizam a origem cadastrada e substituem a execução anterior (sem histórico e sem reeditar a origem).
- **Limite de resultados da busca**: A consulta exibe no máximo 8 chunks (topK), conforme `SEARCH_TOP_K = 8` do SDD.
- **Arquivamento fora de escopo**: Não há ação para arquivar aplicações; o status `ARCHIVED` é mantido apenas no modelo de dados por fidelidade ao SDD.

## Mapeamento resumido para o SDD

| Item do mock | Referência no SDD |
|---|---|
| Estados de execução `QUEUED…READY`, `FAILED`, `EXPIRED` | Seção 7.3 (`ingestion_runs`) |
| Entidades Application / CodeSource / IngestionRun / CodeChunk | Seções 7.1–7.4 |
| Cadastro e importação Git / ZIP | Fluxos 8.1 e 8.2 |
| Consulta contextualizada por aplicação/execução | Fluxo 8.3 |
| TTL / retenção temporária (7 dias) | Seção 5 (Retenção), Seção 10 (`RAG_TTL_DAYS`) |
| Telas Catálogo / Detalhe / Consulta | Seção 12 (UX mínima) |
| Critérios de aceite (cadastro, importação, chunks, busca filtrada, expiração) | Seção 13 (CA-01…CA-08) |
| Exclusões (CI/CD, SDD oficial, GraphRAG, COBOL→Java) | Seção 4.2 |

### Conflitos/decisões (prompt × SDD)

- **Segurança/Git**: O SDD (11.1) exige credenciais via secret manager e validação anti-SSRF. Como este é um mock local sem integração real, apenas o **formato** da URL é validado e nenhuma credencial é manuseada. Decisão documentada conforme o SDD prevalecer sobre o mock apenas no escopo real.
- **Persistência/TTL real**: O SDD prevê TTL em MongoDB (7.4). No mock, a expiração é apenas **exibida/derivada** de datas fictícias, sem índice TTL de banco.
