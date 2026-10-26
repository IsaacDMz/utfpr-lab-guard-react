import { apiClient, readTokens, type TokenPayload } from '../http/apiClient';

export interface AuthUser { id?: string; username: string; name?: string; email?: string; role?: string; }
interface AuthPayload extends TokenPayload { user?: AuthUser; }

export class AuthService {
  async register(credentials: { username: string; email: string; password: string }) { await apiClient.request<void>('/auth/register', { method: 'POST', body: credentials }); }
  async login(credentials: { email: string; password: string }): Promise<AuthUser> {
    const payload = await apiClient.request<AuthPayload>('/auth/login', { method: 'POST', body: credentials });
    apiClient.setTokens(readTokens(payload));
    return payload.user ?? this.me();
  }
  me() { return apiClient.request<AuthUser>('/auth/me'); }
  async restoreSession(): Promise<AuthUser | null> {
    if (!await apiClient.refreshAccessToken()) return null;
    try { return await this.me(); } catch { return null; }
  }
  async logout() {
    try { await apiClient.request<void>('/auth/logout', { method: 'POST', body: apiClient.getRefreshToken() ? { refreshToken: apiClient.getRefreshToken() } : undefined, skipRefresh: true }); }
    finally { apiClient.clearTokens(); }
  }
}
export const authService = new AuthService();
