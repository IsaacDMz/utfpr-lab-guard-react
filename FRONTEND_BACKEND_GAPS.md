# Limitações e diferenças entre frontend e backend

## Limitações dos contratos existentes

- **Não existe endpoint para professores consultarem os próprios vínculos.** GET `/api/lab-teacher-assignments` é exclusivo de ADMIN. O frontend mantém visualização e controles operacionais para professores, mas não pode antecipar quais laboratórios estão autorizados. O backend decide por operação e LAB_ACCESS_DENIED é apresentado sem logout. Não foram criados `/api/me/labs`, flags `canOperate` nem acesso administrativo por professores.
- O status `active` do vínculo indica ausência de remoção do vínculo; não garante que professor/laboratório permaneçam ativos ou não excluídos. A criação usa somente as listagens atuais de usuários elegíveis e laboratórios. O histórico continua exibindo referências preservadas pela API.
- Nomes de professores/laboratórios/administradores nos vínculos são os atuais, inclusive em referências excluídas. Não há snapshots desses nomes no contrato de vínculos.
- Não há restauração de registros excluídos nem reativação de uma linha de vínculo removida. Revinculação usa POST e novo UUID. Desativação/ativação de usuário é uma operação separada de exclusão.
- Não existe GET `/api/labs/:id`; edição e detalhes administrativos usam os dados da listagem.
- Listagens retornam arrays completos, sem paginação, busca textual ou filtros além dos documentados. A tela usa consulta `status=all` para disponibilizar filtros por referências históricas, o que pode aumentar o volume de dados em bases maiores.
- Campos de autoria de laboratório/bloco/usuário não são expostos nos respectivos serializers. Não foram adicionados aos formulários ou às respostas TypeScript. Existe auditoria ADMIN documentada, mas sua interface não integra o escopo desta entrega.
- Não há filtro dedicado a somente laboratórios com bloco: withoutBlock=false não tem esse significado.

## Funcionalidades que dependeriam de novos contratos

- Antecipar permissões ou listar somente laboratórios operáveis pelo professor exige endpoint próprio documentado e autorizado para esse perfil, ou campos explícitos de autorização em contrato futuro.
- Paginação e busca no servidor exigem evolução documentada dos endpoints.
- Snapshots de nomes nos vínculos, recuperação de excluídos ou restauração de vínculos exigem novos contratos/regras; nenhuma dessas funcionalidades foi simulada.

## Incompatibilidades encontradas

- `FRONTEND_INTEGRATION.md` não estava na raiz do frontend; foi lido integralmente no repositório irmão `/home/diow/firewall-api-backend/FRONTEND_INTEGRATION.md`.
- `API_CONTRACT.md` local é anterior: descreve bloco como string e outros contratos antigos. A implementação segue o documento real do backend. Esse arquivo legado não foi reescrito nesta tarefa; recomenda-se alinhar a documentação compartilhada em uma atualização própria.
- Tipos anteriores exigiam bloco e aceitavam papéis arbitrários/USER. Foram alinhados a bloco nullable e ADMIN/PROFESSOR.
- Sidebar preexistente era oculta em telas menores sem alternativa de navegação. Foi acrescentado seletor móvel para as mesmas páginas, respeitando o perfil.
- Vite instalado exige runtime mais novo que o Node padrão 20.12.2; build passou com Node 24.15.0 já instalado.
- TypeScript instalado rejeitou baseUrl obsoleto. Aliases foram preservados com caminhos relativos sem essa opção.
- Validação CIDR preexistente do frontend recusa /0, enquanto o contrato de backend documenta prefixos 0–32. Ela foi preservada conforme a instrução de manter validações existentes; harmonizar essa diferença requer decisão sobre a política de cadastro, sem alterar regras de firewall nesta tarefa.

## Melhorias futuras sugeridas e pendências

- Disponibilizar consulta documentada de vínculos próprios, mantendo autorização definitiva no servidor.
- Executar o roteiro funcional integrado de `FRONTEND_VALIDATION_RESULTS.md` em ambiente controlado com ADMIN/PROFESSOR e firewall autorizado.
- Alinhar a documentação local legada ao contrato compartilhado, para evitar futuras integrações com formatos antigos.
- Se o histórico crescer, avaliar paginação no backend antes de acrescentar controles correspondentes no frontend.
- Padronizar a versão de Node usada pela equipe/CI com a exigência do Vite instalado.

Não houve alterações no backend, no LaTeX, nas regras do roteador ou instalação de dependências. A ausência de validação integrada é uma pendência de verificação, não uma declaração de falha ou de sucesso da integração em execução.
