/* 共用小工具 */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// 避免把使用者輸入直接塞進 innerHTML
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const pad = (n) => String(n).padStart(2, '0');
// 用本地時間產生 YYYY-MM-DD（不要用 toISOString，台灣凌晨會差一天）
const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => fmtDate(new Date());
const parseDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (s, n) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return fmtDate(d);
};
const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const weekdayOf = (s) => WEEKDAYS[parseDate(s).getDay()];

const round1 = (n) => Math.round(n * 10) / 10;
const num = (v, fallback = 0) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
