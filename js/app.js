/* MacroLeft 主程式：畫面渲染與事件處理 */
const MEALS = ['早餐', '午餐', '晚餐', '點心'];
const App = { date: todayStr(), range: 7, preview: [], previewNote: '', charts: {}, editing: null, page: 'today' };
let editModal = null;
let toastTimer = null;

/* ------------------------------ 小工具 ------------------------------ */
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function srcBadge(s) {
  if (s === 'ai') return '<span class="badge text-bg-primary badge-src">AI 估算</span>';
  if (s === 'estimated') return '<span class="badge text-bg-warning badge-src">宏量估值</span>';
  if (s === 'local') return '<span class="badge text-bg-secondary badge-src">資料庫</span>';
  return '<span class="badge text-bg-light border badge-src">手動</span>';
}

function mealByTime() {
  const h = new Date().getHours();
  if (h < 10) return '早餐';
  if (h < 15) return '午餐';
  if (h < 18) return '點心';
  return '晚餐';
}

/* ------------------------------ 頁面切換 ------------------------------ */
function showPage(name) {
  if (Store.guestMode && !['today', 'settings'].includes(name)) {
    toast('訪客模式只能查看今天的飲食與建議。');
    return;
  }
  App.page = name;
  $$('.page').forEach((p) => p.classList.toggle('d-none', p.id !== `page-${name}`));
  $$('#mainNav [data-page]').forEach((b) => b.classList.toggle('active', b.dataset.page === name));
  if (name === 'today') renderToday();
  if (name === 'trends') renderTrends();
  if (name === 'history') renderHistory();
  if (name === 'settings') renderSettings();
  window.scrollTo(0, 0);
}

/* ------------------------------ 今日頁 ------------------------------ */
function renderToday() {
  if (Store.guestMode) App.date = todayStr();
  const prof = Store.data.profile;
  const log = Store.getLog(App.date);
  const dayType = log?.dayType || 'train';

  $('#dateInput').value = App.date;
  $('#dateLabel').textContent = `週${weekdayOf(App.date)}${App.date === todayStr() ? '・今天' : ''}`;
  $('#dt-train').checked = dayType === 'train';
  $('#dt-rest').checked = dayType === 'rest';
  $('#noProfile').classList.toggle('d-none', !!prof);
  $('#mealNameHint').textContent = $('#mealSelect').value;
  renderHint();
  renderEntries(log);
  renderChips();

  if (!prof) {
    $('#progressCards').innerHTML = '';
    $('#overallMsg').innerHTML = '';
    $('#suggestList').textContent = '請先完成設定。';
    return;
  }

  const target = Calc.targets(prof, dayType);
  const tot = Calc.totals(log?.items);
  const defs = [
    { key: 'kcal', label: '熱量', unit: 'kcal', intake: tot.kcal, goal: target.kcal },
    { key: 'protein', label: '蛋白質', unit: 'g', intake: tot.protein, goal: target.protein },
    { key: 'carb', label: '碳水', unit: 'g', intake: tot.carb, goal: target.carb },
    { key: 'fat', label: '脂肪', unit: 'g', intake: tot.fat, goal: target.fat },
  ];
  const statuses = {};
  $('#progressCards').innerHTML = defs
    .map((d) => {
      const ratio = d.goal > 0 ? d.intake / d.goal : 0;
      const st = Calc.status(ratio, d.key, prof.mode);
      statuses[d.key] = st;
      const barCls = st === 'ok' ? 'bg-success' : st === 'low' ? 'bg-warning' : d.key === 'kcal' ? 'bg-danger' : d.key === 'protein' ? 'bg-info' : 'bg-warning';
      const diff = round1(d.goal - d.intake);
      let text, textCls;
      if (st === 'ok') [text, textCls] = ['✅ 達標範圍', 'text-success'];
      else if (st === 'low') [text, textCls] = [`還差 ${Math.abs(diff)} ${d.unit}`, 'text-warning-emphasis'];
      else [text, textCls] = [`超出 ${Math.abs(diff)} ${d.unit}`, d.key === 'protein' ? 'text-info-emphasis' : 'text-danger'];
      return `<div class="col-6 col-md-3"><div class="card macro-card shadow-sm h-100"><div class="card-body p-3">
        <div class="label">${d.label}</div>
        <div class="big">${d.intake}<small class="fs-6 text-muted"> / ${d.goal} ${d.unit}</small></div>
        <div class="progress my-2" role="progressbar" aria-label="${d.label}達成率" aria-valuenow="${Math.round(ratio * 100)}" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-bar ${barCls}" style="width:${Math.min(ratio * 100, 100)}%"></div></div>
        <div class="remain ${textCls}">${text}</div></div></div></div>`;
    })
    .join('');

  // 整體訊息
  const hasLogs = !!log?.items.length;
  let msg;
  if (!hasLogs) {
    msg = `<div class="alert alert-info mb-0">今天還沒有紀錄，從下方輸入第一餐吧！</div>`;
  } else if (statuses.kcal === 'ok' && statuses.protein !== 'low') {
    msg = `<div class="alert alert-success mb-0">🎉 今日熱量與蛋白質皆達標！</div>`;
  } else {
    const parts = [];
    if (statuses.protein === 'low') parts.push(`蛋白質還差 ${round1(target.protein - tot.protein)}g`);
    if (statuses.kcal === 'low') parts.push(`熱量還差 ${target.kcal - tot.kcal} kcal`);
    if (statuses.kcal === 'high') parts.push(`熱量已超出 ${tot.kcal - target.kcal} kcal`);
    msg = `<div class="alert alert-warning mb-0">目前進度：${parts.join('，') || '請留意各項營養素'}。</div>`;
  }
  $('#overallMsg').innerHTML = msg;

  // 補充建議
  const lines = Suggest.build({ kcal: target.kcal - tot.kcal, protein: target.protein - tot.protein }, prof.mode, hasLogs);
  $('#suggestList').innerHTML = lines
    .map((l) => (l.startsWith('・') ? `<div class="ms-2">${esc(l)}</div>` : `<p class="mb-1 mt-1">${esc(l)}</p>`))
    .join('');
}

