# UTFPR Lab Guard

Interface web para gerenciar o acesso à Internet dos laboratórios de informática da UTFPR. O sistema permite consultar laboratórios, bloquear ou liberar conectividade, verificar divergências com o firewall e administrar usuários, blocos e vínculos entre professores e laboratórios.

Este repositório contém o **frontend**, desenvolvido com React e TypeScript. A aplicação consome uma API HTTP externa, responsável pela autenticação, autorização, persistência, histórico e execução das operações no firewall Linux via SSH/IPTables. O backend e a configuração do roteador não fazem parte deste repositório.

## Sumário

- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Requisitos](#requisitos)
- [Instalação e execução](#instalação-e-execução)
- [Configuração de ambiente](#configuração-de-ambiente)
- [Comandos disponíveis](#comandos-disponíveis)
- [Guia de uso](#guia-de-uso)
- [Perfis e permissões](#perfis-e-permissões)
- [Arquitetura e estrutura](#arquitetura-e-estrutura)
- [Integração com a API](#integração-com-a-api)
- [Autenticação e sessão](#autenticação-e-sessão)
- [Regras e validações](#regras-e-validações)
- [Build e publicação](#build-e-publicação)
- [Verificação e testes](#verificação-e-testes)
- [Solução de problemas](#solução-de-problemas)
- [Limitações conhecidas](#limitações-conhecidas)
- [Documentação complementar](#documentação-complementar)
- [Manutenção e contribuição](#manutenção-e-contribuição)
- [Licença](#licença)

## Funcionalidades

| Área | Recursos |
| --- | --- |
| Acesso | Cadastro de conta, login por e-mail e senha, restauração de sessão e logout. |
| Dashboard | Total de laboratórios, quantidade liberada/bloqueada e visão geral dos ambientes. |
| Laboratórios | Listagem, filtro por bloco ou sem bloco, cadastro, edição e exclusão administrativa. |
| Conectividade | Bloqueio/liberação de Internet por laboratório, sujeito à autorização da API. |
| Firewall | Consulta do estado observado, indicação de sincronização/divergência/estado desconhecido e reconciliação com confirmação. |
| Histórico | Consulta de operações de conectividade com usuário, laboratório, ação e data. |
| Blocos | Cadastro, renomeação e exclusão de blocos. |
| Usuários | Listagem, ativação/desativação, promoção a administrador e exclusão. |
| Professores por Laboratório | Criação e remoção de vínculos, filtros por professor/laboratório/situação e consulta dos responsáveis e datas. |
| Navegação | Menu lateral e seletor de páginas em telas menores, com opções conforme o perfil. |

## Tecnologias

Versões registradas no `package-lock.json` no momento da elaboração desta documentação:

| Tecnologia | Versão | Uso |
| --- | --- | --- |
| React / React DOM | 19.2.7 | Componentes e renderização da interface. |
| TypeScript | 6.0.3 | Tipagem estática com modo estrito. |
| Vite | 8.0.16 | Servidor de desenvolvimento e build. |
| Plugin React para Vite | 6.0.2 | Integração de React com Vite. |
| Lucide React | 1.21.0 | Ícones. |
| CSS / CSS Modules | — | Estilos globais e de componentes. |
| Fetch API | Nativa do navegador | Requisições HTTP. |

O `package.json` declara dependências como `latest`; o lockfile fixa as versões resolvidas. Use `npm ci` para reproduzir a instalação registrada.

## Requisitos

- Node.js compatível com o Vite instalado: **20.19+ na linha 20, ou 22.12+**. Recomenda-se padronizar o ambiente com Node.js 24.
- npm disponível no ambiente.
- Navegador moderno com JavaScript e `localStorage` habilitados.
- Backend compatível, acessível pelo navegador e configurado para aceitar a origem do frontend quando houver CORS.
- Conta ativa para acesso ao painel e uma conta `ADMIN` para administração.

Não há banco de dados, serviço SSH ou firewall para iniciar dentro deste frontend. A preparação desses serviços e do primeiro administrador deve seguir a documentação do backend.

## Instalação e execução

Na raiz do repositório:

```bash
node --version
npm --version
npm ci
```

Se ainda não existir um `.env`, copie o modelo:

```bash
cp .env.example .env
```

Ajuste a URL da API no `.env`:

```dotenv
VITE_API_URL=http://localhost:3000/api
```

Com o backend disponível, inicie o frontend:

```bash
npm run dev
```

Acesse a URL informada pelo Vite no terminal, normalmente `http://localhost:5173`. Se a porta estiver ocupada, o Vite poderá escolher outra. Para definir uma porta:

```bash
npm run dev -- --port 5174
```

O script de desenvolvimento escuta em `0.0.0.0`, permitindo acesso por outras máquinas quando a rede permitir. Nesse caso, configure `VITE_API_URL` com um endereço do backend acessível a esses navegadores: `localhost` sempre aponta para a máquina de quem abre a página.

## Configuração de ambiente

| Variável | Exemplo | Comportamento |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3000/api` | Base das requisições. Deve incluir `/api`, quando esse for o prefixo do backend, e não terminar com `/`. Se ausente, o cliente usa `/api` na mesma origem do frontend. |

As variáveis `VITE_*` são incorporadas ao JavaScript servido ao navegador. Use-as para configurações públicas, como a URL da API; credenciais de banco, chaves privadas e senhas SSH pertencem ao backend.

Reinicie o servidor de desenvolvimento após alterar o `.env`. Para produção, gere um novo build quando mudar essa configuração. Também é possível usar arquivos de ambiente específicos, como `.env.production`, conforme o carregamento de ambiente do Vite.

Não existe proxy de API configurado em `vite.config.ts`. Para usar a base relativa `/api`, a infraestrutura precisa encaminhar esse caminho ao backend; caso contrário, configure uma URL absoluta. Arquivos `.env` locais são ignorados pelo Git, enquanto `.env.example` é versionado.

## Comandos disponíveis

| Comando | Finalidade |
| --- | --- |
| `npm ci` | Instala as dependências a partir do lockfile. |
| `npm run dev` | Inicia o Vite em desenvolvimento, escutando em `0.0.0.0`. |
| `npm run build` | Gera os arquivos estáticos em `dist/`. |
| `npm run preview` | Serve o build para conferência local, normalmente na porta 4173. |
| `npx --no-install tsc --noEmit` | Verifica os tipos sem gerar arquivos ou instalar outro compilador. |
| `git diff --check` | Verifica problemas de whitespace nas alterações rastreadas. |

O build usa `vite build` e não executa a verificação completa de tipos. Execute também o TypeScript antes de entregar alterações. Não existem scripts `test` ou `lint` configurados.

## Guia de uso

### Cadastro e acesso

1. Na tela de login, escolha **Cadastre-se** para informar nome, e-mail e senha.
2. Após o cadastro, a interface orienta aguardar aprovação de um responsável.
3. Um administrador pode ativar a conta pelo painel de usuários.
4. Entre com e-mail e senha. O frontend consulta a identidade e o perfil na API antes de carregar o painel.

Não há credenciais padrão definidas neste repositório. O fluxo de criação do primeiro administrador depende do backend.

### Organização dos laboratórios

1. Como administrador, cadastre os blocos, se desejar agrupar os ambientes.
2. Em **Laboratórios**, cadastre nome, sub-rede IPv4/CIDR, situação inicial e bloco opcional.
3. Use a edição para atualizar nome, sub-rede ou associação ao bloco. Selecione **Sem bloco** para desassociar.
4. Filtre por um bloco específico, por laboratórios sem bloco ou por todos.

### Vínculos de professores

1. Como administrador, abra **Professores por Laboratório**.
2. Escolha **Vincular professor**, selecione um professor ativo e um laboratório e confirme.
3. Use os filtros de professor, laboratório e situação para consultar vínculos ativos, removidos ou todos.
4. Para remover, selecione a ação correspondente e confirme no diálogo.

Cada vínculo registra professor, laboratório, data e administrador responsável. A remoção preserva o registro para consulta. Vincular novamente cria um novo vínculo; não há restauração do vínculo removido.

### Operação de conectividade e firewall

Na tela **Laboratórios**, use a ação de bloqueio/liberação para solicitar a mudança de conectividade. A interface aguarda a resposta da API antes de atualizar o estado. Após sucesso, recarrega laboratórios e histórico; se essa recarga falhar, preserva o laboratório retornado pelo servidor e informa a falha de atualização separadamente.

As verificações de firewall ocorrem para os laboratórios visíveis e podem ser repetidas pelo botão de atualização. As consultas são sequenciais; não existe polling periódico configurado.

| Indicador | Significado |
| --- | --- |
| Verificando... | A consulta do laboratório está pendente. |
| Sincronizado | A API confirmou que a política persistida e o estado observado no firewall coincidem. |
| Divergente | A API confirmou diferença entre os estados. |
| Desconhecido | Não existe observação válida suficiente, houve erro ou o estado não pôde ser determinado. |

Quando houver divergência confirmada, a ação **Sincronizar** abre uma confirmação para aplicar no firewall a política persistida. A interface só apresenta sucesso quando a API confirma a sincronização. Um comando aplicado com resultado ainda incerto não é apresentado como operação bem-sucedida.

### Exclusões e histórico

- Excluir um laboratório não libera automaticamente sua Internet; a API pode impedir a exclusão por política de bloqueio ativa, estado do firewall não verificado ou operação em andamento.
- Para excluir um bloco em uso, altere ou remova antes as associações dos laboratórios.
- Desativar um usuário permite ativá-lo novamente. Excluir é uma operação separada, sem restauração oferecida pela interface.
- O painel **Histórico** mostra ações de conectividade. O histórico de vínculos fica em **Professores por Laboratório**.

## Perfis e permissões

| Recurso | `ADMIN` | `PROFESSOR` |
| --- | --- | --- |
| Dashboard, listagem de laboratórios e histórico | Disponível | Disponível |
| Bloqueio/liberação, consulta e reconciliação de firewall | Disponível, conforme autorização da API | Disponível, conforme autorização da API e vínculo |
| Cadastro, edição e exclusão de laboratórios | Disponível | Oculto |
| Gestão de blocos | Disponível | Oculto |
| Gestão de usuários | Disponível | Oculto |
| Gestão e histórico de vínculos | Disponível | Oculto |

O perfil é obtido de `/auth/me`. A navegação e a renderização dos painéis administrativos verificam esse perfil. A autorização definitiva de cada requisição pertence ao backend.

A listagem de laboratórios não comprova que um professor pode operá-los. O contrato atual não oferece consulta dos próprios vínculos ao professor. Quando a API retorna `LAB_ACCESS_DENIED`, a interface informa a falta de autorização e mantém a sessão.

## Arquitetura e estrutura

O código separa domínio, contratos de acesso, serviços e apresentação. O gerenciamento de laboratórios usa a interface `LabRepository`; usuários, blocos, vínculos e firewall usam serviços HTTP específicos.

```text
Navegador: componentes React
    → serviços e adaptador HTTP
    → ApiClient (Fetch + Bearer JWT)
    → API externa
    → persistência / autorização / histórico
    → SSH → firewall Linux / IPTables
```

```text
.
├── public/images/                  # Recursos estáticos, incluindo a logo
├── src/
│   ├── core/
│   │   ├── adapters/               # Repositórios HTTP e em memória
│   │   ├── auth/                   # Login, cadastro, sessão e logout
│   │   ├── domain/                 # Tipos e validação IPv4/CIDR
│   │   ├── http/                   # Cliente HTTP e mensagens de erro
│   │   ├── ports/                  # Contrato LabRepository
│   │   ├── services/               # Casos de uso e serviços por recurso
│   │   └── index.ts               # Exportações do núcleo
│   ├── presentation/
│   │   ├── components/             # Telas, painéis e componentes reutilizáveis
│   │   ├── hooks/                  # Consulta e reconciliação do firewall
│   │   ├── App.tsx                # Sessão, navegação e estado compartilhado
│   │   ├── styles.css             # Estilos globais
│   │   └── types.ts               # Identificadores internos de páginas
│   ├── main.tsx                   # Montagem do React no elemento root
│   └── vite-env.d.ts              # Tipos de ambiente do Vite
├── .env.example                   # Modelo de configuração pública
├── index.html                     # Entrada HTML
├── package.json                   # Dependências e scripts
├── package-lock.json              # Versões resolvidas
├── tsconfig.json                  # TypeScript estrito e aliases
└── vite.config.ts                 # Plugin React e aliases
```

Os aliases `@core` e `@presentation` são configurados no Vite e no TypeScript. A navegação usa estado React (`Page`), sem React Router ou URLs distintas para cada tela. Recarregar a aplicação reinicia a navegação no dashboard após restaurar a sessão.

O `App.tsx` instancia `createLabControlService(httpLabRepository)`. O adaptador `inMemoryLabRepository` permanece como implementação local auxiliar, mas não está ativo no aplicativo e não constitui um modo offline completo: autenticação e demais serviços continuam dependendo da API.

## Integração com a API

Os caminhos abaixo são relativos à base configurada em `VITE_API_URL`. Com o exemplo de ambiente, `/labs` corresponde a `http://localhost:3000/api/labs`.

| Método | Caminho | Uso no frontend |
| --- | --- | --- |
| POST | `/auth/register` | Cadastro com `username`, `email` e `password`. |
| POST | `/auth/login` | Login com `email` e `password`; recebe tokens. |
| GET | `/auth/me` | Identidade e perfil autenticado. |
| POST | `/auth/refresh` | Renovação com `refreshToken`. |
| POST | `/auth/logout` | Encerramento com refresh token, quando disponível. |
| GET | `/labs` | Lista; aceita `blockId` ou `withoutBlock=true`. |
| POST | `/labs` | Cria laboratório com `name`, `subnet`, `status` e `blockId` opcional/nulo. |
| PATCH | `/labs/:id` | Atualiza `name`, `subnet` e/ou `blockId`. |
| DELETE | `/labs/:id` | Exclui laboratório. |
| PATCH | `/labs/:id/status` | Altera conectividade com `{ "status": "bloqueado" }` ou `liberado`. |
| GET | `/labs/:id/firewall-status` | Consulta diagnóstico do firewall. |
| POST | `/labs/:id/firewall-reconcile` | Reconcilia sem corpo de requisição. |
| GET | `/history` | Lista eventos de conectividade. |
| GET / POST | `/blocks` | Lista blocos ou cria com `{ "name": "Bloco C" }`. |
| PATCH / DELETE | `/blocks/:id` | Renomeia com `name` ou exclui bloco. |
| GET | `/users` | Lista usuários. |
| PATCH | `/users/:id/promote-admin` | Promove usuário, sem corpo. |
| PATCH | `/users/:id/active` | Altera ativação com `{ "isActive": true }` ou `false`. |
| DELETE | `/users/:id` | Exclui usuário. |
| GET | `/lab-teacher-assignments` | Lista com filtros opcionais `teacherId`, `labId` e `status=active\|removed\|all`. |
| POST | `/lab-teacher-assignments` | Cria com `labId` numérico e `teacherId` UUID. |
| DELETE | `/lab-teacher-assignments/:id` | Remove pelo UUID do vínculo. |

### Modelos principais

Exemplo do formato atual de laboratório recebido pela interface:

```json
{
  "id": 1,
  "name": "LABINFO 01",
  "block": {
    "id": "03ca1f20-02dc-4ad3-b258-cdf94db0265e",
    "name": "Bloco C"
  },
  "subnet": "192.168.10.0/24",
  "status": "liberado"
}
```

`block` também pode ser `null`. Na escrita, a associação é enviada como `blockId`, e não como o objeto `block`. O identificador de laboratório é numérico; usuários, blocos e vínculos usam identificadores textuais.

O usuário contém `id`, `username`, `email`, `role`, `isActive` e `createdAt`. O histórico de conectividade contém `user`, `lab`, `action` e `time`. As listagens são arrays diretos, sem envelope de paginação. As métricas são calculadas no frontend a partir dos laboratórios.

Respostas de erro podem conter `message`, `code` e `details`. O cliente preserva esses campos em `ApiError`, traduz códigos conhecidos para mensagens de interface e aceita respostas `204 No Content` sem tentar ler JSON. Os diagnósticos de firewall incluem estado persistido, estado observado, sincronização, data e possível erro; a reconciliação acrescenta `success` e `changeApplied`.

## Autenticação e sessão

1. O login recebe `accessToken` e `refreshToken` e consulta `/auth/me` para obter o usuário.
2. Os tokens ficam em memória e no `localStorage`, nas chaves `utfpr-lab-guard.access-token` e `utfpr-lab-guard.refresh-token`.
3. O cliente envia `Authorization: Bearer <accessToken>`. As requisições usam `credentials: 'omit'`, sem autenticação por cookies.
4. Ao abrir a aplicação, a restauração tenta renovar a sessão com o refresh token e consultar `/auth/me`.
5. Após um `401`, o cliente tenta renovar o token e repetir a requisição uma vez. Requisições concorrentes compartilham a renovação em andamento.
6. Um `401` definitivo ou `ACCOUNT_INACTIVE` em operação protegida encerra a sessão local e retorna ao login. Negação de acesso a um laboratório não provoca logout.
7. O logout tenta revogar a sessão na API e limpa os tokens locais mesmo se essa requisição falhar.

## Regras e validações

- **Laboratório:** nome obrigatório, com limite de 120 caracteres no formulário; sub-rede obrigatória; situação `liberado` ou `bloqueado`; bloco opcional.
- **Sub-rede:** o frontend remove espaços externos e verifica IPv4/CIDR, quatro octetos entre 0 e 255, prefixo entre 1 e 32 e ausência de zeros à esquerda. O prefixo `/0` é recusado. A validação local não calcula nem converte o endereço para a base da rede; a API decide a validade final e os conflitos/sobreposições.
- **Bloco:** nome obrigatório e limite de 80 caracteres no formulário.
- **Vínculo:** professor ativo com perfil `PROFESSOR`, `teacherId` UUID v4 e `labId` inteiro positivo de 32 bits. Administradores não são oferecidos como professores elegíveis.
- **Associação de bloco:** na criação, seleção vazia vira `null`; na edição, bloco inalterado é omitido, enquanto desassociação envia `null`.
- **Edição administrativa:** o PATCH de laboratório não envia `status`; conectividade tem endpoint próprio.
- **Filtros:** `blockId` e `withoutBlock=true` são mutuamente exclusivos. Vínculos permitem combinar professor, laboratório e situação.
- **Exclusão de usuário:** a interface não oferece ações administrativas sobre a própria conta na listagem.

Validações da interface ajudam no preenchimento. Unicidade, elegibilidade, autorização e impedimentos de operação continuam sujeitos à API.

## Build e publicação

Configure a URL pública da API para o ambiente de destino e execute:

```bash
npx --no-install tsc --noEmit
npm run build
npm run preview
```

O resultado fica em `dist/`, com `index.html` e os recursos gerados. Publique o conteúdo desse diretório em um servidor de arquivos estáticos. O comando `preview` serve para conferir o build localmente; a hospedagem deve usar a infraestrutura de produção escolhida.

Para integrar o frontend publicado:

- Com API na mesma origem, encaminhe `/api` ao backend e utilize a base relativa correspondente.
- Com API em outra origem, configure `VITE_API_URL` antes do build e autorize no backend a origem do site, os métodos utilizados e os cabeçalhos `Authorization` e `Content-Type`.
- Em um site HTTPS, disponibilize também a API por HTTPS para evitar bloqueio de conteúdo misto.
- A configuração atual usa a base padrão `/` do Vite. Hospedar sob um subcaminho exige revisar `base` e os caminhos dos recursos estáticos.

Não há Dockerfile, Compose ou pipeline de CI/CD versionados neste repositório.

## Verificação e testes

Verificações locais disponíveis após instalar as dependências:

```bash
npx --no-install tsc --noEmit
npm run build
git diff --check
```

Não há infraestrutura de testes automatizados nem linter configurados. Compilar e verificar tipos não substitui a validação funcional da integração.

Roteiro manual recomendado, com backend e contas de teste adequados:

1. Cadastrar conta, conferir estado de aprovação, ativar e efetuar login.
2. Conferir restauração de sessão, logout e retorno ao login após expiração ou desativação.
3. Comparar menus de `ADMIN` e `PROFESSOR`, inclusive em tela pequena.
4. Cadastrar/editar laboratório com e sem bloco e verificar os filtros.
5. Criar/remover vínculo, filtrar ativos/removidos e conferir responsáveis/datas.
6. Verificar que um professor sem autorização recebe erro sem perder a sessão.
7. Em ambiente de firewall autorizado para testes, verificar bloqueio/liberação, observação de estado e reconciliação.
8. Conferir impedimentos de exclusão e a distinção entre desativar e excluir usuário.
9. Simular falhas de API e de atualização de listagens, conferindo as mensagens.

O roteiro detalhado e os resultados de uma validação anterior estão em [FRONTEND_VALIDATION_RESULTS.md](./FRONTEND_VALIDATION_RESULTS.md). Esse relatório registra build e análise estática; nele, a validação funcional integrada permanece pendente.

## Solução de problemas

| Sintoma | Verificação e ação |
| --- | --- |
| Vite não inicia por versão do Node | Execute `node --version` e use uma versão compatível com o requisito acima. |
| Falha de comunicação com o servidor | Confira `VITE_API_URL`, disponibilidade da API e endereço acessível pelo navegador. Reinicie o Vite após mudar o ambiente. |
| `/api` retorna HTML ou erro no servidor do frontend | A base relativa exige encaminhamento para o backend. Configure proxy reverso ou use URL absoluta. |
| Erro de CORS | Autorize a origem real do frontend e os métodos/cabeçalhos necessários no backend. |
| Funciona no servidor, mas falha em outro computador | Troque `localhost` na URL da API por um endereço acessível a esse computador. |
| Mudança de ambiente não aparece em produção | Gere e publique um novo build: a variável é incorporada aos arquivos estáticos. |
| Conta aguarda aprovação | Solicite ativação a um administrador. |
| Professor visualiza laboratório, mas não consegue operá-lo | A visualização não garante autorização; confira o vínculo e a resposta `LAB_ACCESS_DENIED`. |
| Firewall aparece como desconhecido | Atualize a verificação e confira os erros retornados pela API; falhas de SSH/firewall precisam ser diagnosticadas no backend. |
| Laboratório não pode ser excluído | Confira política de bloqueio, estado verificado do firewall e operações em andamento. |
| Bloco não pode ser excluído | Desassocie ou mova os laboratórios vinculados antes de tentar novamente. |
| `npm test` ou `npm run lint` não existe | O projeto ainda não configura esses scripts; use as verificações disponíveis. |

## Limitações conhecidas

- O backend é obrigatório para o fluxo completo; não há alternância configurável para um modo de demonstração offline.
- Não há paginação nem busca textual no servidor nas listagens implementadas.
- Professores não consultam os próprios vínculos por endpoint dedicado; a API decide cada operação.
- Não existe recuperação de registros excluídos nem restauração de vínculos removidos na interface.
- As referências de nomes no histórico de vínculos refletem os nomes fornecidos pela API, sem snapshots próprios no frontend.
- O frontend recusa CIDR `/0`, enquanto o relatório de integração registra que o contrato do backend aceita prefixos de 0 a 32.
- O dashboard resume o status persistido dos laboratórios. Seus textos de firewall **“On-line”**, **“Sistema operacional”** e **“Última sincronização: agora”** são estáticos. A tela de login também contém contagens e um selo de firewall estáticos; eles não comprovam disponibilidade. Use o diagnóstico por laboratório na tela **Laboratórios** para consultar o estado observado.
- O histórico exibido é o de conectividade; não existe painel geral de auditoria administrativa.
- O contrato local antigo em `API_CONTRACT.md` não representa toda a integração atual.

## Documentação complementar

| Documento | Conteúdo e situação |
| --- | --- |
| [FRONTEND_IMPLEMENTATION_REPORT.md](./FRONTEND_IMPLEMENTATION_REPORT.md) | Relatório da implementação, arquivos envolvidos e decisões de integração. |
| [FRONTEND_VALIDATION_RESULTS.md](./FRONTEND_VALIDATION_RESULTS.md) | Validações anteriores, escopo verificado e roteiro funcional pendente. |
| [FRONTEND_BACKEND_GAPS.md](./FRONTEND_BACKEND_GAPS.md) | Limitações de contrato, incompatibilidades e melhorias futuras. |
| [API_CONTRACT.md](./API_CONTRACT.md) | Documento legado: descreve adaptador em memória e bloco como string. Não deve ser usado como contrato atual. |

Os relatórios apontam `FRONTEND_INTEGRATION.md`, no repositório separado `firewall-api-backend`, como fonte da integração com o backend. Esse arquivo não está incluído aqui. Para evoluir contratos, confronte a documentação vigente do backend com os tipos e chamadas em `src/core`.

## Manutenção e contribuição

1. Instale com `npm ci` e configure seu ambiente local a partir de `.env.example`.
2. Mantenha regras/tipos em `core`, contratos de repositório em `ports`, integrações em `adapters`/`services` e interface em `presentation`.
3. Ao alterar endpoints, atualize os tipos, serviços, tratamento de erros e documentação correspondente.
4. Preserve as verificações de perfil na interface e a autorização no backend.
5. Execute TypeScript e build e valide os fluxos afetados antes de propor a alteração.
6. Revise `package-lock.json` em atualizações de dependências e mantenha-o versionado junto de `package.json`.

## Licença

O projeto está marcado como privado no `package.json` e não possui arquivo de licença no repositório. As condições de uso e distribuição devem ser definidas pelos responsáveis pelo projeto.
