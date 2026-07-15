# LINE 水電報修系統（Google Apps Script）— 開發追蹤表

> 本檔是多 AI Agent 的唯一進度同步來源。每位 Agent 開工前先讀取，完工後更新「進度清單」、「變更紀錄」與「待辦／風險」。

## 專案總覽

- **狀態**：MVP 程式完成，待使用者建立 Google／LINE 資源並部署驗收
- **最後更新**：2026-07-14
- **架構**：LINE Messaging API → Apps Script Web App → CacheService／Drive／Sheets
- **主要語言**：Google Apps Script（JavaScript，V8）
- **需求來源**：`lineprd.md`

## Agent 協作規則

1. 開工前在「Agent 工作區」新增一列，填寫負責檔案與狀態，避免同時修改同一模組。
2. 所有介面以本檔「介面合約」為準；不能只改實作而不同步合約。
3. 完成後勾選進度、記錄驗證方式，並在變更紀錄留下日期、Agent 與摘要。
4. 機密只能放在 Apps Script 的 Script Properties，禁止寫進程式碼、文件範例值或 Git。
5. `.gs` 檔案共用 GAS 全域作用域，不使用 `import`／`export`。

## Agent 工作區

| Agent | 狀態 | 負責範圍 | 開始日 | 完成日 | 備註 |
| --- | --- | --- | --- | --- | --- |
| Codex | 已完成 | MVP 全模組、部署文件、介面合約 | 2026-07-14 | 2026-07-14 | 待雲端實機驗收 |

狀態只使用：`待認領`、`進行中`、`受阻`、`待審查`、`已完成`。

## 介面合約

### Script Properties

| Key | 必填 | 用途 |
| --- | --- | --- |
| `LINE_CHANNEL_ACCESS_TOKEN` | 是 | LINE Reply／Content API Bearer token |
| `SPREADSHEET_ID` | 是 | 工單與歷史紀錄試算表 ID |
| `DRIVE_FOLDER_ID` | 是 | 圖片儲存資料夾 ID；禁止用名稱查找 |
| `WEBHOOK_TOKEN` | 是 | Webhook URL query token，至少 32 個隨機字元 |

### Session（CacheService Value）

Key：`session:{sourceId}`；TTL：300 秒。寫入用 `JSON.stringify`，讀取用 `JSON.parse`。

```json
{
  "user_id": "U12345...",
  "status": "REPORTING",
  "texts": ["水管破裂", "漏水很嚴重"],
  "image_urls": ["https://drive.google.com/file/d/xxx/view"],
  "created_at": "2026-07-14T01:23:45.000Z",
  "updated_at": "2026-07-14T01:24:10.000Z"
}
```

### Postback

- 確認：`action=confirm_report`
- 取消：`action=cancel_report`

### Sheet 欄位（不可自行換序）

- `報修工單`：工單編號、建立時間、LINE 來源 ID、報修描述、圖片連結、處理狀態、處理人員、處理備註
- `歷史紀錄`：時間、LINE 來源 ID、事件類型、內容、Webhook Event ID

### 公開函式

| 模組 | 函式 |
| --- | --- |
| Webhook | `doGet()`、`doPost(e)` |
| LINE | `replyMessage(replyToken, messages)` |
| Session | `initSession(userId)`、`getSession(userId)`、`appendSessionText(userId, text)`、`appendSessionImage(userId, imageUrl)`、`clearSession(userId)` |
| Media | `downloadLineImage(messageId, token)`、`saveImageToDrive(blob, fileName)` |
| Ticket/UI | `createTicketInSheet(sessionData, sheetId)`、`getConfirmQuickReply(prefix)`、`getSuccessFlexMessage(ticket)` |
| Setup | `validateProjectConfig()`、`setupProject()` |

## 模組進度

### Webhook／LINE（`Main.gs`、`LineService.gs`）

- [x] 接收及解析多事件 webhook
- [x] 秘密 query token 驗證
- [x] 文字、圖片、Postback、follow 與其他事件路由
- [x] Reply API 與錯誤處理；事件失敗時拋錯以配合 LINE webhook redelivery
- [x] webhookEventId 去重，失敗時釋放重試標記
- [x] 非報修狀態寫入歷史紀錄

### Session（`SessionService.gs`）

- [x] 初始化、讀取、文字追加、圖片追加、清除
- [x] 每次操作重設 300 秒 TTL
- [x] LockService 防止並行更新互相覆蓋
- [x] 結構正規化與容量防護

### 圖片（`MediaService.gs`）

- [x] LINE Content API 下載 Blob
- [x] 依 Folder ID 儲存 Drive
- [x] 嘗試設定知道連結者可查看；受網域政策阻擋時保留私人檔案
- [x] 安全檔名及 MIME 副檔名

### 工單／UI（`TicketService.gs`、`UIService.gs`）

- [x] 建立工作表與欄位標題
- [x] 工單及歷史紀錄寫入加鎖
- [x] Quick Reply 確認／取消按鈕
- [x] 成功 Flex Message 與操作提示

### 設定／部署（`Config.gs`、`Setup.gs`、`appsscript.json`、`README.md`）

- [x] Script Properties 集中設定與檢查
- [x] 初始工作表建立及 Drive 權限驗證
- [x] Apps Script manifest／OAuth scopes
- [x] 部署、LINE Console、權限及安全限制說明

## 驗證狀態

- [x] 本機靜態語法檢查
- [x] Session／Postback／Quick Reply／token 本機冒煙測試
- [x] 介面與 PRD 人工核對
- [ ] Apps Script 執行 `validateProjectConfig()`
- [ ] Apps Script 執行 `setupProject()` 並完成 OAuth 授權
- [ ] LINE Developers Webhook Verify
- [ ] LINE 實機：文字＋多張照片＋確認送出
- [ ] Sheet 確認工單及歷史紀錄欄位
- [ ] Drive 確認圖片與分享權限
- [ ] 重複 webhook／逾時／取消流程驗收

## 待辦與風險

1. **需使用者提供雲端資源**：LINE token、Sheet ID、Drive Folder ID 與 webhook token 只可寫入 Script Properties。
2. **簽章限制**：Apps Script `doPost(e)` 不提供 `x-line-signature` header，純 GAS 無法遵循 LINE 官方簽章驗證；目前以秘密 query token 降低偽造風險。敏感或大規模正式環境應在前方加入 Cloud Run／Cloud Functions 驗章代理。
3. **Cache 非永久儲存**：CacheService 可能在 TTL 前回收資料；正式版若要求輸入過程零遺失，需改用 PropertiesService／Sheet 暫存或外部資料庫。
4. **尚未雲端實測**：本機無使用者的 Google／LINE 憑證，必須完成上方實機驗證清單。

## 決策／介面變更紀錄

| 日期 | Agent | 類型 | 摘要 |
| --- | --- | --- | --- |
| 2026-07-14 | Codex | 初始化 | 依 `lineprd.md` 建立 GAS MVP、完整 tracker 與部署文件。 |
| 2026-07-14 | Codex | 介面擴充 | Session 加入 `created_at`、`updated_at`；工單加入編號、狀態、處理欄位，保留 PRD 的時間／用戶／描述／圖片資料。 |
| 2026-07-14 | Codex | 安全決策 | 因 GAS Web App 無 request header，使用必填 `WEBHOOK_TOKEN`，並記錄無法驗證 LINE 簽章的限制。 |
| 2026-07-14 | Codex | 可靠性 | 事件失敗會釋放去重標記並拋錯，讓已啟用 redelivery 的 LINE 平台可重送；已完成事件保持去重。 |