function renderHint() {
  $('#estimateHint').textContent = !Store.guestMode && AI.enabled()
    ? '目前使用 AI 估算（結果為估計值，請確認後再加入）。'
    : '目前使用內建食物資料庫估算。可寫「兩顆水煮蛋、雞腿便當」；想估算任何餐點，請到「設定」啟用 AI。';
}

function renderEntries(log) {
  const box = $('#entries');
  if (!log || !log.items.length) {
    box.innerHTML = '<div class="text-muted small">這天還沒有紀錄。</div>';
    return;
  }
  box.innerHTML = MEALS.map((meal) => {
    const items = log.items.filter((i) => i.meal === meal);
    if (!items.length) return '';
    const sub = Calc.totals(items);
    return `<div class="mb-3"><div class="d-flex"><span class="meal-title">${meal}</span>
      <span class="ms-auto small text-muted">${sub.kcal} kcal・蛋白 ${sub.protein}g</span></div>
      ${items
        .map(
          (i) => `<div class="entry-row d-flex align-items-center gap-2">
        <div class="flex-grow-1"><div>${esc(i.name)} ${srcBadge(i.source)}</div>
          <div class="entry-macros">${i.kcal} kcal・蛋白 ${i.p}g・碳水 ${i.c}g・脂肪 ${i.f}g</div></div>
        <button class="btn btn-outline-secondary btn-sm" data-action="edit-item" data-id="${i.id}" aria-label="編輯">✏️</button>
        <button class="btn btn-outline-danger btn-sm" data-action="del-item" data-id="${i.id}" aria-label="刪除">🗑️</button>
      </div>`
        )
        .join('')}</div>`;
  }).join('');
}

function renderChips() {
  const q = $('#foodSearch').value.trim();
  let list;
  if (q) list = FOODS.filter((f) => f.name.includes(q) || f.keys.some((k) => k.includes(q))).slice(0, 24);
  else list = FOODS.filter((f) => f.tpl);
  $('#chips').innerHTML = list.length
    ? list.map((f) => `<button class="chip" data-action="add-food" data-i="${FOODS.indexOf(f)}">${esc(f.name)} <small>${f.kcal}kcal・${f.p}P${f.estimated ? '・估值' : ''}</small></button>`).join('')
    : '<span class="small text-muted">找不到，試試用上方的文字估算或手動輸入。</span>';
}

/* 估算結果預覽（暫存，確認後才寫入） */
function setPreview(items, note) {
  App.preview = items.map((i) => ({ ...i }));
  App.previewNote = note || '';
  renderPreview();
}
function renderPreview() {
  const box = $('#previewBox');
  if (!App.preview.length) {
    box.classList.add('d-none');
    return;
  }
  box.classList.remove('d-none');
  $('#previewBody').innerHTML = App.preview
    .map(
      (it, i) => `<tr>
      <td><input class="form-control form-control-sm" data-i="${i}" data-f="name" value="${esc(it.name)}" maxlength="60" aria-label="食物名稱">
        ${it.warn ? `<div class="small text-warning-emphasis">⚠️ ${esc(it.warn)}</div>` : ''}</td>
      <td><input type="number" min="0" class="form-control form-control-sm" data-i="${i}" data-f="kcal" value="${it.kcal}" aria-label="熱量"></td>
      <td><input type="number" min="0" step="0.1" class="form-control form-control-sm" data-i="${i}" data-f="p" value="${it.p}" aria-label="蛋白質"></td>
      <td><input type="number" min="0" step="0.1" class="form-control form-control-sm" data-i="${i}" data-f="c" value="${it.c}" aria-label="碳水"></td>
      <td><input type="number" min="0" step="0.1" class="form-control form-control-sm" data-i="${i}" data-f="f" value="${it.f}" aria-label="脂肪"></td>
      <td><button class="btn btn-outline-danger btn-sm" data-action="preview-del" data-i="${i}" aria-label="移除">✕</button></td></tr>`
    )
    .join('');
  $('#previewNote').textContent = App.previewNote;
}

