const Cloud = {
  SESSION_KEY: 'macroleft_cloud_session_v1',
  DATA_TABLE: 'macroleft_member_data',

  configured() {
    return !!(CLOUD_CONFIG.url && CLOUD_CONFIG.anonKey);
  },
  readSession() {
    try { return JSON.parse(localStorage.getItem(this.SESSION_KEY) || 'null'); }
    catch { return null; }
  },
  saveSession(session) {
    if (session && !session.expires_at && session.expires_in) {
      session.expires_at = Math.floor(Date.now() / 1000) + session.expires_in;
    }
    if (session) localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(this.SESSION_KEY);
  },
  async request(path, { method = 'GET', body, token, prefer } = {}) {
    if (!this.configured()) throw new Error('請先在 js/cloud-config.js 填入 Supabase URL 與 anon key。');
    const headers = { apikey: CLOUD_CONFIG.anonKey, 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (prefer) headers.Prefer = prefer;
    const response = await fetch(`${CLOUD_CONFIG.url.replace(/\/$/, '')}${path}`, {
      method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    let result = null;
    try { result = text ? JSON.parse(text) : null; } catch { result = text; }
    if (!response.ok) throw new Error(result?.msg || result?.message || result?.error_description || result?.error || result?.hint || result?.details || `雲端服務錯誤 (${response.status})`);
    return result;
  },
  async memberAuth(mode, username, password) {
    const result = await this.request('/functions/v1/member-auth', {
      method: 'POST', body: { mode, username, password },
    });
    if (result?.session) this.saveSession(result.session);
    return result;
  },
  async deleteAccount(password) {
    const session = await this.activeSession();
    if (!session) throw new Error('登入工作階段已過期，請重新登入。');
    await this.request('/functions/v1/delete-account', {
      method: 'POST', token: session.access_token, body: { password },
    });
    this.saveSession(null);
  },
  async activeSession() {
    const session = this.readSession();
    if (!session?.access_token || !session?.refresh_token) return null;
    if (!session.expires_at || session.expires_at * 1000 > Date.now() + 60000) return session;
    try {
      const refreshed = await this.request('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', body: { refresh_token: session.refresh_token },
      });
      this.saveSession(refreshed);
      return refreshed;
    } catch {
      this.saveSession(null);
      return null;
    }
  },
  async signOut() {
    const session = this.readSession();
    if (session?.access_token && this.configured()) {
      try { await this.request('/auth/v1/logout', { method: 'POST', token: session.access_token }); }
      catch { /* Clear the local session even if the server cannot be reached. */ }
      finally { this.saveSession(null); }
    } else this.saveSession(null);
  },
  async loadData(session) {
    const rows = await this.request(`/rest/v1/${this.DATA_TABLE}?select=data&user_id=eq.${encodeURIComponent(session.user.id)}&limit=1`, { token: session.access_token });
    return rows?.[0]?.data ?? null;
  },
  async saveData(session, data) {
    await this.request(`/rest/v1/${this.DATA_TABLE}?on_conflict=user_id`, {
      method: 'POST', token: session.access_token,
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: { user_id: session.user.id, data },
    });
  },
};
