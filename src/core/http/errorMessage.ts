import { ApiError } from './apiClient';

const messages: Record<string, string> = {
  LAB_ACCESS_DENIED: 'Você não possui autorização para operar este laboratório.',
  ACCOUNT_INACTIVE: 'Sua conta está desativada. Entre em contato com um administrador.',
  FORBIDDEN: 'Seu perfil não possui permissão para realizar esta operação.',
  ASSIGNMENT_ALREADY_EXISTS: 'Este professor já possui um vínculo ativo com o laboratório.',
  TEACHER_NOT_ELIGIBLE: 'Selecione um professor ativo. Administradores não podem ser vinculados.',
  USER_NOT_FOUND: 'O usuário não está mais disponível. Atualize a listagem.',
  LAB_NOT_FOUND: 'O laboratório não está mais disponível. Atualize a listagem.',
  ASSIGNMENT_NOT_FOUND: 'O vínculo não foi encontrado. Atualize a listagem.',
  ASSIGNMENT_ALREADY_REMOVED: 'Este vínculo já foi removido. Atualize a listagem.',
  LAB_BLOCKING_POLICY_ACTIVE: 'Libere a Internet deste laboratório antes de excluí-lo. A exclusão não realiza a liberação.',
  LAB_FIREWALL_STATE_UNVERIFIED: 'Não foi possível verificar o firewall com segurança. O laboratório não foi excluído.',
  LAB_OPERATION_IN_PROGRESS: 'Existe uma operação em andamento neste laboratório. Tente novamente após a conclusão.',
  BLOCK_IN_USE: 'Remova ou altere as associações dos laboratórios ativos antes de excluir este bloco.',
  BLOCK_NOT_FOUND: 'O bloco não está mais disponível. Escolha outro bloco ou Sem bloco.',
  LAB_NAME_ALREADY_EXISTS: 'Este nome de laboratório já está em uso ou reservado.',
  LAB_SUBNET_ALREADY_EXISTS: 'Esta sub-rede já está em uso ou reservada.',
  LAB_SUBNET_OVERLAP: 'Esta sub-rede se sobrepõe à sub-rede de outro laboratório.',
  BLOCK_NAME_ALREADY_EXISTS: 'Este nome de bloco já está em uso ou reservado.',
  SELF_DELETION_NOT_ALLOWED: 'Você não pode excluir a própria conta.',
  SELF_DEACTIVATION_NOT_ALLOWED: 'Você não pode desativar a própria conta.',
  FIREWALL_CONNECTION_FAILED: 'Não foi possível conectar ao firewall.',
  FIREWALL_TIMEOUT: 'O firewall não respondeu dentro do tempo esperado.',
  FIREWALL_COMMAND_FAILED: 'Não foi possível confirmar a execução no firewall.',
  FIREWALL_STATE_UNKNOWN: 'O estado do firewall é desconhecido.',
  FIREWALL_RECONCILIATION_FAILED: 'A divergência persiste. Não foi possível confirmar a sincronização.',
};

export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Não foi possível se comunicar com o servidor. Tente novamente.';
  if (error.status === 401) return 'Sua sessão expirou. Entre novamente para continuar.';
  if (error.code && messages[error.code]) return messages[error.code];
  if (error.status === 400) return 'Verifique os dados informados e tente novamente.';
  if (error.status === 403) return 'Você não possui permissão para realizar esta operação.';
  if (error.status === 404) return 'O recurso não está mais disponível.';
  if (error.status === 409) return 'A operação conflita com o estado atual dos dados. Atualize a listagem.';
  if (error.status === 502) return 'Não foi possível confirmar a comunicação com o firewall.';
  return error.message;
}