async function doEstimate() {
  const text = $('#mealText').value.trim();
  if (!text) return toast('請先輸入吃了什麼');
  const btn = $('#btnEstimate');
  const old = btn.textContent;
  btn.disabled = true;
  btn.textContent = '估算中…';
  try {
    const r = Store.guestMode
      ? { items: LocalParser.estimate(text), source: 'local' }
      : await AI.estimate(text);
    setPreview(r.items, r.source === 'ai' ? 'AI 估算的數字是估計值，請確認後加入。' : '使用內建資料庫估算，數字為參考值。');
  } catch (err) {
    setPreview(LocalParser.estimate(text), `AI 呼叫失敗（${err.message}），已改用內建資料庫估算。`);
  } finally {
    btn.disabled = false;
    btn.textContent = old;
  }
}

function savePreview() {
  const items = App.preview.filter((i) => i.name.trim() || i.kcal > 0);
  if (!items.length) return toast('沒有可加入的項目');
  Store.addItems(App.date, $('#mealSelect').value, items);
  App.preview = [];
  $('#mealText').value = '';
  renderPreview();
  renderToday();
  toast('已加入紀錄');
}

async function doComment() {
  if (Store.guestMode) return;
  const prof = Store.data.profile;
  const log = Store.getLog(App.date);
  if (!prof) return toast('請先完成設定');
  if (!log?.items.length) return toast('今天還沒有紀錄');
  if (!AI.enabled()) return toast('請先到「設定」填入 AI 金鑰');
  const target = Calc.targets(prof, log.dayType);
  const tot = Calc.totals(log.items);
  const summary =
    `目標：${Calc.MODE_DEFAULTS[prof.mode].label}；今天是${log.dayType === 'train' ? '訓練日' : '休息日'}\n` +
    `每日目標：${target.kcal} kcal、蛋白質 ${target.protein}g、碳水 ${target.carb}g、脂肪 ${target.fat}g\n` +
    `目前已攝取：${tot.kcal} kcal、蛋白質 ${tot.protein}g、碳水 ${tot.carb}g、脂肪 ${tot.fat}g\n` +
    `紀錄：\n` + log.items.map((i) => `${i.meal}：${i.name}（${i.kcal} kcal）`).join('\n');
  const btn = $('#btnComment');
  btn.disabled = true;
  $('#aiComment').textContent = '思考中…';
  try {
    $('#aiComment').innerHTML = `<div style="white-space:pre-wrap">${esc(await AI.comment(summary))}</div>`;
  } catch (err) {
    $('#aiComment').innerHTML = `<span class="text-danger">${esc(err.message)}</span>`;
  } finally {
    btn.disabled = false;
  }
}

/* 編輯紀錄 */
function openEdit(id) {
  const it = Store.getLog(App.date)?.items.find((x) => x.id === id);
  if (!it) return;
  App.editing = id;
  $('#editName').value = it.name;
  $('#editMeal').value = it.meal;
  $('#editKcal').value = it.kcal;
  $('#editP').value = it.p;
  $('#editC').value = it.c;
  $('#editF').value = it.f;
  editModal.show();
}
function saveEdit() {
  if (!App.editing) return;
  Store.updateItem(App.date, App.editing, {
    name: $('#editName').value.trim().slice(0, 60) || '未命名',
    meal: $('#editMeal').value,
    kcal: Math.max(0, Math.round(num($('#editKcal').value))),
    p: round1(Math.max(0, num($('#editP').value))),
    c: round1(Math.max(0, num($('#editC').value))),
    f: round1(Math.max(0, num($('#editF').value))),
  });
  App.editing = null;
  editModal.hide();
  renderToday();
  toast('已更新');
}

/* ------------------------------ 趨勢頁 ------------------------------ */
function makeChart(key, canvasId, config) {
  App.charts[key]?.destroy();
  App.charts[key] = new Chart($(canvasId), config);
}

