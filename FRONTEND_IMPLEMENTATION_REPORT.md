# Relatório de implementação do frontend Lab Guard

## 1. Base e funcionalidades implementadas

Contrato lido integralmente antes das alterações: `/home/diow/firewall-api-backend/FRONTEND_INTEGRATION.md`. O documento solicitado não estava na raiz deste frontend. O backend e o LaTeX não foram alterados.

- Tela administrativa **Professores por Laboratório**, integrada ao layout e ao menu existentes.
- Tabela com professor, laboratório, data e administrador da vinculação, situação, data e administrador da remoção, e ações.
- Filtros combinados por `teacherId`, `labId` e `status=active|removed|all`; padrão `active`, sem paginação ou busca textual no servidor.
- Opções de filtro também incluem referências preservadas no histórico para permitir consultar vínculos de usuários/laboratórios excluídos. Uma consulta administrativa `status=all` fornece essas referências; elas não são oferecidas para novos vínculos.
- Modal de cadastro com professores `PROFESSOR` e `isActive === true`, username/email e laboratórios retornados por `/labs`, inclusive sem bloco. Validação de UUID v4, inteiro positivo de 32 bits, obrigatoriedade e elegibilidade local; validação final na API.
- Criação e remoção com indicador de carregamento, bloqueio de múltiplos envios, confirmação de remoção, mensagens de erro/sucesso e recarga da listagem.
- Histórico na própria tela por `status=removed|all`. Não há restauração nem edição de vínculos; nova vinculação usa novo POST.
- Cadastro de laboratório com bloco opcional, sem seleção automática. Campo vazio do formulário é convertido em `null` antes da requisição.
- Edição administrativa de nome, sub-rede e bloco. Bloco inalterado é omitido; desassociação envia `null`. `status` não é enviado no PATCH administrativo.
- Exibição **Sem bloco** no dashboard, listagem e seleção de laboratórios; filtro exclusivo `withoutBlock=true`.
- Ações de exclusão de laboratórios e usuários adicionadas aos painéis existentes. Exclusão de blocos preservada e com orientação para desassociação. DELETE é independente da desativação do usuário.
- Tratamento de 204 sem leitura de JSON preservado no cliente HTTP; itens excluídos são removidos da listagem ativa e há mensagens de sucesso.
- Tratamento dos impedimentos de exclusão de laboratório sem liberar Internet automaticamente.
- Operações de conectividade preservadas para professores. `LAB_ACCESS_DENIED` recebe mensagem amigável sem logout, alteração otimista de estado ou tentativa por outro endpoint.
- Consulta de firewall distingue sincronização, divergência e desconhecido, incluindo HTTP 200 com `error`.
- Reconciliação mantém confirmação explícita, exige confirmação da API para sucesso e aproveita `details` válidos em erros. `changeApplied=null` é comunicado como resultado incerto; `true` em erro não é tratado como sincronização.
- Falha de recarga após criação/alteração de conectividade confirmada pela API é comunicada separadamente, preservando o laboratório retornado pelo servidor.

## 2. Arquivos criados

- `src/core/domain/assignment.ts`
- `src/core/services/assignmentService.ts`
- `src/core/http/errorMessage.ts`
- `src/presentation/components/AssignmentsPanel.tsx`
- `FRONTEND_IMPLEMENTATION_REPORT.md`
- `FRONTEND_VALIDATION_RESULTS.md`
- `FRONTEND_BACKEND_GAPS.md`

## 3. Arquivos modificados

- `src/core/adapters/httpLabRepository.ts`
- `src/core/adapters/inMemoryLabRepository.ts`
- `src/core/auth/authService.ts`
- `src/core/domain/lab.ts`
- `src/core/domain/user.ts`
- `src/core/http/apiClient.ts`
- `src/core/index.ts`
- `src/core/ports/labRepository.ts`
- `src/core/services/labControlService.ts`
- `src/core/services/userService.ts`
- `src/presentation/App.tsx`
- `src/presentation/components/BlocksPanel.tsx`
- `src/presentation/components/Header.tsx`
- `src/presentation/components/LabRow.tsx`
- `src/presentation/components/LabsPanel.tsx`
- `src/presentation/components/Sidebar.tsx`
- `src/presentation/components/UsersPanel.tsx`
- `src/presentation/hooks/useLabFirewallStatus.ts`
- `src/presentation/styles.css`
- `src/presentation/types.ts`
- `tsconfig.json`

## 4. Rotas e navegação

