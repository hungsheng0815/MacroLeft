/* 台灣常見食物資料庫（每「1 份」的估計值，可依營養標示自行修改）
   欄位：name 顯示名稱 / keys 比對關鍵字 / serving 份量說明 / kcal,p,c,f 熱量、蛋白質、碳水、脂肪
   tpl：顯示在常用食物 / supp：補充建議分類（protein 高蛋白、dense 高熱量密度、light 低熱量） */
const FOODS = [
  // 外食
  { name: '雞腿便當', keys: ['雞腿便當', '雞腿飯'], serving: '1 個', kcal: 790, p: 38, c: 95, f: 28, tpl: 1 },
  { name: '排骨便當', keys: ['排骨便當', '排骨飯'], serving: '1 個', kcal: 890, p: 33, c: 100, f: 40 },
  { name: '一般便當', keys: ['便當'], serving: '1 個', kcal: 720, p: 28, c: 90, f: 28 },
  { name: '自助餐（三菜一肉）', keys: ['自助餐'], serving: '1 餐', kcal: 650, p: 28, c: 80, f: 24, tpl: 1 },
  { name: '滷肉飯（小碗）', keys: ['滷肉飯'], serving: '1 碗', kcal: 440, p: 12, c: 60, f: 17 },
  { name: '雞肉飯（小碗）', keys: ['雞肉飯'], serving: '1 碗', kcal: 400, p: 18, c: 58, f: 11 },
  { name: '炒飯', keys: ['炒飯'], serving: '1 盤', kcal: 630, p: 18, c: 90, f: 22 },
  { name: '牛肉麵', keys: ['牛肉麵'], serving: '1 碗', kcal: 620, p: 30, c: 85, f: 18 },
  { name: '水餃', keys: ['水餃', '餃子'], serving: '1 顆', kcal: 45, p: 2.5, c: 5, f: 1.5, tpl: 1 },
  { name: '蛋餅（原味）', keys: ['蛋餅'], serving: '1 份', kcal: 290, p: 9, c: 30, f: 15 },
  { name: '火腿蛋三明治', keys: ['火腿蛋吐司', '火腿蛋三明治', '三明治'], serving: '1 份', kcal: 330, p: 14, c: 32, f: 16 },
  { name: '漢堡', keys: ['漢堡'], serving: '1 個', kcal: 440, p: 20, c: 40, f: 22 },
  { name: '超商御飯糰', keys: ['御飯糰', '飯糰'], serving: '1 個', kcal: 190, p: 4, c: 38, f: 2 },
  { name: '珍珠奶茶（全糖 700ml）', keys: ['珍珠奶茶', '珍奶', '奶茶'], serving: '1 杯', kcal: 520, p: 3, c: 100, f: 12 },

  // 主食、碳水
  { name: '白飯', keys: ['白飯', '米飯', '飯'], serving: '1 碗(約200g)', kcal: 260, p: 5, c: 57, f: 0.5, tpl: 1 },
  { name: '烤地瓜（中）', keys: ['烤地瓜', '地瓜'], serving: '1 條', kcal: 180, p: 3, c: 42, f: 0.3, tpl: 1, supp: 'dense' },
  { name: '燕麥（乾 40g）', keys: ['燕麥片', '燕麥'], serving: '1 份', kcal: 150, p: 5, c: 27, f: 3, tpl: 1, supp: 'dense' },
  { name: '吐司', keys: ['吐司'], serving: '1 片', kcal: 90, p: 3, c: 16, f: 1.5, supp: 'dense' },
  { name: '香蕉', keys: ['香蕉'], serving: '1 根', kcal: 100, p: 1.3, c: 27, f: 0.3, supp: 'dense' },
  { name: '蘋果', keys: ['蘋果'], serving: '1 顆', kcal: 80, p: 0.4, c: 21, f: 0.3, supp: 'light' },
  { name: '玉米', keys: ['玉米'], serving: '1 根', kcal: 100, p: 3, c: 22, f: 1 },

  // 蛋白質來源
  { name: '超商雞胸肉', keys: ['雞胸肉', '雞胸', '舒肥雞胸'], serving: '1 包(約110g)', kcal: 130, p: 27, c: 1, f: 2, tpl: 1, supp: 'protein' },
  { name: '水煮蛋', keys: ['水煮蛋', '茶葉蛋', '雞蛋', '蛋'], serving: '1 顆', kcal: 75, p: 6.5, c: 0.5, f: 5, tpl: 1, supp: 'protein' },
  { name: '荷包蛋', keys: ['荷包蛋', '煎蛋'], serving: '1 顆', kcal: 90, p: 6, c: 0.5, f: 7 },
  { name: '無糖豆漿（400ml）', keys: ['無糖豆漿', '豆漿'], serving: '1 杯', kcal: 160, p: 14, c: 6, f: 8, tpl: 1, supp: 'protein' },
  { name: '乳清蛋白', keys: ['乳清蛋白', '乳清', '蛋白粉', '高蛋白飲'], serving: '1 匙(約30g)', kcal: 120, p: 24, c: 3, f: 1.5, tpl: 1, supp: 'protein' },
  { name: '蛋白棒', keys: ['蛋白棒'], serving: '1 條', kcal: 220, p: 20, c: 20, f: 7, supp: 'protein' },
  { name: '希臘優格（無糖 150g）', keys: ['希臘優格'], serving: '1 杯', kcal: 110, p: 14, c: 6, f: 3, supp: 'protein' },
  { name: '優格', keys: ['優格'], serving: '1 杯', kcal: 120, p: 5, c: 18, f: 3 },
  { name: '豆干', keys: ['豆干'], serving: '1 塊', kcal: 70, p: 8, c: 2, f: 3.5, supp: 'protein' },
  { name: '板豆腐', keys: ['板豆腐', '豆腐'], serving: '150g', kcal: 135, p: 12, c: 3, f: 8, supp: 'protein' },
  { name: '毛豆', keys: ['毛豆'], serving: '100g', kcal: 120, p: 11, c: 9, f: 5, supp: 'protein' },
  { name: '水煮鮪魚罐頭', keys: ['鮪魚罐頭', '鮪魚罐', '水煮鮪魚'], serving: '1 罐', kcal: 100, p: 20, c: 0, f: 2, supp: 'protein' },
  { name: '鮭魚', keys: ['鮭魚'], serving: '100g', kcal: 200, p: 20, c: 0, f: 13, supp: 'protein' },
  { name: '牛排', keys: ['牛排'], serving: '150g', kcal: 270, p: 33, c: 0, f: 15, supp: 'protein' },
  { name: '牛奶（240ml）', keys: ['低脂牛奶', '全脂牛奶', '牛奶', '鮮奶', '鮮乳'], serving: '1 杯', kcal: 120, p: 8, c: 12, f: 4, tpl: 1, supp: 'dense' },

  // 脂肪、蔬果
  { name: '堅果（約 30g）', keys: ['綜合堅果', '堅果', '杏仁', '腰果'], serving: '1 小把', kcal: 180, p: 5, c: 6, f: 16, supp: 'dense' },
  { name: '花生醬', keys: ['花生醬'], serving: '1 匙', kcal: 95, p: 4, c: 3, f: 8, supp: 'dense' },
  { name: '燙青菜', keys: ['燙青菜', '青菜', '花椰菜', '蔬菜'], serving: '1 份', kcal: 40, p: 2, c: 6, f: 1, supp: 'light' },

  // 台灣超商常見品項。官方有熱量資料者以官方值為準；未公開的宏量營養素以同類商品估算。
  { name: '7-11 櫸木燻雞飯糰', keys: ['櫸木燻雞飯糰', '燻雞飯糰'], serving: '1 個', kcal: 215, p: 6, c: 39, f: 4, tpl: 1, supp: 'dense', estimated: true },
  { name: '7-11 鮭魚飯糰（炭烤銀鮭）', keys: ['炭烤銀鮭飯糰', '炭烤銀鮭', '鮭魚飯糰'], serving: '1 個', kcal: 190, p: 6, c: 38, f: 2, tpl: 1, supp: 'dense', estimated: true },
  { name: '7-11 鮭魚飯糰（炙烤鮭魚腹）', keys: ['炙烤鮭魚腹飯糰', '鮭魚腹飯糰'], serving: '1 個', kcal: 184, p: 6, c: 37, f: 2, supp: 'dense', estimated: true },
  { name: '7-11 明太子鮭魚飯糰', keys: ['明太子鮭魚飯糰', '明太子飯糰'], serving: '1 個', kcal: 195, p: 7, c: 37, f: 3, supp: 'dense', estimated: true },
  { name: '7-11 蔥鹽生鮭飯糰', keys: ['蔥鹽生鮭飯糰', '蔥鹽鮭魚飯糰'], serving: '1 個', kcal: 196, p: 7, c: 37, f: 3, supp: 'dense', estimated: true },
  { name: '7-11 鮭魚鮭魚卵飯糰', keys: ['鮭魚鮭魚卵飯糰', '鮭魚卵飯糰'], serving: '1 個', kcal: 220, p: 8, c: 39, f: 4, supp: 'dense', estimated: true },
  { name: '7-11 雙蔬鮪魚飯糰', keys: ['雙蔬鮪魚飯糰', '鮪魚美乃滋飯糰'], serving: '1 個', kcal: 221, p: 6, c: 37, f: 6, supp: 'dense', estimated: true },
  { name: '7-11 肉鬆玉子飯糰', keys: ['肉鬆玉子飯糰', '肉鬆蛋飯糰'], serving: '1 個', kcal: 311, p: 9, c: 43, f: 11, supp: 'dense', estimated: true },
  { name: '7-11 林聰明雞肉飯飯糰', keys: ['林聰明雞肉飯飯糰', '雞肉飯飯糰'], serving: '1 個', kcal: 226, p: 8, c: 39, f: 4, supp: 'dense', estimated: true },
  { name: '7-11 溏心蛋飯糰', keys: ['溏心蛋飯糰', '蛋飯糰'], serving: '1 個', kcal: 168, p: 6, c: 32, f: 3, supp: 'dense', estimated: true },
  { name: '7-11 炸雞起司咖哩飯糰', keys: ['炸雞起司咖哩飯糰', '咖哩飯糰'], serving: '1 個', kcal: 266, p: 9, c: 37, f: 9, supp: 'dense', estimated: true },
  { name: '7-11 雞胸肉蛋白餐', keys: ['7-11雞胸肉蛋白餐', '小七蛋白餐', '雞胸肉蛋白餐'], serving: '1 份', kcal: 351, p: 25, c: 44, f: 8, supp: 'protein', estimated: true },
  { name: '全家大口益活烤雞蛋白青醬飯糰', keys: ['大口益活烤雞蛋白青醬飯糰', '烤雞蛋白青醬飯糰'], serving: '1 個', kcal: 330, p: 20, c: 42, f: 9, supp: 'protein', estimated: true },
  { name: '全家醬燒炙烤牛飯糰', keys: ['醬燒炙烤牛飯糰', '炙烤牛飯糰'], serving: '1 個', kcal: 240, p: 8, c: 39, f: 6, supp: 'dense', estimated: true },
  { name: '全家蔥花生鮪魚脆卷', keys: ['蔥花生鮪魚脆卷', '鮪魚脆卷'], serving: '1 份', kcal: 250, p: 12, c: 36, f: 7, supp: 'protein', estimated: true },
  { name: '全家香濃明太子嫩雞飯卷', keys: ['香濃明太子嫩雞飯卷', '明太子嫩雞飯卷'], serving: '1 份', kcal: 300, p: 17, c: 38, f: 8, supp: 'protein', estimated: true },

  { name: '超商茶碗蒸', keys: ['茶碗蒸', '蔬食茶碗蒸'], serving: '1 份', kcal: 98, p: 7, c: 6, f: 5, tpl: 1, supp: 'protein', estimated: true },
  { name: '超商炙燒雞胸肉（關東煮）', keys: ['關東煮雞胸肉', '炙燒雞胸肉'], serving: '1 個', kcal: 48, p: 9.2, c: 1, f: 0.5, tpl: 1, supp: 'protein', estimated: true },
  { name: '超商雞肉蛋白棒', keys: ['雞肉蛋白棒', '黑胡椒蛋白棒'], serving: '1 份', kcal: 163, p: 16, c: 11, f: 6, supp: 'protein', estimated: true },
  { name: '超商海鮮蛋白棒（關東煮）', keys: ['海鮮蛋白棒', '魚漿蛋白棒'], serving: '1 個', kcal: 84, p: 7, c: 7, f: 3, supp: 'protein', estimated: true },
  { name: '超商關東煮白蘿蔔', keys: ['關東煮白蘿蔔', '白蘿蔔關東煮'], serving: '1 個', kcal: 8, p: 0.3, c: 1.7, f: 0, supp: 'light', estimated: true },
  { name: '超商關東煮玉米', keys: ['關東煮玉米', '香甜玉米'], serving: '1 個', kcal: 76, p: 2.5, c: 17, f: 0.5, supp: 'dense', estimated: true },
  { name: '超商關東煮香菇', keys: ['關東煮香菇', '鮮香菇'], serving: '1 個', kcal: 11, p: 0.5, c: 2, f: 0.1, supp: 'light', estimated: true },
  { name: '超商關東煮杏鮑菇', keys: ['關東煮杏鮑菇'], serving: '1 個', kcal: 14, p: 0.5, c: 2.5, f: 0.2, supp: 'light', estimated: true },
  { name: '超商關東煮雞肉丸', keys: ['關東煮雞肉丸', '日式雞肉丸'], serving: '1 個', kcal: 83, p: 6, c: 4, f: 5, supp: 'protein', estimated: true },
  { name: '超商關東煮貢丸', keys: ['關東煮貢丸', '原味豬肉貢丸'], serving: '1 個', kcal: 85, p: 5, c: 3, f: 6, supp: 'protein', estimated: true },
  { name: '超商關東煮魚板', keys: ['關東煮魚板', '黃金魚板'], serving: '1 串', kcal: 78, p: 5, c: 8, f: 3, estimated: true },
  { name: '超商關東煮花枝丸', keys: ['關東煮花枝丸', '花枝丸'], serving: '1 個', kcal: 61, p: 4, c: 4, f: 3, estimated: true },
  { name: '超商關東煮竹輪', keys: ['關東煮竹輪', '竹輪'], serving: '1 個', kcal: 51, p: 4, c: 6, f: 1.5, estimated: true },
  { name: '超商關東煮高麗菜捲', keys: ['關東煮高麗菜捲', '高麗菜捲'], serving: '1 個', kcal: 40, p: 2, c: 4, f: 2, supp: 'light', estimated: true },
  { name: '超商關東煮豬血', keys: ['關東煮豬血', '滷豬血'], serving: '1 個', kcal: 14, p: 2, c: 1, f: 0.2, supp: 'light', estimated: true },

  { name: '超商雞胸肉沙拉', keys: ['雞胸肉沙拉', '超商沙拉'], serving: '1 盒', kcal: 220, p: 22, c: 14, f: 8, tpl: 1, supp: 'protein', estimated: true },
  { name: '超商雞肉三明治', keys: ['雞肉三明治', '雞胸三明治'], serving: '1 份', kcal: 290, p: 17, c: 35, f: 9, tpl: 1, supp: 'protein', estimated: true },
  { name: '超商鮪魚三明治', keys: ['鮪魚三明治', '鮪魚蛋三明治'], serving: '1 份', kcal: 300, p: 14, c: 34, f: 12, supp: 'protein', estimated: true },
  { name: '超商蛋沙拉三明治', keys: ['蛋沙拉三明治'], serving: '1 份', kcal: 280, p: 10, c: 32, f: 12, estimated: true },
  { name: '超商雞胸肉便當', keys: ['雞胸便當', '舒肥雞便當'], serving: '1 盒', kcal: 480, p: 32, c: 58, f: 12, tpl: 1, supp: 'protein', estimated: true },
  { name: '超商義大利麵', keys: ['超商義大利麵', '超商義麵'], serving: '1 盒', kcal: 520, p: 22, c: 68, f: 18, estimated: true },
  { name: '超商烤地瓜', keys: ['超商烤地瓜', '冰心地瓜', '現蒸地瓜'], serving: '1 條（中）', kcal: 180, p: 3, c: 42, f: 0.3, tpl: 1, supp: 'dense', estimated: true },
  { name: '超商茶葉蛋（單顆）', keys: ['超商茶葉蛋', '7-11茶葉蛋', '全家茶葉蛋'], serving: '1 顆', kcal: 75, p: 6.5, c: 0.5, f: 5, tpl: 1, supp: 'protein', estimated: true },

  { name: '超商無糖高蛋白豆漿（375ml）', keys: ['高蛋白豆漿', '無糖高蛋白豆漿'], serving: '1 瓶', kcal: 180, p: 18, c: 10, f: 7, tpl: 1, supp: 'protein', estimated: true },
  { name: '超商高蛋白牛奶（400ml）', keys: ['高蛋白牛奶', '高蛋白鮮乳'], serving: '1 瓶', kcal: 240, p: 20, c: 24, f: 8, supp: 'protein', estimated: true },
  { name: '超商無糖優格（小杯）', keys: ['超商無糖優格', '無糖優格'], serving: '1 杯（約 150g）', kcal: 100, p: 9, c: 8, f: 3, tpl: 1, supp: 'protein', estimated: true },
  { name: '超商布丁', keys: ['超商布丁', '雞蛋布丁'], serving: '1 個', kcal: 150, p: 4, c: 23, f: 5, estimated: true },
  { name: '7-11 蠔油粉絲煲', keys: ['蠔油粉絲煲'], serving: '1 份', kcal: 213, p: 7, c: 34, f: 6, estimated: true },
  { name: '7-11 乾杯炭火燒肉包', keys: ['乾杯炭火燒肉包', '燒肉包'], serving: '1 個', kcal: 263, p: 10, c: 34, f: 9, supp: 'dense', estimated: true },
  { name: '7-11 蒜香鹽酥雞', keys: ['蒜香鹽酥雞', '超商鹽酥雞'], serving: '1 份', kcal: 281, p: 18, c: 18, f: 15, estimated: true },
  { name: '超商飯後小泡芙', keys: ['小泡芙', '超商泡芙'], serving: '1 包', kcal: 230, p: 4, c: 28, f: 12, estimated: true },
  { name: '超商銅鑼燒', keys: ['銅鑼燒', '超商銅鑼燒'], serving: '1 個', kcal: 220, p: 5, c: 38, f: 6, estimated: true },
  { name: '超商蛋塔', keys: ['蛋塔', '葡式蛋塔'], serving: '1 個', kcal: 250, p: 5, c: 28, f: 13, estimated: true },
  { name: '超商瑞士捲', keys: ['瑞士捲', '蛋糕捲'], serving: '1 份', kcal: 260, p: 5, c: 32, f: 12, estimated: true },
  { name: '超商洋芋片（小包）', keys: ['洋芋片', '薯片'], serving: '1 小包（約 45g）', kcal: 240, p: 3, c: 24, f: 15, estimated: true },
  { name: '超商巧克力（小包）', keys: ['巧克力零食', '巧克力棒'], serving: '1 小包', kcal: 220, p: 3, c: 25, f: 13, estimated: true },
  { name: '超商米果（小包）', keys: ['米果', '仙貝'], serving: '1 小包', kcal: 160, p: 3, c: 32, f: 3, estimated: true },
  { name: '超商美式咖啡（無糖）', keys: ['超商美式', '超商黑咖啡'], serving: '1 杯（中）', kcal: 5, p: 0, c: 1, f: 0, tpl: 1, supp: 'light', estimated: true },
  { name: '超商拿鐵（無糖）', keys: ['超商拿鐵', '無糖拿鐵'], serving: '1 杯（中）', kcal: 130, p: 7, c: 10, f: 7, estimated: true },
  { name: '超商無糖茶', keys: ['超商無糖茶', '無糖綠茶', '無糖烏龍茶'], serving: '1 瓶（約 600ml）', kcal: 0, p: 0, c: 0, f: 0, tpl: 1, supp: 'light', estimated: true },
  { name: '超商運動飲料（600ml）', keys: ['運動飲料', '寶礦力', '舒跑'], serving: '1 瓶', kcal: 150, p: 0, c: 38, f: 0, estimated: true },
  { name: '超商茶葉蛋＋地瓜組合', keys: ['茶葉蛋地瓜', '超商蛋地瓜組合'], serving: '1 份', kcal: 255, p: 9.5, c: 42.5, f: 5.3, supp: 'dense', estimated: true },
];

