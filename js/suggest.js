/* 依「今日剩餘額度」產生補充建議（規則式，不需要 AI） */
const Suggest = {
  build(rem, mode, hasLogs) {
    const out = [];
    if (!hasLogs) return ['先記錄一餐，系統才能算出你今天的缺口。'];

    const remP = rem.protein;
    const remK = rem.kcal;

    if (remP > 5) {
      const cands = FOODS.filter((f) => f.supp === 'protein').map((f) => {
        const need = Math.min(3, Math.max(1, Math.ceil(remP / f.p)));
        return { f, need, kcal: f.kcal * need, p: f.p * need, density: f.p / f.kcal };
      });
      const fit = cands
        .filter((c) => c.kcal <= remK + 60 && c.p >= remP * 0.5)
        .sort((a, b) => b.density - a.density)
        .slice(0, 3);
      if (fit.length) {
        out.push(`蛋白質還差 ${Math.round(remP)}g，可以這樣補：`);
        fit.forEach((c) =>
          out.push(`・${c.f.name} ×${c.need}（${c.f.serving}）→ +${round1(c.p)}g 蛋白質、${Math.round(c.kcal)} kcal`)
        );
      } else {
        const best = cands.sort((a, b) => b.density - a.density).slice(0, 2);
        out.push(`蛋白質還差 ${Math.round(remP)}g，但剩餘熱量不多（${Math.round(Math.max(remK, 0))} kcal）。優先選高蛋白、低熱量的來源：`);
        best.forEach((c) => out.push(`・${c.f.name}（每${c.f.serving} ${c.f.kcal} kcal、${c.f.p}g 蛋白質）`));
      }
    } else {
      out.push('蛋白質已達標 ✅');
    }

    if (remK > 150) {
      if (mode === 'bulk') {
        const dense = FOODS.filter((f) => f.supp === 'dense' && f.kcal <= remK + 50)
          .sort((a, b) => b.kcal - a.kcal)
          .slice(0, 3);
        if (dense.length) {
          out.push(`熱量還有 ${Math.round(remK)} kcal 的空間（增肌需要吃夠），可加：`);
          dense.forEach((f) => out.push(`・${f.name}（${f.serving}，${f.kcal} kcal）`));
        }
      } else if (remP <= 5) {
        const light = FOODS.filter((f) => f.supp === 'light');
        out.push(`熱量還有 ${Math.round(remK)} kcal，想吃點東西可以選：${light.map((f) => f.name).join('、')}。`);
      }
    } else if (remK < -50) {
      out.push(
        mode === 'cut'
          ? `今天熱量已超出 ${Math.round(-remK)} kcal，之後以蔬菜、無糖飲品為主，明天回到目標即可，不需要刻意節食補償。`
          : `今天熱量已超出目標 ${Math.round(-remK)} kcal。`
      );
    }
    return out;
  },
};
