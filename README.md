# MacroLeft：增肌減脂營養達標助手

純 HTML / CSS / JavaScript（Bootstrap + Chart.js 已放在 `vendor/`，不需安裝、不需網路也能開）。

## 執行方式
1. 解壓縮後用 VS Code 開啟資料夾。
2. 安裝擴充功能 **Live Server**，對 `index.html` 按右鍵 →「Open with Live Server」。
   （也可以直接雙擊 `index.html`，但 PWA 離線功能需要 Live Server 或 GitHub Pages。）

## 功能
- 設定：增肌／減脂雙模式，Mifflin-St Jeor 計算 BMR、TDEE 與每日熱量、蛋白質、碳水、脂肪目標，可手動覆蓋，有熱量下限安全機制。
- 今日：一句話輸入餐點 → 估算營養 → 確認後加入；常用食物一鍵加入；達成率進度條、剩餘額度、補充建議；訓練日／休息日目標不同。
- 趨勢：近 7／30 天熱量、蛋白質達標圖與體重曲線。
- 歷史：查詢、編輯、刪除；JSON 匯出／匯入備份。

## AI 估算（選用）
到「設定」選 Gemini／Claude／OpenAI，貼上自己的 API Key 即可。沒填也能用，會改用內建台灣食物資料庫。
金鑰只存在你的瀏覽器，不會寫進程式碼。**請不要把含金鑰的版本公開部署。**

## 專案結構
```
index.html      頁面
css/style.css   樣式
js/calc.js      營養計算與達標判定
js/foods.js     食物資料庫與本機文字解析
js/suggest.js   補充建議
js/ai.js        AI 呼叫與 JSON 驗證
js/store.js     localStorage 儲存與備份
js/app.js       畫面與事件
```

## 部署
把整個資料夾推到 GitHub，Settings → Pages 選 main 分支即可取得網址。

> 本系統建議僅供參考，不能取代醫師或營養師的專業意見。
