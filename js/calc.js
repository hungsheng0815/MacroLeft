/* 營養計算邏輯：BMR / TDEE / 每日目標 / 達標判定 */
const Calc = {
  ACTIVITY: [
    { v: 1.2, label: '幾乎不運動（久坐、上課為主）' },
    { v: 1.375, label: '輕度活動（每週運動 1–3 天）' },
    { v: 1.55, label: '中度活動（每週運動 3–5 天）' },
    { v: 1.725, label: '高度活動（每週運動 6–7 天）' },
    { v: 1.9, label: '非常高（每天高強度訓練或體力工作）' },
  ],

  // 模式的預設值：減脂 = 赤字 20%、增肌 = 盈餘 10%
  MODE_DEFAULTS: {
    cut: { adjPct: 20, adjMin: 10, adjMax: 25, proteinPerKg: 2.0, label: '減脂' },
    bulk: { adjPct: 10, adjMin: 5, adjMax: 15, proteinPerKg: 1.8, label: '增肌' },
  },

  // Mifflin-St Jeor 公式
  bmr(p) {
    return 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  },
  tdee(p) {
    return this.bmr(p) * p.activity;
  },
  kcalFloor(p) {
    return p.sex === 'male' ? 1500 : 1200; // 安全下限，避免給出過低的建議
  },

  // 依個人資料算出基準目標（訓練日）
  base(p) {
    const tdee = this.tdee(p);
    const sign = p.mode === 'bulk' ? 1 : -1;
    let kcal = tdee * (1 + (sign * p.adjPct) / 100);
    let floored = false;
    const floor = this.kcalFloor(p);
    if (kcal < floor) {
      kcal = floor;
      floored = true;
    }
    kcal = Math.round(kcal);
    const protein = Math.round(p.weight * p.proteinPerKg);
    const fat = Math.round((kcal * 0.25) / 9); // 脂肪約占總熱量 25%
    const carb = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)); // 其餘給碳水
    return { kcal, protein, carb, fat, tdee: Math.round(tdee), bmr: Math.round(this.bmr(p)), floored };
  },

  // 指定日期類型（訓練日 / 休息日）的目標。休息日熱量 -5%，從碳水扣
  targets(p, dayType = 'train') {
    const b = this.base(p);
    let t;
    if (p.manual && p.manual.enabled) {
      t = {
        kcal: num(p.manual.kcal, b.kcal),
        protein: num(p.manual.protein, b.protein),
        carb: num(p.manual.carb, b.carb),
        fat: num(p.manual.fat, b.fat),
      };
    } else {
      t = { kcal: b.kcal, protein: b.protein, carb: b.carb, fat: b.fat };
    }
    if (dayType === 'rest') {
      const cut = Math.round(t.kcal * 0.05);
      if (t.kcal - cut >= this.kcalFloor(p)) {
        t.kcal -= cut;
        t.carb = Math.max(0, t.carb - Math.round(cut / 4));
      }
    }
    return { ...t, meta: b };
  },

  // 預估每週體重變化（1 kg 體重約 7700 kcal）
  weeklyChangeKg(p, targetKcal) {
    return ((targetKcal - this.tdee(p)) * 7) / 7700;
  },

  totals(items = []) {
    const t = { kcal: 0, protein: 0, carb: 0, fat: 0 };
    for (const it of items) {
      t.kcal += num(it.kcal);
      t.protein += num(it.p);
      t.carb += num(it.c);
      t.fat += num(it.f);
    }
    return { kcal: Math.round(t.kcal), protein: round1(t.protein), carb: round1(t.carb), fat: round1(t.fat) };
  },

  // 達標區間（攝取 / 目標）。回傳 low / ok / high
  status(ratio, key, mode) {
    let band;
    if (key === 'kcal') band = mode === 'cut' ? [0.9, 1.05] : [0.95, 1.1];
    else if (key === 'protein') band = [0.9, 1.5];
    else band = [0.8, 1.15];
    if (ratio < band[0]) return 'low';
    if (ratio > band[1]) return 'high';
    return 'ok';
  },

  // 某一天是否達標（熱量在區間內、蛋白質不不足）
  dayHit(totals, target, mode) {
    const kcalOk = this.status(totals.kcal / target.kcal, 'kcal', mode) === 'ok';
    const proteinOk = this.status(totals.protein / target.protein, 'protein', mode) !== 'low';
    return { kcalOk, proteinOk };
  },

  validateProfile(p) {
    const errs = [];
    if (!(p.age >= 18 && p.age <= 80)) errs.push('本系統僅適用 18–80 歲成人。');
    if (!(p.height >= 130 && p.height <= 220)) errs.push('身高請輸入 130–220 cm。');
    if (!(p.weight >= 30 && p.weight <= 250)) errs.push('體重請輸入 30–250 kg。');
    return errs;
  },
};
