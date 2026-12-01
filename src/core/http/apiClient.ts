export interface ApiErrorBody { message?: string; code?: string; details?: unknown; }

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code?: string, message = 'Não foi possível concluir a solicitação.', public readonly details?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown; skipRefresh?: boolean };
const apiBaseUrl = import.meta.env.VITE_API_URL ?? '/api';
const accessTokenKey = 'utfpr-lab-guard.access-token';
const refreshTokenKey = 'utfpr-lab-guard.refresh-token';

function tokenFromStorage(key: string): string | null {
  return typeof window === 'undefined' ? null : window.localStorage.getItem(key);
}

export class ApiClient {
  private refreshPending: Promise<boolean> | null = null;
  private accessToken = tokenFromStorage(accessTokenKey);
  private refreshToken = tokenFromStorage(refreshTokenKey);

  setTokens(tokens: { accessToken?: string; refreshToken?: string }) {
    if (tokens.accessToken) { this.accessToken = tokens.accessToken; window.localStorage.setItem(accessTokenKey, tokens.accessToken); }
    if (tokens.refreshToken) { this.refreshToken = tokens.refreshToken; window.localStorage.setItem(refreshTokenKey, tokens.refreshToken); }
  }

  clearTokens() {
    this.accessToken = null; this.refreshToken = null;
    window.localStorage.removeItem(accessTokenKey); window.localStorage.removeItem(refreshTokenKey);
  }

  getRefreshToken() { return this.refreshToken; }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { body, skipRefresh, headers, ...init } = options;
    const response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      // The API authenticates with JWTs in the Authorization header, not cookies.
      // Omitting credentials prevents unnecessary credentialed CORS requests.
      credentials: 'omit',
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(this.accessToken ? { Authorization: `Bearer ${this.accessToken}` } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 401 && !skipRefresh && await this.refreshAccessToken()) return this.request<T>(path, { ...options, skipRefresh: true });
    const payload = await this.parseResponse(response);
    if (!response.ok) {
      const error = payload as ApiErrorBody;
      if ((response.status === 401 || (response.status === 403 && error?.code === 'ACCOUNT_INACTIVE')) && (!path.startsWith('/auth/') || path === '/auth/me')) {
        this.clearTokens();
        window.dispatchEvent(new CustomEvent('labguard:session-ended', { detail: error?.code }));
      }
      throw new ApiError(response.status, error?.code, error?.message, error?.details);
    }
    return payload as T;
  }

  refreshAccessToken(): Promise<boolean> {
    if (!this.refreshToken) return Promise.resolve(false);
    if (!this.refreshPending) this.refreshPending = this.performRefresh().finally(() => { this.refreshPending = null; });
    return this.refreshPending;
  }

  private async performRefresh(): Promise<boolean> {
    try {
      const payload = await this.request<TokenPayload>('/auth/refresh', { method: 'POST', body: this.refreshToken ? { refreshToken: this.refreshToken } : undefined, skipRefresh: true });
      const tokens = readTokens(payload);
      this.setTokens(tokens);
      return true;
    } catch { this.clearTokens(); return false; }
  }

  private async parseResponse(response: Response): Promise<unknown> {
    if (response.status === 204) return undefined;
    const text = await response.text();
    if (!text) return undefined;
    try { return JSON.parse(text); } catch { return { message: text }; }
  }
}

export interface TokenPayload { accessToken?: string; refreshToken?: string; }
export function readTokens(payload: TokenPayload): TokenPayload { return { accessToken: payload.accessToken, refreshToken: payload.refreshToken }; }
export const apiClient = new ApiClient();