function renderTrends() {
  const prof = Store.data.profile;
  if (!$('#wDate').value) $('#wDate').value = todayStr();
  renderWeightList();
  $$('#rangeGroup [data-range]').forEach((b) => b.classList.toggle('active', +b.dataset.range === App.range));

  if (!prof) {
    $('#trendStats').innerHTML = '<div class="col-12"><div class="alert alert-warning mb-0">請先到「設定」完成個人資料。</div></div>';
    return;
  }
  const dates = Array.from({ length: App.range }, (_, i) => addDays(todayStr(), i - (App.range - 1)));
  const labels = dates.map((d) => d.slice(5).replace('-', '/'));
  const rows = dates.map((d) => {
    const log = Store.getLog(d);
    const has = !!log?.items.length;
    const tgt = Calc.targets(prof, log?.dayType || 'train');
    const tot = Calc.totals(log?.items);
    return { d, has, tgt, tot, hit: has ? Calc.dayHit(tot, tgt, prof.mode) : null };
  });
  const logged = rows.filter((r) => r.has);
  const avg = (arr) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : '–');

  // 體重
  const wRows = dates.map((d) => Store.data.weights[d]?.weight ?? null);
  const wPoints = wRows.filter((w) => w !== null);
  const wChange = wPoints.length >= 2 ? round1(wPoints[wPoints.length - 1] - wPoints[0]) : null;
  const ma = dates.map((d, i) => {
    const win = wRows.slice(Math.max(0, i - 6), i + 1).filter((w) => w !== null);
    return win.length ? round1(win.reduce((a, b) => a + b, 0) / win.length) : null;
  });

  const stat = (title, value, sub = '') =>
    `<div class="col-6 col-md-4 col-xl-2"><div class="card shadow-sm h-100"><div class="card-body p-3"><div class="small text-muted">${title}</div><div class="fs-5 fw-bold">${value}</div><div class="small text-muted">${sub}</div></div></div></div>`;
  $('#trendStats').innerHTML =
    stat('有記錄天數', `${logged.length} / ${App.range}`) +
    stat('熱量達標', `${logged.filter((r) => r.hit.kcalOk).length} 天`, `共 ${logged.length} 天有記錄`) +
    stat('蛋白質達標', `${logged.filter((r) => r.hit.proteinOk).length} 天`, `共 ${logged.length} 天有記錄`) +
    stat('平均熱量', logged.length ? `${avg(logged.map((r) => r.tot.kcal))}` : '–', 'kcal / 天') +
    stat('平均蛋白質', logged.length ? `${avg(logged.map((r) => r.tot.protein))}` : '–', 'g / 天') +
    stat('體重變化', wChange === null ? '–' : `${wChange > 0 ? '+' : ''}${wChange} kg`, wChange === null ? '至少需 2 筆體重' : '期間首筆到最後一筆');

  const statusColor = (r, key) => {
    const st = Calc.status(r.tot[key] / r.tgt[key], key, prof.mode);
    return st === 'ok' ? '#198754' : st === 'low' ? '#ffc107' : key === 'kcal' ? '#dc3545' : '#0dcaf0';
  };
  const barConfig = (label, key, unit) => ({
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: `攝取（${unit}）`, data: rows.map((r) => (r.has ? r.tot[key] : null)), backgroundColor: rows.map((r) => (r.has ? statusColor(r, key) : '#ddd')), borderRadius: 4 },
        { type: 'line', label: '目標', data: rows.map((r) => r.tgt[key]), borderColor: '#6c757d', borderDash: [6, 4], pointRadius: 0, borderWidth: 2 },
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } }, plugins: { legend: { position: 'bottom' } } },
  });
  makeChart('kcal', '#chartKcal', barConfig('熱量', 'kcal', 'kcal'));
  makeChart('protein', '#chartProtein', barConfig('蛋白質', 'protein', 'g'));
  makeChart('weight', '#chartWeight', {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: '體重（kg）', data: wRows, borderColor: '#0d6efd', backgroundColor: '#0d6efd', spanGaps: true, tension: 0.25, pointRadius: 4 },
        { label: '7 日移動平均', data: ma, borderColor: '#fd7e14', borderDash: [6, 4], spanGaps: true, pointRadius: 0, tension: 0.25 },
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
  });
}

function renderWeightList() {
  const ds = Object.keys(Store.data.weights).sort().reverse().slice(0, 8);
  $('#weightList').innerHTML = ds.length
    ? ds
        .map((d) => {
          const w = Store.data.weights[d];
          return `<div class="d-flex align-items-center border-bottom py-1"><span>${d.slice(5).replace('-', '/')}　<b>${w.weight} kg</b>${w.bf ? `・${w.bf}%` : ''}</span>
            <button class="btn btn-link btn-sm text-danger ms-auto p-0" data-action="del-weight" data-date="${d}" aria-label="刪除">刪除</button></div>`;
        })
        .join('')
    : '<span class="text-muted">還沒有體重紀錄。</span>';
}

/* ------------------------------ 歷史頁 ------------------------------ */
function renderHistory() {
  const prof = Store.data.profile;
  const days = Object.keys(Store.data.logs)
    .filter((d) => Store.data.logs[d].items.length)
    .sort()
    .reverse();
  if (!days.length) {
    $('#historyList').innerHTML = '<div class="text-muted">還沒有任何飲食紀錄。</div>';
    return;
  }
  $('#historyList').innerHTML = `<div class="table-responsive"><table class="table table-sm align-middle mb-0">
    <thead><tr><th>日期</th><th>熱量</th><th>蛋白質</th><th class="d-none d-md-table-cell">碳水</th><th class="d-none d-md-table-cell">脂肪</th><th>狀態</th><th></th></tr></thead><tbody>
    ${days
      .map((d) => {
        const log = Store.data.logs[d];
        const t = Calc.totals(log.items);
        let status = '';
        let tg = null;
        if (prof) {
          tg = Calc.targets(prof, log.dayType);
          const h = Calc.dayHit(t, tg, prof.mode);
          status = `<span class="badge ${h.kcalOk ? 'text-bg-success' : 'text-bg-secondary'}">熱量${h.kcalOk ? '✓' : '✗'}</span> <span class="badge ${h.proteinOk ? 'text-bg-success' : 'text-bg-secondary'}">蛋白${h.proteinOk ? '✓' : '✗'}</span>`;
        }
        return `<tr><td>${d.slice(5).replace('-', '/')}（${weekdayOf(d)}）${log.dayType === 'rest' ? '😴' : '🏋️'}</td>
          <td>${t.kcal}${tg ? `<small class="text-muted"> / ${tg.kcal}</small>` : ''}</td>
          <td>${t.protein}${tg ? `<small class="text-muted"> / ${tg.protein}</small>` : ''}</td>
          <td class="d-none d-md-table-cell">${t.carb}</td><td class="d-none d-md-table-cell">${t.fat}</td>
          <td>${status}</td>
          <td class="text-end text-nowrap"><button class="btn btn-outline-success btn-sm" data-action="open-day" data-date="${d}">查看/編輯</button>
            <button class="btn btn-outline-danger btn-sm" data-action="del-day" data-date="${d}" aria-label="刪除整天">🗑️</button></td></tr>`;
      })
      .join('')}</tbody></table></div>`;
}

