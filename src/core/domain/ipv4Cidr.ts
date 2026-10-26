export interface SubnetValidationResult {
  normalized: string;
  error?: string;
  suggestedNetwork?: string;
}

function toIpv4String(value: number): string {
  return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join('.');
}

/** Validates an IPv4 network CIDR and identifies host addresses within a network. */
export function validateIpv4NetworkCidr(value: string): SubnetValidationResult {
  const normalized = value.trim();
  if (!normalized) return { normalized, error: 'Informe a sub-rede IPv4 com o prefixo CIDR.' };

  const slashCount = (normalized.match(/\//g) ?? []).length;
  if (slashCount === 0) return { normalized, error: 'Informe o prefixo CIDR após a barra, por exemplo /24.' };
  if (slashCount !== 1) return { normalized, error: 'Informe somente uma barra antes do prefixo CIDR.' };
  const prefixCandidate = normalized.split('/')[1];
  if (!/^\d+$/.test(prefixCandidate)) {
    return { normalized, error: 'O prefixo CIDR deve ser um inteiro decimal entre 0 e 32.' };
  }

  const match = /^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/.exec(normalized);
  if (!match) return { normalized, error: 'Informe uma sub-rede IPv4 válida no formato 192.168.50.0/24.' };

  const octetText = match.slice(1, 5);
  if (octetText.some((octet) => octet.length > 1 && octet.startsWith('0'))) {
    return { normalized, error: 'Os blocos do endereço IPv4 não podem ter zeros à esquerda.' };
  }
  const octets = octetText.map(Number);
  if (octets.some((octet) => octet < 0 || octet > 255)) {
    return { normalized, error: 'Cada bloco do endereço IPv4 deve estar entre 0 e 255.' };
  }

  const prefixText = match[5];
  if (prefixText.length > 1 && prefixText.startsWith('0')) {
    return { normalized, error: 'O prefixo CIDR deve ser um inteiro de 0 a 32, sem zeros à esquerda.' };
  }
  const prefix = Number(prefixText);
  if (prefix < 0 || prefix > 32) return { normalized, error: 'O prefixo CIDR deve estar entre 0 e 32.' };
  if (prefix === 0) return { normalized, error: 'O prefixo /0 não é permitido para laboratórios.' };

  const address = octets.reduce((result, octet) => result * 256 + octet, 0);
  const mask = (0xffffffff << (32 - prefix)) >>> 0;
  const network = (address & mask) >>> 0;
  if (address !== network) {
    const suggestedNetwork = `${toIpv4String(network)}/${prefix}`;
    return { normalized, suggestedNetwork, error: `O endereço informado pertence à rede ${suggestedNetwork}. Informe o endereço da rede.` };
  }
  return { normalized };
}
