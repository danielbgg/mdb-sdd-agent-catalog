# Quickstart — Mock Catálogo e Ingestão de Ativos de Aplicação

**Feature**: Mock Navegável — Catálogo e Ingestão de Ativos de Aplicação
**Date**: 2026-08-12

Guia rápido para instalar, executar, validar e demonstrar o mock localmente. (O código-fonte é criado na fase de implementação, `/speckit.implement`.)

## Pré-requisitos

- Node.js 18+ e npm 9+ (ou pnpm/yarn equivalentes)
- Navegador moderno (Chromium, Firefox ou Safari)

## Instalação e execução

```bash
# na raiz do repositório
npm install
npm run dev        # inicia o servidor de desenvolvimento Vite (http://localhost:5173)
```

## Build e verificações

```bash
npm run build      # compila TypeScript + build de produção (deve terminar sem erros)
npm run preview    # serve o build de produção localmente
npm run lint       # ESLint (deve terminar sem erros)
npm run test       # Vitest — lógica de simulação e busca
```

## Roteiro de demonstração (validação manual dos fluxos)

1. **Catálogo (US3)** — Abrir `/`. Verificar título "Catálogo de Aplicações", o texto de apoio, o botão "Nova aplicação" e as 3 aplicações pré-carregadas com badges de estado (`READY` verde, `FAILED` vermelho, `EXPIRED` cinza). Testar o filtro por status e a busca por nome.
2. **Nova aplicação — Git (US1)** — Clicar "Nova aplicação", escolher `Repositório Git`, informar nome/descrição e uma URL `https://...` válida; submeter. Confirmar redirecionamento ao detalhe e a simulação avançando `QUEUED → … → READY` com métricas evoluindo.
3. **Nova aplicação — ZIP (US1)** — Repetir escolhendo `Arquivo ZIP`, selecionar um `.zip`; confirmar exibição de nome/tamanho e a simulação até `READY`.
4. **Simular erro (US1)** — Durante uma importação, acionar "Simular erro de importação"; confirmar término em `FAILED` com mensagem compreensível e botão "Tentar novamente".
5. **Consulta (US2)** — No detalhe de "Interface de Pagamentos" (`READY`), abrir "Consultar índice". Testar exemplos:
   - "Onde é calculado o valor da transação?" → prioriza `PAGT001.cbl`/`TRANSACAO.cpy`.
   - "Qual é o layout do arquivo de liquidação?" → prioriza `LIQUIDACAO.jcl`/`TRANSACAO.cpy`.
   - "Existe regra específica para cliente Riachuelo?" → prioriza `CLIENTE-RIA.cbl`.
   - Consulta sem correspondência → estado vazio com sugestão. Expandir um chunk e conferir o aviso de expiração amigável.
6. **Expiração / TTL (US3)** — Abrir "Antiga Aplicação de Relatórios" (`EXPIRED`); confirmar alerta de busca indisponível e botão "Reimportar para renovar índice" (que reinicia a simulação e renova o TTL).
7. **Restaurar demonstração** — Acionar "Restaurar dados de demonstração" e confirmar o retorno ao estado inicial.

## Critérios de aceite atendidos (referência)

- SC-001/SC-002: cadastro → `READY` < 10 s percorrendo os 6 estados.
- SC-003/SC-004: consultas de exemplo priorizam o chunk esperado; resultados restritos à app/execução.
- SC-005: expiração amigável exibida; app expirada bloqueia busca.
- SC-007: "Restaurar dados de demonstração" recompõe o estado inicial.
- SC-008: `npm run build` e `npm run lint` sem erros.
