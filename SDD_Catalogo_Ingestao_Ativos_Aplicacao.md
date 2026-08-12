# SDD — Catálogo e Ingestão de Ativos de Aplicação

## 1. Controle do documento

| Campo | Valor |
|---|---|
| Versão | 0.1 — POC |
| Status | Rascunho para validação |
| Componente | Catálogo e Ingestão de Ativos de Aplicação |
| Objetivo da POC | Demonstrar cadastro, importação de um repositório, indexação vetorial de código e consulta contextualizada |
| Armazenamento | MongoDB Atlas |
| Embeddings | Voyage AI `voyage-code-3` (configurável) |
| Consumidores | Desenvolvedor, arquiteto e agente/LLM de apoio ao SDD |

## 2. Contexto e problema

A Fiserv busca uma plataforma para compreender e modernizar aplicações legadas, iniciando por COBOL para Java. A documentação disponível pode ser incompleta ou divergente do código em execução; além disso, o envio de repositórios completos à LLM tem alto custo e produz resultados pouco confiáveis quando falta contexto.

O componente proposto cria o ponto de entrada da POC: uma aplicação é cadastrada, o código é trazido de um repositório ou de um arquivo ZIP, processado em chunks e indexado semanticamente. Em seguida, uma consulta recupera apenas os trechos relevantes, reduzindo o contexto enviado à LLM.