/* ------------------------------ 設定頁 ------------------------------ */
const DEFAULT_PROFILE = { sex: 'male', age: 21, height: 172, weight: 65, activity: 1.55, mode: 'bulk', adjPct: 10, proteinPerKg: 1.8, manual: { enabled: false } };

function fillProfileForm(p) {
  $('#pSex').value = p.sex;
  $('#pAge').value = p.age;
  $('#pHeight').value = p.height;
  $('#pWeight').value = p.weight;
  $('#pActivity').value = String(p.activity);
  $(`#m-${p.mode}`).checked = true;
  applyModeUi(p.mode, p.adjPct);
  $('#pProtein').value = p.proteinPerKg;
  $('#pManual').checked = !!p.manual?.enabled;
  $('#manualFields').classList.toggle('d-none', !p.manual?.enabled);
  $('#mKcal').value = p.manual?.kcal ?? '';
  $('#mProtein').value = p.manual?.protein ?? '';
  $('#mCarb').value = p.manual?.carb ?? '';
  $('#mFat').value = p.manual?.fat ?? '';
}

function applyModeUi(mode, adj) {
  const d = Calc.MODE_DEFAULTS[mode];
  $('#adjLabel').textContent = mode === 'cut' ? '熱量赤字' : '熱量盈餘';
  $('#pAdj').min = d.adjMin;
  $('#pAdj').max = d.adjMax;
  $('#pAdj').value = adj ?? d.adjPct;
  $('#adjValue').textContent = $('#pAdj').value;
}

function readProfileForm() {
  const mode = ($('input[name="mode"]:checked') || { value: 'bulk' }).value;
  return {
    sex: $('#pSex').value,
    age: num($('#pAge').value),
    height: num($('#pHeight').value),
    weight: num($('#pWeight').value),
    activity: num($('#pActivity').value, 1.55),
    mode,
    adjPct: num($('#pAdj').value, Calc.MODE_DEFAULTS[mode].adjPct),
    proteinPerKg: num($('#pProtein').value, Calc.MODE_DEFAULTS[mode].proteinPerKg),
    manual: {
      enabled: $('#pManual').checked,
      kcal: num($('#mKcal').value),
      protein: num($('#mProtein').value),
      carb: num($('#mCarb').value),
      fat: num($('#mFat').value),
    },
  };
}

function renderCalcResult() {
  const p = readProfileForm();
  const errs = Calc.validateProfile(p);
  $('#profileErrors').innerHTML = errs.map(esc).join('<br>');
  if (errs.length) {
    $('#calcResult').innerHTML = '<span class="text-muted">請先修正左側資料。</span>';
    return;
  }
  if (p.manual.enabled && !(p.manual.kcal > 0 && p.manual.protein > 0)) {
    $('#calcResult').innerHTML = '<span class="text-muted">請填入手動目標的熱量與蛋白質。</span>';
    return;
  }
  const t = Calc.targets(p, 'train');
  const r = Calc.targets(p, 'rest');
  const weekly = Calc.weeklyChangeKg(p, t.kcal);
  const warns = [];
  if (t.meta.floored && !p.manual.enabled) warns.push(`依公式算出的熱量低於安全下限，已調整為 ${Calc.kcalFloor(p)} kcal。`);
  if (p.mode === 'cut' && Math.abs(weekly) / p.weight > 0.01) warns.push('預估減重速度超過每週體重的 1%，過快容易流失肌肉，建議降低赤字。');
  if (p.manual.enabled && t.kcal < Calc.kcalFloor(p)) warns.push(`手動熱量低於建議下限（${Calc.kcalFloor(p)} kcal），請確認是否合適。`);
  $('#calcResult').innerHTML = `<table class="table table-sm mb-2">
    <tr><td>基礎代謝 BMR</td><td class="text-end">${t.meta.bmr} kcal</td></tr>
    <tr><td>每日總消耗 TDEE</td><td class="text-end">${t.meta.tdee} kcal</td></tr>
    <tr class="table-success"><td><b>訓練日目標</b></td><td class="text-end"><b>${t.kcal} kcal</b></td></tr>
    <tr><td>　蛋白質 / 碳水 / 脂肪</td><td class="text-end">${t.protein}g / ${t.carb}g / ${t.fat}g</td></tr>
    <tr><td>休息日目標</td><td class="text-end">${r.kcal} kcal（碳水 ${r.carb}g）</td></tr>
    <tr><td>預估每週體重變化</td><td class="text-end">${weekly > 0 ? '+' : ''}${round1(weekly)} kg</td></tr></table>
    ${warns.map((w) => `<div class="alert alert-warning py-1 px-2 small mb-1">${esc(w)}</div>`).join('')}
    <div class="text-muted">公式：Mifflin-St Jeor。蛋白質依體重 × 係數；脂肪約占熱量 25%；其餘為碳水。</div>`;
}

