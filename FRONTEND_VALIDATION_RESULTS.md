# Resultados de validação do frontend Lab Guard

## 1. Build

**Aprovado**, exit code 0:

```bash
PATH=/home/diow/.nvm/versions/node/v24.15.0/bin:$PATH npm run build
```

Vite 8.0.16 compilou 1796 módulos e gerou `dist/`. Nenhuma dependência foi instalada ou alterada. A primeira tentativa com o Node padrão 20.12.2 falhou por incompatibilidade de versão do runtime; o build final usa Node 24.15.0 já instalado.

## 2. TypeScript

**Aprovado**, exit code 0:

```bash
./node_modules/.bin/tsc --noEmit
```

A primeira execução identificou TS5101 na opção preexistente `baseUrl`. Corrigido `tsconfig.json` removendo essa opção e usando os mesmos aliases com caminhos `./src/...`. A verificação final não apresentou erros, incluindo os componentes existentes e o adaptador em memória.

## 3. Lint, imports e dependências

**Lint não executado: não configurado.** `npm run` lista somente `dev`, `build` e `preview`; não há configuração/dependência ESLint no projeto. Não foi instalado linter nem framework de testes.

Imports e resolução dos aliases conferidos por TypeScript e Vite. `package.json` e `package-lock.json` não foram modificados.

`git diff --check`: **aprovado**, sem erros de whitespace.

## 4. Conferência estática de contratos

Fonte lida integralmente: `/home/diow/firewall-api-backend/FRONTEND_INTEGRATION.md`.

| Operação | Método/caminho relativo à base `/api` | DTO/query conferido |
| --- | --- | --- |
| Perfil | GET `/auth/me` | PublicUser; sem campos inventados de permissão |
| Listar vínculos | GET `/lab-teacher-assignments` | Somente teacherId, labId e status; array direto; sem paginação |
| Criar vínculo | POST `/lab-teacher-assignments` | Exatamente labId numérico e teacherId UUID v4; sem autoria/datas |
| Remover vínculo | DELETE `/lab-teacher-assignments/:id` | UUID do vínculo; sem corpo; 204 |
| Selecionar professores | GET `/users` | Sem query; filtro local PROFESSOR e ativo |
| Listar laboratórios | GET `/labs` | Sem query, blockId ou withoutBlock=true; nunca ambos os filtros |
| Criar laboratório | POST `/labs` | name, subnet, status e blockId UUID ou null |
| Editar laboratório | PATCH `/labs/:id` | name/subnet e blockId somente se alterado; null desassocia; sem status |
| Excluir laboratório | DELETE `/labs/:id` | Sem corpo; 204 |
| Excluir usuário | DELETE `/users/:id` | Sem corpo; 204; separado de isActive |
| Blocos | GET/POST `/blocks`, PATCH/DELETE `/blocks/:id` | Preservados; nome com limite 80; DELETE 204 |
| Conectividade | PATCH `/labs/:id/status` | Somente status; LabResponse |
| Consulta de firewall | GET `/labs/:id/firewall-status` | Sem corpo/query; boolean ou null e error inspecionados |
| Reconciliação | POST `/labs/:id/firewall-reconcile` | Sem corpo; success/isSynchronized/error e details em falhas |
| Histórico existente | GET `/history` | Array existente de conectividade; não usado para vínculos |

Tipos de resposta conferidos: LabResponse sem timestamps/autoria/blockId, PublicUser, BlockResponse, AssignmentResponse e os diagnósticos de firewall. Datas ISO formatadas em pt-BR. Listagens não dependem de envelopes/paginação inexistentes.

## 5. Revisão de erros e estados (estática)

- Conferidos os códigos específicos de criação/remoção de vínculos, exclusões, falta de vínculo, conta inativa e concorrência; decisões por status/code, sem comparar texto de message.
- Cliente preserva tratamento de 204 sem parse JSON e encerra a sessão após 401 definitivo em requisição protegida.
- LAB_ACCESS_DENIED em consulta, alteração e reconciliação não encerra sessão, não indica operação concluída e não inicia fallback por outro endpoint.
- Botões e guardas de envio impedem repetição durante criação/remoção de vínculos. Formulários mostram carregamento/erros e fecham após sucesso.
- Consulta com HTTP 200/error não indica sincronizado. Reconciliação exige confirmação da API e não copia estado do roteador para a política persistida.
- Diagnósticos de falha de reconciliação substituem observações antigas, comunicando aplicação incerta quando apropriado.
- Ações e navegação administrativas protegidas no frontend; autorizações definitivas continuam no backend.
- Leituras e listagens assíncronas descartam respostas de efeitos anteriores quando filtros/telas mudam.

Esta revisão de código não equivale a validação funcional em navegador ou com a API em execução.

## 6. Validações funcionais realizadas

**Nenhum cenário funcional integrado foi executado.** Foram executados build, compilação TypeScript, conferência estática de contratos e verificação de diff. Não havia ferramenta de navegador disponível nesta sessão nem credenciais de integração fornecidas; não foi estabelecido ambiente integrado autenticado. A tentativa de inspeção de portas com `ss -ltn` foi limitada pelo sandbox e não comprova disponibilidade ou indisponibilidade do backend.

Nenhuma requisição foi enviada ao roteador; não foram realizados bloqueios, liberações ou reconciliações reais.

## 7. Validações funcionais não executadas / roteiro pendente

Em ambiente controlado, verificar manualmente:

1. Login ADMIN, acesso ao menu/tela de vínculos e navegação móvel; PROFESSOR não acessa painéis administrativos.
2. Seleção exclui administradores e professores inativos e aceita laboratórios sem bloco.
3. Criação de vínculo, validações obrigatórias, duplo envio e mensagens 404/409; listagem recarrega após sucesso.
4. Remoção com confirmação usa UUID do vínculo, aceita 204 e mostra histórico com responsáveis.
5. Filtros professor/laboratório/active/removed/all combinados; referências excluídas permanecem consultáveis pelo histórico.
6. Nova vinculação usa POST e preserva a linha removida anterior.
7. Cadastro sem bloco, associação/troca/desassociação na edição e preservação de bloco inalterado.
8. Filtro Sem bloco envia exclusivamente withoutBlock=true; todos omite ambos os parâmetros.
9. PROFESSOR sem vínculo recebe LAB_ACCESS_DENIED nos três endpoints operacionais sem perder sessão ou alterar status local.
10. Exclusões de usuário/bloco/laboratório removem registros após 204; inativação continua reversível.
11. BLOCK_IN_USE, LAB_BLOCKING_POLICY_ACTIVE, LAB_FIREWALL_STATE_UNVERIFIED e LAB_OPERATION_IN_PROGRESS mantêm registro e comunicam impedimento.
12. Consulta de firewall com true/false/null e HTTP 200 com error; reconciliação só depois de confirmação e sucesso real da API.
13. Falhas de reconciliação com details e changeApplied=true/false/null não geram confirmação indevida.
14. Refresh rotativo concorrente, sessão expirada, usuário excluído e conta desativada.

Operações que alteram firewall exigem autorização do responsável e um ambiente apropriado; elas não foram executadas nesta entrega.

## 8. Erros identificados e situação final

- Runtime Node padrão incompatível: contornado usando Node 24.15.0 instalado.
- TypeScript TS5101: corrigido no tsconfig.
- Nenhum erro de build/TypeScript/diff permaneceu nas execuções finais.
- Lint indisponível por ausência de configuração.
- Integração funcional permanece pendente. Não se declara a integração totalmente validada.