/* ---------- 本機文字解析（沒有 AI 金鑰時使用） ---------- */
const LocalParser = (() => {
  const CN = { 零: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  const UNIT = '顆|個|碗|份|杯|瓶|根|條|片|塊|包|盒|罐|匙|粒|隻|盤|把|串|袋|支|張';
  const NUM = '(?:\\d+(?:\\.\\d+)?|[零一二兩三四五六七八九十]+半?|半)';
  const SEP = /[\s,，、；;+＋和跟與及配加還有以及的了吃喝]/g;

  const cnToNum = (s) => {
    if (s === '半') return 0.5;
    let half = 0;
    if (s.endsWith('半')) {
      half = 0.5;
      s = s.slice(0, -1);
    }
    if (/^\d/.test(s)) return parseFloat(s) + half;
    if (s === '十') return 10 + half;
    if (s.startsWith('十')) return 10 + (CN[s[1]] || 0) + half;
    if (s.includes('十')) {
      const [a, b] = s.split('十');
      return (CN[a] || 1) * 10 + (CN[b] || 0) + half;
    }
    return (CN[s] ?? 1) + half;
  };

  // 所有關鍵字 → 食物，長的優先比對
  const keyMap = [];
  FOODS.forEach((f) => f.keys.forEach((k) => keyMap.push([k, f])));
  keyMap.sort((a, b) => b[0].length - a[0].length);
  const keyRe = new RegExp(keyMap.map(([k]) => k).join('|'), 'g');
  const lookup = (k) => keyMap.find(([key]) => key === k)[1];

  const reBefore = new RegExp(`(${NUM})\\s*(?:${UNIT})?\\s*$`);
  const reAfter = new RegExp(`^\\s*(${NUM})\\s*(?:${UNIT})?`);
  const reWeight = /^\s*(\d+(?:\.\d+)?)\s*(?:g|公克|克|ml|毫升|cc)/i;

  function estimate(text) {
    const matches = [...text.matchAll(keyRe)].map((m) => ({ key: m[0], start: m.index, end: m.index + m[0].length }));
    const claimed = []; // 已被使用的數字片段 [start,end]
    const isClaimed = (s) => claimed.some(([a, b]) => s >= a && s < b);
    const used = matches.map((m) => [m.start, m.end]);
    const items = [];

    matches.forEach((m, i) => {
      const prevEnd = i === 0 ? 0 : matches[i - 1].end;
      let qty = 1;
      let note = '';

      // 先看前面有沒有數字（如「兩顆蛋」）
      const between = text.slice(prevEnd, m.start);
      const mb = between.match(reBefore);
      if (mb) {
        const s = prevEnd + mb.index;
        if (!isClaimed(s)) {
          qty = cnToNum(mb[1]);
          claimed.push([s, prevEnd + mb.index + mb[0].length]);
          used.push([s, prevEnd + mb.index + mb[0].length]);
        } else {
          qty = null;
        }
      } else {
        qty = null;
      }
      // 再看後面（如「蛋 2 顆」「雞胸肉 200g」）
      if (qty === null) {
        const rest = text.slice(m.end);
        const mw = rest.match(reWeight);
        const ma = rest.match(reAfter);
        if (mw) {
          qty = 1;
          note = '重量（g/ml）無法換算，已以 1 份估算，請自行調整';
          claimed.push([m.end, m.end + mw[0].length]);
          used.push([m.end, m.end + mw[0].length]);
        } else if (ma && !isClaimed(m.end + ma.index)) {
          qty = cnToNum(ma[1]);
          claimed.push([m.end, m.end + ma[0].length]);
          used.push([m.end, m.end + ma[0].length]);
        } else {
          qty = 1;
        }
      }
      if (!(qty > 0) || qty > 50) qty = 1;

      const f = lookup(m.key);
      items.push({
        name: f.name + (qty !== 1 ? ` ×${qty}` : ''),
        kcal: Math.round(f.kcal * qty),
        p: round1(f.p * qty),
        c: round1(f.c * qty),
        f: round1(f.f * qty),
        source: f.estimated ? 'estimated' : 'local',
        warn: note,
      });
    });

    // 找出沒被辨識的部分
    let leftover = '';
    for (let i = 0; i < text.length; i++) {
      if (!used.some(([a, b]) => i >= a && i < b)) leftover += text[i];
    }
    leftover = leftover.replace(SEP, '').replace(/[\d.零一二兩三四五六七八九十半]/g, '').replace(new RegExp(UNIT, 'g'), '');
    if (leftover.length >= 2 || items.length === 0) {
      items.push({
        name: leftover.length >= 2 ? leftover : text.trim(),
        kcal: 0,
        p: 0,
        c: 0,
        f: 0,
        source: 'manual',
        warn: '資料庫查無此食物，請手動填入營養素，或到「設定」啟用 AI 估算',
      });
    }
    return items;
  }

  return { estimate };
})();