function renderSettings() {
  if (!$('#pActivity').options.length) {
    $('#pActivity').innerHTML = Calc.ACTIVITY.map((a) => `<option value="${a.v}">${a.label}</option>`).join('');
  }
  fillProfileForm(Store.data.profile || DEFAULT_PROFILE);
  const c = AI.load();
  $('#aiProvider').value = c.provider;
  $('#aiKey').value = c.key;
  $('#aiModel').value = c.model;
  $('#aiModel').placeholder = c.provider === 'local' ? '模型名稱（留空使用預設）' : `預設：${AI.DEFAULT_MODELS[c.provider]}`;
  $('#aiTestResult').textContent = '';
  renderCalcResult();
}

function saveProfile(e) {
  e.preventDefault();
  const p = readProfileForm();
  const errs = Calc.validateProfile(p);
  if (errs.length) return renderCalcResult();
  if (p.manual.enabled && !(p.manual.kcal > 0 && p.manual.protein > 0)) return toast('請填入手動目標的熱量與蛋白質');
  Store.data.profile = p;
  Store.save();
  toast('設定已儲存');
  showPage('today');
}

async function testAi() {
  saveAiConfig(true);
  const out = $('#aiTestResult');
  if (!AI.enabled()) {
    out.innerHTML = '<span class="text-muted">目前未啟用 AI（會使用內建資料庫）。</span>';
    return;
  }
  out.textContent = '連線測試中…';
  try {
    const r = await AI.estimate('水煮蛋一顆');
    const i = r.items[0];
    out.innerHTML = `<span class="text-success">連線成功：${esc(i.name)}，${i.kcal} kcal、蛋白質 ${i.p}g</span>`;
  } catch (err) {
    out.innerHTML = `<span class="text-danger">${esc(err.message)}</span>`;
  }
}

function saveAiConfig(silent) {
  AI.save({ provider: $('#aiProvider').value, key: $('#aiKey').value.trim(), model: $('#aiModel').value.trim() });
  renderHint();
  if (silent !== true) toast('AI 設定已儲存');
}