A aplicação não usa React Router nem URLs para suas telas. Foi adicionado o identificador interno `assignments` ao tipo `Page`, com proteção no callback de navegação e na renderização. `users` e `blocks` também receberam proteção na renderização. Nenhuma rota HTTP de página foi inventada.

O item administrativo aparece somente para `ADMIN`. A navegação móvel permite acessar as mesmas telas quando o CSS existente oculta a sidebar.

## 5. Serviços HTTP

- Novo `assignmentService`: GET/POST `/lab-teacher-assignments`, DELETE `/lab-teacher-assignments/:id` usando o UUID do vínculo.
- `httpLabRepository`: filtro tipado de blocos, PATCH administrativo e DELETE de laboratório.
- `userService`: DELETE de usuário, preservando ativação/desativação e promoção.
- `blockService` e `labFirewallService`: endpoints e contratos preservados.
- `apiClient`: preserva Bearer JWT, armazenamento e refresh; compartilha refresh pendente para evitar concorrência com tokens rotativos, preserva `details` e sinaliza encerramento de sessão após 401 definitivo ou conta desativada em operação protegida. `LAB_ACCESS_DENIED` não encerra sessão.
- `authService`: identidade/perfil obtidos de `/auth/me`; tipo alinhado a PublicUser. Não usa propriedades hipotéticas na resposta do login.

## 6. Tipos TypeScript

- `Lab.block` agora aceita `null`, sem acrescentar `blockId` ou autoria à resposta.
- `CreateLabInput`/`CreateLabParams` aceitam bloco opcional ou nulo.
- `UpdateLabInput` e `LabFilter` representam os contratos administrativos; o filtro impede combinar bloco e `withoutBlock=true` na tipagem e na montagem da URL.
- `UserRole` usa somente `ADMIN | PROFESSOR`; `AuthUser` corresponde a `SystemUser`/PublicUser.
- `AssignmentResponse`, `AssignmentFilter` e `CreateAssignmentInput` refletem os campos documentados.
- `ApiError` preserva `details: unknown`, inspecionado antes de usar os diagnósticos do firewall.
- Adaptador em memória atualizado apenas para continuar compatível com a interface; o App continua usando `httpLabRepository`.

## 7. Componentes e padrões reutilizados

Mantidos `App`, `Sidebar`, `Header`, `LabsPanel`, `LabRow`, `BlocksPanel`, `UsersPanel` e o hook de firewall. Reutilizados classes de painel, formulários/modais, selects, botões, mensagens `formError`/`formNotice`, estados/badges, filtros CSS e confirmação nativa `window.confirm` já utilizada nos blocos. Datas seguem `toLocaleString('pt-BR')`, como no painel de usuários.

Não existe componente genérico de tabela no projeto: as listagens existentes são específicas a seus recursos. A tela nova usa tabela HTML semântica com as mesmas cores, bordas, espaçamentos e classes de controles, com rolagem horizontal para telas menores. Nenhuma biblioteca foi instalada.

## 8. Permissões

Perfil vem de `/auth/me`. Painéis de usuários, blocos e vínculos e ações administrativas de laboratórios são exclusivos de ADMIN no frontend. Professores preservam listagem, bloqueio/liberação, consulta e reconciliação; cada autorização é decidida pelo backend, sem dedução pela listagem. Não são feitas consultas administrativas por professores.

## 9. Problemas encontrados

- Documento novo de integração localizado no repositório irmão; `API_CONTRACT.md` local contém contrato anterior e não foi usado como fonte para as novas implementações.
- Node padrão 20.12.2 não atende ao Vite instalado. Build executado com Node 24.15.0 já disponível, sem instalar dependências.
- TypeScript instalado rejeitou `baseUrl` obsoleto (TS5101). Removida essa opção e mantidos os aliases com caminhos relativos explícitos.
- Não há lint configurado nem infraestrutura de testes unitários. Não foram adicionados frameworks ou arquivos de teste.
- Sem ferramenta de navegador disponível nesta sessão ou credenciais fornecidas para execução funcional autenticada. Não foi estabelecido um ambiente integrado de validação.

## 10. Pendências

Executar a validação funcional manual integrada indicada em `FRONTEND_VALIDATION_RESULTS.md`, com contas ADMIN/PROFESSOR e ambiente controlado de firewall. Nenhuma operação foi enviada ao roteador nesta tarefa.

A ausência de consulta de vínculos próprios para professores permanece uma limitação do contrato; ver `FRONTEND_BACKEND_GAPS.md`.
