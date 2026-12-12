/* AI 模組：自然語言 → 營養素估算（Claude / OpenAI / Gemini 三選一，或使用本機資料庫）
   注意：API 金鑰只存在使用者自己的瀏覽器 localStorage，不會放進程式碼，也不會隨匯出資料備份。 */
const AI = {
  KEY: 'macroleft_ai_v1',
  DEFAULT_MODELS: {
    claude: 'claude-sonnet-5-5',
    openai: 'gpt-4o-mini',
    gemini: 'gemini-2.5-flash',
  },

  ESTIMATE_PROMPT: `你是營養估算助手。使用者會用繁體中文描述吃了什麼（多為台灣常見外食）。
請拆解成個別食物，估算每一項的熱量（kcal）與蛋白質、碳水化合物、脂肪（公克）。
只輸出 JSON，不要任何其他文字，格式如下：
{"items":[{"name":"食物名稱（含份量）","kcal":數字,"protein":數字,"carbs":數字,"fat":數字}]}
規則：
1. 數字是該項食物「整份總量」，不是每 100g。
2. 沒有說明份量時，使用台灣一般常見份量，並把份量寫進 name。
3. 不確定時取保守的中間值，不要誇大或刻意壓低。
4. 所有數字必須是非負數。`,

  COMMENT_PROMPT: `你是一位鼓勵型的健身營養教練。根據使用者今天的目標與飲食紀錄，用繁體中文給出最多 3 句話的點評與具體可執行的下一步建議。
不要做醫療診斷，不要建議極端飲食或過低熱量，語氣簡潔友善。`,

  load() {
    try {
      return { provider: 'local', key: '', model: '', ...JSON.parse(localStorage.getItem(this.KEY) || '{}') };
    } catch {
      return { provider: 'local', key: '', model: '' };
    }
  },
  save(cfg) {
    localStorage.setItem(this.KEY, JSON.stringify(cfg));
  },
  enabled() {
    const c = this.load();
    return c.provider !== 'local' && !!c.key;
  },

  // 通用呼叫：回傳模型輸出的文字
  async call(system, user, { json = false } = {}) {
    const c = this.load();
    const model = c.model || this.DEFAULT_MODELS[c.provider];
    let res;

    if (c.provider === 'claude') {
      res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': c.key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({ model, max_tokens: 1024, system, messages: [{ role: 'user', content: user }] }),
      });
    } else if (c.provider === 'openai') {
      const body = {
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      };
      if (json) body.response_format = { type: 'json_object' };
      res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${c.key}` },
        body: JSON.stringify(body),
      });
    } else if (c.provider === 'gemini') {
      const body = {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.2, ...(json ? { responseMimeType: 'application/json' } : {}) },
      };
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(c.key)}`,
        { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
      );
    } else {
      throw new Error('尚未設定 AI 服務');
    }

    let data = null;
    try {
      data = await res.json();
    } catch {
      /* 非 JSON 回應 */
    }
    if (!res.ok) {
      const msg = data?.error?.message || data?.error || res.statusText;
      throw new Error(`API 錯誤 ${res.status}：${typeof msg === 'string' ? msg : JSON.stringify(msg)}`);
    }
    if (c.provider === 'claude') return data.content?.map((b) => b.text || '').join('') || '';
    if (c.provider === 'openai') return data.choices?.[0]?.message?.content || '';
    return data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  },

  // 把模型輸出的 JSON 轉成紀錄項目，並做基本檢查
  parseEstimate(raw) {
    let s = String(raw).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const a = s.indexOf('{');
    const b = s.lastIndexOf('}');
    if (a === -1 || b === -1) throw new Error('AI 回傳的格式無法解析');
    const data = JSON.parse(s.slice(a, b + 1));
    const list = Array.isArray(data.items) ? data.items : [];
    if (!list.length) throw new Error('AI 沒有辨識出任何食物');
    return list.map((x) => {
      const kcal = Math.min(3000, Math.max(0, Math.round(num(x.kcal))));
      const p = round1(Math.max(0, num(x.protein ?? x.p)));
      const c = round1(Math.max(0, num(x.carbs ?? x.c)));
      const f = round1(Math.max(0, num(x.fat ?? x.f)));
      const calc = 4 * p + 4 * c + 9 * f;
      const warn = kcal > 0 && Math.abs(kcal - calc) / kcal > 0.3 ? '熱量與三大營養素換算不一致，請確認數字' : '';
      return { name: String(x.name || '未命名'), kcal, p, c, f, source: 'ai', warn };
    });
  },

  // 主要入口：有設定 AI 就用 AI，否則用本機資料庫
  async estimate(text) {
    if (!this.enabled()) return { items: LocalParser.estimate(text), source: 'local' };
    const raw = await this.call(this.ESTIMATE_PROMPT, text, { json: true });
    return { items: this.parseEstimate(raw), source: 'ai' };
  },

  async comment(summary) {
    return (await this.call(this.COMMENT_PROMPT, summary)).trim();
  },
};