/* ------------------------------ 事件 ------------------------------ */
document.addEventListener('click', (e) => {
  const nav = e.target.closest('[data-page]');
  if (nav) return showPage(nav.dataset.page);
  const link = e.target.closest('[data-page-link]');
  if (link) {
    e.preventDefault();
    return showPage(link.dataset.pageLink);
  }
  const rng = e.target.closest('[data-range]');
  if (rng) {
    App.range = +rng.dataset.range;
    return renderTrends();
  }
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const d = el.dataset;
  switch (d.action) {
    case 'prev-day': if (Store.guestMode) return; App.date = addDays(App.date, -1); return renderToday();
    case 'next-day': if (Store.guestMode) return; App.date = addDays(App.date, 1); return renderToday();
    case 'goto-today': App.date = todayStr(); return renderToday();
    case 'estimate': return doEstimate();
    case 'preview-add-row':
      App.preview.push({ name: '', kcal: 0, p: 0, c: 0, f: 0, source: 'manual', warn: '' });
      return renderPreview();
    case 'preview-del':
      App.preview.splice(+d.i, 1);
      return renderPreview();
    case 'preview-clear':
      App.preview = [];
      return renderPreview();
    case 'preview-save': return savePreview();
    case 'add-food': {
      const f = FOODS[+d.i];
      const meal = $('#mealSelect').value;
      Store.addItems(App.date, meal, [{ name: `${f.name}（${f.serving}）`, kcal: f.kcal, p: f.p, c: f.c, f: f.f, source: f.estimated ? 'estimated' : 'local' }]);
      renderToday();
      return toast(`已加入「${meal}」：${f.name}`);
    }
    case 'edit-item': return openEdit(d.id);
    case 'del-item':
      if (confirm('確定刪除這筆紀錄？')) {
        Store.deleteItem(App.date, d.id);
        renderToday();
      }
      return;
    case 'ai-comment': return doComment();
    case 'del-weight':
      Store.deleteWeight(d.date);
      return renderTrends();
    case 'open-day':
      if (Store.guestMode) return;
      App.date = d.date;
      return showPage('today');
    case 'del-day':
      if (confirm(`確定刪除 ${d.date} 的全部紀錄？`)) {
        Store.deleteDay(d.date);
        renderHistory();
      }
      return;
    case 'ai-save': return saveAiConfig();
    case 'ai-test': return testAi();
    case 'export': {
      const blob = new Blob([Store.exportJson()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `macroleft-backup-${todayStr()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return;
    }
    case 'clear-all':
      if (confirm('這會刪除所有紀錄與設定（不含 AI 金鑰），確定嗎？')) {
        Store.clearAll();
        toast('已清除');
        showPage('settings');
      }
      return;
  }
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.matches('#previewBody input')) {
    const it = App.preview[+t.dataset.i];
    if (!it) return;
    it[t.dataset.f] = t.dataset.f === 'name' ? t.value : Math.max(0, num(t.value));
  } else if (t.id === 'foodSearch') renderChips();
  else if (t.closest('#profileForm')) {
    if (t.id === 'pAdj') $('#adjValue').textContent = t.value;
    renderCalcResult();
  }
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'dateInput') {
    if (Store.guestMode) {
      App.date = todayStr();
      return renderToday();
    }
    if (t.value) App.date = t.value;
    renderToday();
  } else if (t.name === 'dayType') {
    Store.setDayType(App.date, t.value);
    renderToday();
  } else if (t.id === 'mealSelect') $('#mealNameHint').textContent = t.value;
  else if (t.name === 'mode') {
    const d = Calc.MODE_DEFAULTS[t.value];
    applyModeUi(t.value, d.adjPct);
    $('#pProtein').value = d.proteinPerKg;
    renderCalcResult();
  } else if (t.id === 'pManual') {
    $('#manualFields').classList.toggle('d-none', !t.checked);
    if (t.checked && !$('#mKcal').value) {
      const p = readProfileForm();
      if (!Calc.validateProfile(p).length) {
        const b = Calc.base(p);
        $('#mKcal').value = b.kcal;
        $('#mProtein').value = b.protein;
        $('#mCarb').value = b.carb;
        $('#mFat').value = b.fat;
      }
    }
    renderCalcResult();
  } else if (t.id === 'aiProvider') {
    $('#aiModel').placeholder = t.value === 'local' ? '模型名稱（留空使用預設）' : `預設：${AI.DEFAULT_MODELS[t.value]}`;
  } else if (t.id === 'importFile') {
    const file = t.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (!confirm('匯入會覆蓋目前的所有資料，確定嗎？')) return;
        Store.importJson(reader.result);
        toast('匯入完成');
        showPage('today');
      } catch (err) {
        toast(`匯入失敗：${err.message}`);
      }
    };
    reader.readAsText(file);
    t.value = '';
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'mealText') {
    e.preventDefault();
    doEstimate();
  }
});

document.addEventListener('DOMContentLoaded', async () => {
  const welcome = $('#welcomePanel');
  const shell = $('#appShell');
  const startGuest = () => {
    sessionStorage.setItem('macroleft_guest_active', '1');
    Store.loadGuest();
    App.date = todayStr();
    shell.classList.remove('d-none');
    welcome.classList.add('d-none');
    document.body.classList.add('guest-mode');
    $('#dateInput').disabled = true;
    $$('[data-action="prev-day"], [data-action="next-day"]').forEach((b) => b.classList.add('d-none'));
    $('#mainNav [data-page="trends"], #mainNav [data-page="history"]').forEach((b) => b.classList.add('d-none'));
    $('#btnComment').classList.add('d-none');
    $('#sessionBadge').textContent = '訪客';
    $('#syncStatus').classList.add('d-none');
    $('#endSession').textContent = '切換至會員登入';
    showPage(Store.data.profile ? 'today' : 'settings');
  };
  const startMember = async (session) => {
    $('#memberAuthMessage').textContent = '正在載入會員資料…';
    try {
      await Store.openMember(session);
      sessionStorage.removeItem('macroleft_guest_active');
      sessionStorage.removeItem(Store.SESSION_KEY);
      document.body.classList.remove('guest-mode');
      shell.classList.remove('d-none');
      welcome.classList.add('d-none');
      $('#dateInput').disabled = false;
      $$('[data-action="prev-day"], [data-action="next-day"]').forEach((b) => b.classList.remove('d-none'));
      $('#mainNav [data-page="trends"], #mainNav [data-page="history"]').forEach((b) => b.classList.remove('d-none'));
      $('#btnComment').classList.remove('d-none');
      $('#sessionBadge').textContent = `會員：${session.user.user_metadata?.username || ''}`;
      $('#endSession').textContent = '會員登出';
      $('#memberPassword').value = '';
      $('#syncStatus').classList.remove('d-none');
      if (!$('#syncStatus').textContent) $('#syncStatus').textContent = '已同步';
      showPage(Store.data.profile ? 'today' : 'settings');
      $('#memberAuthMessage').textContent = '';
    } catch (err) {
      Store.memberMode = false;
      Store.memberSession = null;
      $('#memberAuthMessage').textContent = err.message;
      throw err;
    }
  };
  $('#enterGuest').addEventListener('click', startGuest);
  $('#memberAuthForm').addEventListener('submit', (e) => {
    e.preventDefault();
    $('#loginMember').click();
  });
  $('#loginMember').addEventListener('click', async () => {
    const username = $('#memberUsername').value.trim();
    const password = $('#memberPassword').value;
    if (!username || !password) return ($('#memberAuthMessage').textContent = '請輸入帳號名稱與密碼。');
    try {
      const result = await Cloud.memberAuth('login', username, password);
      await startMember(result.session);
    }
    catch (err) { $('#memberAuthMessage').textContent = err.message; }
  });
  $('#registerMember').addEventListener('click', async () => {
    const username = $('#memberUsername').value.trim();
    const password = $('#memberPassword').value;
    const normalizedUsername = username.normalize('NFKC').toLowerCase();
    if (!/^[\p{L}\p{N}_.-]{3,32}$/u.test(normalizedUsername) || password.length < 8) return ($('#memberAuthMessage').textContent = '請輸入 3 至 32 個有效帳號字元，以及至少 8 個字元的密碼。');
    try {
      const result = await Cloud.memberAuth('signup', username, password);
      await startMember(result.session);
    } catch (err) { $('#memberAuthMessage').textContent = err.message; }
  });
  $('#deleteAccount').addEventListener('click', async () => {
    if (!Store.memberMode) return;
    const password = prompt('輸入目前密碼以確認刪除帳號：');
    if (password === null) return;
    if (!confirm('確定永久刪除會員帳號、飲食紀錄、趨勢與歷史？此操作無法復原。')) return;
    const userId = Store.memberSession.user.id;
    try {
      await Cloud.deleteAccount(password);
      localStorage.removeItem(`macroleft_member_cache_${userId}`);
      localStorage.removeItem(`macroleft_member_cache_${userId}_pending`);
      Store.data = { profile: null, logs: {}, weights: {} };
      Store.memberMode = false;
      Store.memberSession = null;
      shell.classList.add('d-none');
      welcome.classList.remove('d-none');
      $('#memberAuthMessage').textContent = '會員帳號與雲端資料已刪除。';
    } catch (err) {
      toast(`刪除帳號失敗：${err.message}`);
    }
  });
  $('#endSession').addEventListener('click', async () => {
    if (Store.memberMode) {
      try {
        await Store.syncMemberData();
        const userId = Store.memberSession.user.id;
        await Cloud.signOut();
        localStorage.removeItem(`macroleft_member_cache_${userId}`);
        localStorage.removeItem(`macroleft_member_cache_${userId}_pending`);
      } catch (err) {
        $('#syncStatus').textContent = '同步失敗，請檢查連線後再結束：' + err.message;
        return;
      }
    } else {
      sessionStorage.removeItem('macroleft_guest_active');
      sessionStorage.removeItem(Store.SESSION_KEY);
    }
    Store.data = { profile: null, logs: {}, weights: {} };
    Store.guestMode = false;
    Store.memberMode = false;
    Store.memberSession = null;
    document.body.classList.remove('guest-mode');
    shell.classList.add('d-none');
    welcome.classList.remove('d-none');
  });
  const cloudMessage = $('#memberAuthMessage');
  if (!Cloud.configured()) {
    cloudMessage.textContent = '會員功能需設定 js/cloud-config.js、建立資料表並部署 Supabase Functions；訪客模式仍可使用。';
    $('#loginMember').disabled = true;
    $('#registerMember').disabled = true;
  }
  window.addEventListener('online', () => {
    if (Store.memberMode) Store.syncMemberData().catch(() => {});
  });
  editModal = new bootstrap.Modal($('#editModal'));
  $('#editSave').addEventListener('click', saveEdit);
  $('#profileForm').addEventListener('submit', saveProfile);
  $('#weightForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (Store.guestMode) return;
    const w = num($('#wWeight').value);
    if (!(w >= 30 && w <= 250)) return toast('請輸入合理的體重');
    Store.setWeight($('#wDate').value || todayStr(), w, num($('#wBf').value) || null);
    $('#wWeight').value = '';
    $('#wBf').value = '';
    renderTrends();
    toast('體重已儲存');
  });
  $('#mealSelect').value = mealByTime();
  $('#pActivity').innerHTML = Calc.ACTIVITY.map((a) => `<option value="${a.v}">${a.label}</option>`).join('');

  const savedSession = Cloud.configured() ? await Cloud.activeSession() : null;
  if (savedSession) {
    try { await startMember(savedSession); }
    catch { /* The welcome screen remains available if cloud loading fails. */ }
  } else if (sessionStorage.getItem('macroleft_guest_active') === '1') {
    startGuest();
  }

  if ((Store.guestMode || Store.memberMode) && !Store.data.profile) {
    showPage('settings');
    toast('歡迎！請先輸入個人資料與目標');
  } else {
    showPage('today');
  }

  // PWA：只有在 http(s)（例如 Live Server、GitHub Pages）時才註冊
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
});
