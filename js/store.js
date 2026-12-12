/* 資料儲存：全部存在瀏覽器 localStorage，可匯出 / 匯入 JSON 備份
   結構：{ profile, logs:{ 'YYYY-MM-DD': {dayType, items:[{id,meal,name,kcal,p,c,f,source}]} }, weights:{ 'YYYY-MM-DD': {weight, bf} } } */
const Store = {
  KEY: 'macroleft_v1',
  SESSION_KEY: 'macroleft_guest_v1',
  guestMode: false,
  memberMode: false,
  memberSession: null,
  saveTimer: null,
  syncPromise: null,
  data: { profile: null, logs: {}, weights: {} },

  load() {
    try {
      const d = JSON.parse(localStorage.getItem(this.KEY));
      if (d && typeof d === 'object') this.data = d;
    } catch {
      /* 壞掉就用預設 */
    }
    this.data.profile ??= null;
    this.data.logs ??= {};
    this.data.weights ??= {};
    return this.data;
  },
  loadGuest() {
    this.guestMode = true;
    this.memberMode = false;
    try {
      const d = JSON.parse(sessionStorage.getItem(this.SESSION_KEY) || 'null');
      this.data = d && typeof d === 'object' ? d : { profile: null, logs: {}, weights: {} };
    } catch {
      this.data = { profile: null, logs: {}, weights: {} };
    }
    this.data.profile ??= null;
    this.data.logs ??= {};
    this.data.weights ??= {};
    return this.data;
  },
  async openMember(session) {
    this.guestMode = false;
    this.memberMode = true;
    this.memberSession = session;
    sessionStorage.removeItem('macroleft_guest_active');
    const cacheKey = `macroleft_member_cache_${session.user.id}`;
    const pendingKey = `${cacheKey}_pending`;
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(cacheKey) || 'null'); } catch { cached = null; }
    this.data = cached || { profile: null, logs: {}, weights: {} };
    this.data.profile ??= null;
    this.data.logs ??= {};
    this.data.weights ??= {};
    let remote;
    try {
      remote = await Cloud.loadData(session);
    } catch (err) {
      if (!cached) throw err;
      const status = document.querySelector('#syncStatus');
      if (status) status.textContent = '離線：顯示本機資料';
      return this.data;
    }
    if (localStorage.getItem(pendingKey) === '1') {
      await Cloud.saveData(session, this.data);
      localStorage.removeItem(pendingKey);
    } else if (remote) {
      this.data = remote;
      this.data.profile ??= null;
      this.data.logs ??= {};
      this.data.weights ??= {};
    } else if (cached) {
      await Cloud.saveData(session, this.data);
    }
    localStorage.setItem(cacheKey, JSON.stringify(this.data));
    if (!remote && !cached) await Cloud.saveData(session, this.data);
    return this.data;
  },
  async syncMemberData() {
    if (!this.memberMode || !this.memberSession) return;
    const userId = this.memberSession.user.id;
    const cacheKey = `macroleft_member_cache_${userId}`;
    const pendingKey = `${cacheKey}_pending`;
    if (this.syncPromise) {
      await this.syncPromise;
      if (localStorage.getItem(pendingKey) === '1') return this.syncMemberData();
      return;
    }
    const snapshot = JSON.stringify(this.data);
    this.syncPromise = (async () => {
      const session = await Cloud.activeSession();
      if (!session) throw new Error('登入工作階段已過期，請重新登入。');
      this.memberSession = session;
      Cloud.saveSession(session);
      await Cloud.saveData(session, JSON.parse(snapshot));
      if (JSON.stringify(this.data) === snapshot) localStorage.removeItem(pendingKey);
      const status = document.querySelector('#syncStatus');
      if (status) status.textContent = localStorage.getItem(pendingKey) === '1' ? '同步中…' : '已同步';
    })();
    try { await this.syncPromise; }
    finally { this.syncPromise = null; }
    if (localStorage.getItem(pendingKey) === '1') return this.syncMemberData();
  },
  save() {
    if (this.guestMode) {
      sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(this.data));
      return;
    }
    if (this.memberMode && this.memberSession) {
      const cacheKey = `macroleft_member_cache_${this.memberSession.user.id}`;
      localStorage.setItem(cacheKey, JSON.stringify(this.data));
      localStorage.setItem(`${cacheKey}_pending`, '1');
      const status = document.querySelector('#syncStatus');
      if (status) status.textContent = '同步中…';
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => {
        this.syncMemberData().catch(() => {
          const el = document.querySelector('#syncStatus');
          if (el) el.textContent = '尚未同步，保存在本機';
        });
      }, 600);
      return;
    }
    localStorage.setItem(this.KEY, JSON.stringify(this.data));
  },

  getLog(date) {
    return this.data.logs[date] || null;
  },
  ensureLog(date) {
    return (this.data.logs[date] ??= { dayType: 'train', items: [] });
  },
  addItems(date, meal, items) {
    const log = this.ensureLog(date);
    items.forEach((it) =>
      log.items.push({
        id: uid(),
        meal,
        name: String(it.name || '未命名').slice(0, 60),
        kcal: Math.max(0, Math.round(num(it.kcal))),
        p: round1(Math.max(0, num(it.p))),
        c: round1(Math.max(0, num(it.c))),
        f: round1(Math.max(0, num(it.f))),
        source: it.source || 'manual',
      })
    );
    this.save();
  },
  updateItem(date, id, patch) {
    const it = this.getLog(date)?.items.find((x) => x.id === id);
    if (!it) return;
    Object.assign(it, patch);
    this.save();
  },
  deleteItem(date, id) {
    const log = this.getLog(date);
    if (!log) return;
    log.items = log.items.filter((x) => x.id !== id);
    if (!log.items.length && log.dayType === 'train') delete this.data.logs[date];
    this.save();
  },
  setDayType(date, type) {
    const log = this.ensureLog(date);
    log.dayType = type;
    if (type === 'train' && !log.items.length) delete this.data.logs[date]; // 空的訓練日不需要留著
    this.save();
  },
  deleteDay(date) {
    delete this.data.logs[date];
    this.save();
  },

  setWeight(date, weight, bf) {
    this.data.weights[date] = { weight: round1(weight), bf: bf ? round1(bf) : null };
    this.save();
  },
  deleteWeight(date) {
    delete this.data.weights[date];
    this.save();
  },

  // 備份（不含 AI 金鑰）
  exportJson() {
    return JSON.stringify({ app: 'MacroLeft', version: 1, exportedAt: new Date().toISOString(), ...this.data }, null, 2);
  },
  importJson(text) {
    const d = JSON.parse(text);
    if (!d || typeof d !== 'object' || typeof d.logs !== 'object' || typeof d.weights !== 'object') {
      throw new Error('檔案格式不正確');
    }
    this.data = { profile: d.profile ?? null, logs: d.logs, weights: d.weights };
    this.save();
  },
  clearAll() {
    this.data = { profile: null, logs: {}, weights: {} };
    this.save();
  },
};