Referências: [SDLC Platform](https://mongodb-be.glean.com/api/v1/downloadchatfile/ca702d244c0e43328fadeaeebd8e2581), [SDD Agent MVP](https://docs.google.com/presentation/d/1lzccOZDfghobrCYijWjekvFFeDX4CHwZZtpIDdLxxLo), [SDD Architecture Intelligence](https://drive.google.com/file/d/1EICco8sGOqSdwiaqNjJCbMZnnW_sw6ay), [Aprofundamento AI SDLC Platform](https://mongodb-be.glean.com/api/v1/downloadchatfile/3a3d778348a04972bc3c9c39cf0689b6) e [Fiserv — próximos passos](https://mongodb-be.glean.com/api/v1/downloadchatfile/637b07a509b14b5193d4add1f091ff7c).

## 3. Objetivos

* Permitir o cadastro de uma aplicação com nome, descrição e repositório associado.
* Aceitar código por URL de repositório Git ou upload de arquivo ZIP.
* Registrar uma execução de importação identificada por branch e commit, quando essas informações estiverem disponíveis.
* Extrair arquivos elegíveis, gerar chunks de código e embeddings com Voyage AI.
* Disponibilizar busca semântica filtrada por aplicação e execução de importação.
* Implementar retenção temporária: conteúdo de código, chunks e vetores expiram após prazo configurável.
* Registrar metadados, eventos e erros suficientes para auditoria operacional da POC.

## 4. Escopo

### 4.1 Incluído

* Interface web para listar, criar, visualizar e iniciar processamento de aplicações.
* Cadastro de uma ou mais fontes de código por aplicação.
* Ingestão por:
  * URL de repositório Git/Endeavor-GitLab, usando credencial de serviço configurada no ambiente.
  * Upload de ZIP com limite de tamanho configurável.
* Detecção inicial de extensão e linguagem.
* Inclusão de COBOL, copybooks, JCL, arquivos de configuração e arquivos de texto como candidatos a indexação, por lista configurável de extensões.
* Chunking orientado a arquivo, com tentativa de preservar unidades lógicas quando houver parser disponível.
* Geração de embeddings, persistência no MongoDB Atlas e busca vetorial.
* Tela ou API de consulta que devolve os chunks relevantes, seu caminho e a execução de origem.
* Expiração automática de conteúdo, chunks e embeddings.

### 4.2 Fora do escopo

* Integrações automáticas com Confluence, SharePoint, Jira, CI/CD, observabilidade ou CMDB.
* Webhooks Git, sincronização incremental por *change events* e processamento de deltas.
* Grafo corporativo de dependências, GraphRAG, análise de impacto e diagramas C4.
* Geração, revisão e aprovação do SDD oficial.
* Conversão automática de COBOL para Java.
* Suporte de produção, multi-tenancy, RBAC completo, alta disponibilidade e SLOs de produção.
* Retenção histórica/versionada de chunks e vetores após o TTL.

## 5. Decisões de arquitetura

| Decisão | Escolha para a POC | Justificativa |
|---|---|---|
| Unidade de catálogo | Aplicação separada de fonte de código | Uma aplicação poderá possuir mais de uma fonte sem mudança de modelo. |
| Entrada de código | Git ou ZIP | Atende ao acesso futuro ao Endeavor/GitLab e ao cenário imediato de exportação controlada. |
| Contexto para LLM | Busca vetorial de chunks, não repositório integral | Reduz volume de contexto e custo de tokens. |
| Modelo de embedding | `voyage-code-3`, por configuração | Especializado em recuperação de código; permite substituir versão/modelo sem alterar o modelo de dados. |
| Persistência | MongoDB Atlas + Vector Search | Centraliza catálogo, execução, chunks, vetores e estado de processamento. |
| Retenção | Temporária, controlada por TTL | É a decisão atual da POC; dados de código e embeddings devem expirar. |
| Fonte de verdade | Repositório/ZIP original | O índice RAG é um cache de recuperação, não um substituto do código-fonte. |

## 6. Arquitetura lógica

```text
[React Web UI]
       |
       v
[Catalog API / Python]
       |
       +--> [MongoDB Atlas]
       |       applications, code_sources, ingestion_runs,
       |       code_chunks, ingestion_events
       |
       +--> [Git client] --------> [Endeavor / GitLab]
       |
       +--> [ZIP staging] -------> [Arquivo enviado]
       |
       +--> [Chunker / classifier]
       |
       +--> [Voyage AI: voyage-code-3]
       |
       v
[Atlas Vector Search] --> [Query API] --> [Contexto recuperado]
```

O diretório de trabalho e o arquivo ZIP devem ficar em armazenamento efêmero e ser removidos ao fim da execução, mesmo em caso de falha. O código persistido em `code_chunks` também deve ter TTL.

## 7. Modelo de dados

### 7.1 `applications`

```json
{
  "_id": "app_<uuid>",
  "name": "Interface",
  "description": "Aplicação de processamento de transações eletrônicas.",
  "status": "ACTIVE",
  "createdAt": "<date>",
  "updatedAt": "<date>",
  "createdBy": "<user-id>"
}
```

Validações:

* `name`: obrigatório, 3 a 120 caracteres, único sob normalização case-insensitive na POC.
* `description`: obrigatória, máximo de 2.000 caracteres.
* `status`: `ACTIVE` ou `ARCHIVED`.

### 7.2 `code_sources`

```json
{
  "_id": "source_<uuid>",
  "applicationId": "app_<uuid>",
  "type": "GIT",
  "repositoryUrl": "<url>",
  "defaultBranch": "main",
  "credentialRef": "gitlab-service-account",
  "createdAt": "<date>",
  "updatedAt": "<date>"
}
```

Para upload, `type` será `ZIP`; `repositoryUrl`, `defaultBranch` e `credentialRef` serão ausentes. O arquivo físico não deve ser persistido no banco após o processamento.

### 7.3 `ingestion_runs`

```json
{
  "_id": "run_<uuid>",
  "applicationId": "app_<uuid>",
  "sourceId": "source_<uuid>",
  "input": {
    "type": "GIT",
    "branch": "main",
    "commitHash": "abc123",
    "archiveName": null
  },
  "status": "READY",
  "statistics": {
    "filesDiscovered": 0,
    "filesIndexed": 0,
    "chunksCreated": 0,
    "embeddingsCreated": 0,
    "filesSkipped": 0
  },
  "error": null,
  "startedAt": "<date>",
  "completedAt": "<date>",
  "expiresAt": "<date>"
}
```

Estados permitidos: `QUEUED`, `FETCHING`, `CLASSIFYING`, `CHUNKING`, `EMBEDDING`, `READY`, `FAILED`, `EXPIRED`.

### 7.4 `code_chunks`

```json
{
  "_id": "chunk_<uuid>",
  "applicationId": "app_<uuid>",
  "sourceId": "source_<uuid>",
  "runId": "run_<uuid>",
  "file": {
    "path": "src/PROGRAMA.cbl",
    "extension": ".cbl",
    "language": "COBOL",
    "sha256": "<sha256>"
  },
  "chunk": {
    "sequence": 4,
    "startLine": 120,
    "endLine": 188,
    "content": "<source-code>",
    "contentHash": "<sha256>"
  },
  "embedding": {
    "model": "voyage-code-3",
    "dimensions": 1024,
    "vector": [0.0],
    "createdAt": "<date>"
  },
  "expiresAt": "<date>"
}
```

Índices mínimos:

* `applications`: índice único em nome normalizado.
* `code_sources`: `{ applicationId: 1, repositoryUrl: 1 }`.
* `ingestion_runs`: `{ applicationId: 1, startedAt: -1 }` e TTL em `expiresAt`.
* `code_chunks`: `{ applicationId: 1, runId: 1, "file.path": 1 }`, índice de busca vetorial em `embedding.vector` e TTL em `expiresAt`.

## 8. Fluxos funcionais

### 8.1 Cadastro e importação por Git

1. Usuário cria a aplicação, informando nome e descrição.
2. Usuário informa URL do repositório e branch opcional.
3. API valida o formato da URL e cria `code_source` e `ingestion_run` com estado `QUEUED`.
4. Worker obtém a credencial de serviço, clona o repositório em diretório temporário e registra o commit resolvido.
5. Worker classifica arquivos, exclui binários, arquivos acima do limite e extensões não permitidas.
6. Worker gera chunks, embeddings e persiste documentos em `code_chunks`.
7. Worker atualiza métricas e marca a execução como `READY`.
8. Diretório temporário é removido.

### 8.2 Cadastro e importação por ZIP

1. Usuário cria ou seleciona uma aplicação existente.
2. Usuário envia ZIP e confirma o processamento.
3. API armazena o arquivo somente em área de staging efêmera e cria `ingestion_run` com estado `QUEUED`.
4. Worker valida tamanho, extensão, integridade do ZIP, proteção contra Zip Slip e número máximo de arquivos.
5. Worker extrai em diretório temporário e segue as etapas 5 a 8 do fluxo Git.

### 8.3 Consulta contextualizada

1. Usuário seleciona aplicação e, opcionalmente, uma execução ainda válida.
2. Usuário formula uma pergunta ou termo técnico.
3. API gera embedding da consulta com o modelo configurado.
4. Atlas Vector Search recupera os `k` chunks mais similares, filtrados por `applicationId`, `runId` e `expiresAt > now`.
5. API devolve conteúdo, score, caminho, linhas e referência da execução.
6. Um componente LLM futuro poderá usar a mesma resposta como *context pack*.

## 9. APIs propostas

| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/v1/applications` | Cria aplicação. |
| `GET` | `/v1/applications` | Lista aplicações. |
| `GET` | `/v1/applications/{applicationId}` | Obtém aplicação, fontes e últimas execuções. |
| `POST` | `/v1/applications/{applicationId}/sources/git` | Registra fonte Git e inicia ingestão. |
| `POST` | `/v1/applications/{applicationId}/sources/upload` | Recebe ZIP e inicia ingestão. |
| `GET` | `/v1/ingestion-runs/{runId}` | Consulta estado, métricas e erro da execução. |
| `POST` | `/v1/applications/{applicationId}/search` | Executa busca semântica. |

Exemplo de busca:

```json
POST /v1/applications/app_123/search
{
  "query": "Onde é calculado o valor da transação?",
  "runId": "run_456",
  "limit": 8
}
```

## 10. Regras de chunking e embedding

* O chunker deve processar somente arquivos de texto permitidos.
* Para COBOL, copybooks e JCL, a POC pode iniciar com chunking por linhas/tamanho, preservando sobreposição configurável entre chunks.
* Quando possível, o chunker deve priorizar fronteiras semânticas: programa, seção, parágrafo, `COPY`, `PROC`, classe, função ou método.
* Cada chunk deve registrar caminho, intervalo de linhas, hash e linguagem.
* Arquivos maiores que o limite configurado devem gerar evento `FILE_SKIPPED_SIZE_LIMIT`.
* A geração de embeddings deve ser idempotente por `contentHash + model + dimensions` dentro de uma execução.
* O modelo, dimensão, tamanho máximo de chunk, sobreposição, `topK` e TTL devem ser configuração de ambiente, não constantes de código.

Configuração inicial sugerida:

| Parâmetro | Valor inicial | Observação |
|---|---:|---|
| `EMBEDDING_MODEL` | `voyage-code-3` | Confirmar disponibilidade/contrato no ambiente. |
| `EMBEDDING_DIMENSIONS` | 1024 | Ajustável após teste de qualidade/custo. |
| `CHUNK_MAX_CHARS` | 4.000 | Ajustar por linguagem e limite do modelo. |
| `CHUNK_OVERLAP_CHARS` | 400 | Preserva continuidade em chunking linear. |
| `SEARCH_TOP_K` | 8 | Exposto na API dentro de limite máximo. |
| `RAG_TTL_DAYS` | 7 | Configurável; decisão atual é retenção temporária. |
| `MAX_UPLOAD_MB` | 100 | Configurável; validar com a Fiserv. |

## 11. Requisitos não funcionais e segurança

### 11.1 Segurança

* Credenciais Git não podem ser recebidas na interface nem persistidas em texto claro no MongoDB.
* O campo `credentialRef` deve referenciar um secret manager ou variável segura do ambiente.
* URLs de repositórios devem ser validadas contra lista permitida de hosts para evitar SSRF.
* O worker deve bloquear execução de arquivos e tratar todo conteúdo importado como dado não confiável.
* ZIP deve ser protegido contra arquivos com caminhos relativos, expansão excessiva e conteúdo binário inesperado.
* O acesso ao Atlas e às fontes Git deve usar a conectividade aprovada pela Fiserv, incluindo Private Link quando aplicável.
* Logs não devem registrar código-fonte, tokens de acesso ou vetores completos.

### 11.2 Confiabilidade e observabilidade

* Cada transição de estado da execução deve gerar evento em `ingestion_events`.
* Métricas: execuções por estado, duração por etapa, arquivos indexados/ignorados, chunks gerados, falhas de embedding e latência de busca.
* Falhas devem ser recuperáveis por nova execução manual; uma falha não pode alterar aplicação ou execuções anteriores.
* A UI deve exibir estado atual, progresso, contadores, motivo de erro e data de expiração.

## 12. UX mínima

### Tela 1 — Catálogo

* Lista de aplicações: nome, descrição resumida, quantidade de fontes, última execução, status e expiração do índice.
* Ação “Nova aplicação”.

### Tela 2 — Detalhe da aplicação

* Dados de cadastro.
* Fontes cadastradas.
* Ações “Importar de Git” e “Enviar ZIP”.
* Histórico de execuções enquanto ainda estiverem vigentes.

### Tela 3 — Consulta

* Campo de pergunta.
* Seletor de execução.
* Lista de chunks retornados com score, arquivo, linhas e trecho de código.
* Aviso visível: “Resultado baseado no índice temporário; expira em <data>”.

## 13. Critérios de aceite da POC

| ID | Critério |
|---|---|
| CA-01 | Usuário consegue criar uma aplicação com nome e descrição. |
| CA-02 | Usuário consegue iniciar importação por URL Git e por ZIP. |
| CA-03 | O sistema registra origem, execução, status e commit quando disponível. |
| CA-04 | Um conjunto de arquivos COBOL, copybooks e JCL é identificado e indexado. |
| CA-05 | Cada chunk indexado contém caminho, intervalo de linhas, hash, modelo e data de expiração. |
| CA-06 | Uma pergunta recupera somente chunks da aplicação e execução selecionadas. |
| CA-07 | A interface mostra progresso e erros compreensíveis de ingestão. |
| CA-08 | Conteúdo, chunks e vetores expiram automaticamente no prazo configurado. |
| CA-09 | Credenciais e conteúdo de código não aparecem em logs de aplicação. |
| CA-10 | O diretório local e o ZIP de staging são removidos ao término ou falha da execução. |

## 14. Riscos, premissas e GAPs

| Tipo | Item | Tratamento proposto |
|---|---|---|
| Premissa | A Fiserv disponibilizará um repositório ou ZIP representativo. | Validar antes do início da implementação. |
| Premissa | Haverá conectividade aprovada entre o ambiente de processamento, GitLab/Endeavor, Atlas e Voyage AI. | Confirmar Private Link, rota, DNS e credenciais. |
| GAP | Prazo exato de TTL. | Iniciar com 7 dias e validar com Fiserv. |
| GAP | Limites de tamanho/volume do repositório piloto. | Medir no primeiro pacote e ajustar limites. |
| GAP | Modelo Voyage e dimensão final. | Executar teste de recuperação com consultas COBOL reais. |
| Risco | Código ou documentação conter dados sensíveis. | Aplicar princípio de menor privilégio, controle de rede e revisão de dados antes da carga. |
| Risco | Chunking linear reduzir contexto de COBOL. | Avaliar parser/heurísticas por seção em iteração posterior. |
| Risco | ZIP malformado ou com expansão excessiva. | Validar arquivo, limite de extração e caminhos antes de processar. |

## 15. Plano de implementação sugerido

1. Provisionar projeto Atlas, conectividade e credenciais de teste.
2. Criar coleções, validações JSON Schema, índices operacionais, índice vetorial e TTL.
3. Implementar API e interface de cadastro de aplicação.
4. Implementar ingestão por ZIP com validações e staging efêmero.
5. Implementar ingestão Git por URL usando credencial de serviço.
6. Implementar classificador, chunker, geração de embeddings e acompanhamento de execução.
7. Implementar busca semântica e tela de consulta.
8. Executar teste com repositório/pacote COBOL piloto; ajustar chunking, dimensão, `topK` e TTL.

## 16. Evolução posterior

Após a validação do MVP, o componente poderá evoluir para ingestão de fontes documentais, atualização incremental por Git, retenção versionada por commit, análise determinística por AST/parser, catálogo de dependências, GraphRAG, *context pack* tokenizado e geração governada de SDD.
