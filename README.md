# LINE 水電報修系統（Google Apps Script）

這是一個不需自架伺服器的報修 MVP：LINE 接收文字與照片、Apps Script 處理流程、Google Drive 儲存照片、Google Sheets 儲存工單及非報修訊息。

## 使用者流程

1. 使用者輸入「報修」。
2. 傳送一或多段故障描述與照片。
3. 點選「確認送出」。
4. 系統建立工單並回覆工單編號；5 分鐘未操作則 Session 自動逾時。

## 部署前準備

建立以下資源：

- LINE Developers 的 Messaging API channel，取得 Channel access token。
- 一份 Google Sheet（從網址取得 Spreadsheet ID）。
- 一個 Google Drive 資料夾（從網址取得 Folder ID）。
- 一段自行產生、至少 32 個隨機字元的 `WEBHOOK_TOKEN`。

在 Apps Script「專案設定 → 指令碼屬性」加入：

| 屬性 | 值 |
| --- | --- |
| `LINE_CHANNEL_ACCESS_TOKEN` | LINE Channel access token |
| `SPREADSHEET_ID` | Google Sheet ID |
| `DRIVE_FOLDER_ID` | Google Drive Folder ID |
| `WEBHOOK_TOKEN` | 自訂的隨機秘密字串 |

不要把上述值寫進 `.gs` 或提交到版本控制。

## 建立 Apps Script 專案

可在 Apps Script 編輯器建立獨立專案並貼入所有 `.gs` 與 `appsscript.json`；若使用 clasp，先安裝並登入 clasp，再於本目錄建立或連結專案後推送。

設定完成後：

1. 在 Apps Script 編輯器執行 `setupProject()`，授權 Drive、Sheets 與外部連線權限。
2. 「部署 → 新增部署作業 → 網頁應用程式」。
3. 執行身分選「我」，存取權限選「任何人」。
4. 將部署 URL 加上 `?token=你的WEBHOOK_TOKEN`，填入 LINE Developers 的 Webhook URL。
5. 在 LINE Developers 啟用 Webhook，關閉 LINE Official Account Manager 的預設自動回覆，然後執行 Verify。

每次修改程式後必須建立新版部署；只儲存程式不會更新既有 `/exec` 網址所執行的版本。

## Sheet 結構

- `報修工單`：工單編號、時間、來源 ID、描述、圖片連結、處理狀態、處理人員、備註。
- `歷史紀錄`：無進行中報修時收到的訊息，以及未支援事件。

不要更改既有欄位順序；若需擴充，請先更新 `PROJECT_TRACKER.md` 的介面合約。

## 安全與平台限制

LINE 官方要求使用原始 request body 與 `x-line-signature` 驗證 webhook。然而 Apps Script Web App 的 `doPost(e)` 事件不提供 HTTP request headers，無法在純 GAS 內取得該標頭。本專案以 webhook URL 的高強度秘密 token 作基本防護，但它不等同 LINE 簽章驗證。若系統涉及敏感個資、公開大規模使用或嚴格稽核，應在 GAS 前加上 Cloud Run／Cloud Functions 驗證簽章，再轉送已驗證事件。

Google Workspace 管理政策也可能禁止「知道連結者可查看」。此時照片仍會存入 Drive，但維持私人權限；Sheet 擁有者仍可開啟。

`CacheService` 是暫存服務，資料可能在 5 分鐘前被系統回收，因此適合短期輸入狀態，不應作為工單永久資料庫。

## 多 Agent 協作規則

所有 Agent 開始前與完成後都必須讀寫 `PROJECT_TRACKER.md`。一次只認領一個明確模組；不得自行改動跨模組介面。若介面必須調整，先在 tracker 的「決策／介面變更紀錄」登記，再同步修改使用端、文件與驗證項目。
