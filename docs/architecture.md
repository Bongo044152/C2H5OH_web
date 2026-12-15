# 前端架構

## 啟動與路由

`src/main.tsx` 讀取本機專案，建立一次模擬執行環境，然後掛載 React。`src/App.tsx` 依工作區狀態選擇精靈、管理平台或復原畫面。平台使用 HashRouter，內部導覽支援瀏覽器上一頁。重新載入已儲存專案時，入口將畫面定位到系統總覽。

| 工作區狀態 | 進入條件 | 畫面 |
| --- | --- | --- |
| `setup` | 找不到此專案的儲存鍵，或已確認清除 | 空白四步驟精靈，隱藏正式側欄 |
| `ready` | 載入有效手動儲存，或精靈成功完成儲存 | 正式平台與五個頁面 |
| `damaged` | 儲存存取失敗、JSON 損毀、版本或資料關聯無效 | 顯示原因，可重試或確認後移除本平台資料 |

## 頁面及共用元件

| 路由或入口 | 責任 | 主要共用元件 |
| --- | --- | --- |
| 初始化 | 置中設定數量 → 飛控及 ID → 隊形 → 任務摘要與儲存 | FleetCount、FleetEditor、FormationEditor、FormationStrip |
| `#/` | 任務名稱、機群摘要、模擬 Leader、隊形縮圖、異常摘要與機群狀態表 | FormationStrip、FleetStatusTable、AlertList |
| `#/drones` | 數量、飛控、前綴及 ID | FleetCount、FleetEditor |
| `#/formations` | 隊形清單、靜態圖形、XYZ 表格 | FormationEditor、FormationStrip、NumberField |
| `#/monitor` | 全機簡表、單機詳情、目前異常、測試 | FleetStatusTable、Detail、AlertList |
| `#/settings` | 系統門檻、精度、模擬狀態、恢復與清除 | NumberField、共用確認對話框 |

總覽縮圖傳遞 `formation` 查詢參數，無人機連結傳遞 `drone`，警告連結另帶 `section=alerts`。這些參數使用內部識別碼。詳細頁面收到參數後選取對應項目。正式平台的標題列負責全站儲存，側欄負責頁面切換與收合。

## 資料夾與模組

| 位置 | 維護內容 |
| --- | --- |
| `src/types/project.ts` | Project、Drone、Formation、Point、Settings |
| `src/types/monitoring.ts` | 資料來源介面、遙測快照、連線狀態及警告 |
| `src/services/project.ts` | 空白專案、機群增減、穩定關聯、正規化與儲存結構驗證 |
| `src/services/geometry.ts` | 從設定提取有效點、圖形模板、座標範圍及網格刻度 |
| `src/services/storage.ts` | 讀取、寫入、移除專案專用儲存鍵 |
| `src/mock/`、`src/services/source.ts` | 獨立模擬來源及來源工廠 |
| `src/services/alerts.ts` | 由讀值、時間與門檻判斷當前警告，計算新增及解除的通知 |
| `src/store/` | 專案草稿、儲存狀態、共用時鐘、遙測快照、通知與確認框 |
| `src/components/` | 按 common、layout、drones、formations、monitoring、alerts 分工 |
| `src/pages/`、`src/styles/` | 頁面組合、互動與樣式，視覺變數集中在 base.css |
| `tests/unit/`、`tests/e2e/` | 純資料行為、時鐘生命週期及瀏覽器操作驗收 |

## 設定資料如何關聯

每架無人機具有建立時生成的 UUID。顯示 ID 可變更，檢查時忽略前後空白並區分大小寫。下拉欄位限定 PX4 與 ArduPilot。機群數量由 `drones.length` 得出。

每個隊形有獨立 UUID、起始或目標類型、名稱及 `points`。點位表以無人機 UUID 為鍵。增加機體會替每個隊形新增 `{ x: null, y: null, z: null }`。減量確認後會移除尾端機體及其所有點位。重新命名不改變任何關聯。目標預設名稱使用遞增計數器，刪除其中一組後，其他名稱及資料會保留。

精靈和正式頁面共用 FormationEditor。它以當前機群數量（含待填座標的機體）取得可用模板，套用時也檢查相同的點數門檻。直線至少需要兩點，V 形與圓周等角取樣至少三點，方形至少四點。方形的四角、V 形的頂點及兩端均有點位，多出的點沿各邊分配。變更選單選項時保留已輸入的座標，使用者按下「套用模板」才更新座標。

圖形及表格都讀取當前選取的 Formation。編輯欄位時顯示完整精度，失焦才格式化。有效數值會寫入共用設定，空白座標保留為 null。2D 拖曳只寫入 X、Y。3D 將同一組完整 XYZ 點依視角投影並按深度繪製，旋轉及縮放只改變視圖。三維模組使用 React.lazy，卸載後沒有常駐繪圖迴圈或 WebGL 資源。

## 狀態與手動儲存

- `useProject` 持有編輯中的設定、工作區狀態、未儲存旗標及欄位錯誤。精靈與各頁面共用它，切頁不會重建有效草稿。
- `useTelemetry` 單獨持有目前遙測、Leader、連線狀態、當前警告與仍開啟的警告通知。只有訂閱相關資料的元件跟著秒級更新。
- `useFeedback` 處理操作成功或失敗的提示與確認對話框。活動警告使用另一組可單獨關閉的通知鍵。
- 只有「完成設定並儲存」與「儲存設定」會呼叫 `saveWorkspace`。儲存前檢查欄位錯誤、必要文字、唯一 ID、關聯、有限數字及系統門檻。成功寫入後才清除未儲存旗標。
- 儲存鍵是 `cleveros.web.project.v1`，保存版本、任務、前綴、機群、隊形、目標編號及系統設定。採用明確欄位清單，遙測和警告只存於記憶體。
- 有未儲存編輯時註冊瀏覽器的 `beforeunload` 提醒。提示是否出現及文字由瀏覽器決定。載入損毀或寫入空間不足會回報原因。清除操作只對專案儲存鍵呼叫 `removeItem`。

## 模擬資料流

```text
MockSource → DataSource 介面 → store/runtime → useTelemetry → React 元件
                                 ↓
                       assessFrame 與通知生命週期
```

資料來源接收機群設定，以內部識別碼維護各機狀態。時鐘與頁面路由獨立，模擬停用、清除工作區或開發熱更新時會釋放。資料來源的責任、欄位與測試方式詳見[模擬資料說明](mock-data.md)。
