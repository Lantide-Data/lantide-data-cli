# GUI 地標

CLI 不代替使用者在 GUI 的動作。下面是使用者要點哪裡、以及 Agent 要請使用者到哪裡核對。

## 連線

| 地標 | 位置 | 用途 |
| --- | --- | --- |
| **Server Cog** | 主畫面右上角 | 開啟 **Agent Integration** |
| **Enable MCP server** | Agent Integration 頂端 | 全域開關；關閉會停止所有 endpoint 並 unexpose |
| **Persistent connections** | Agent Integration 分頁 | **Create connection**、Alias、Access mode、Connection scope（Single／All workspaces）、expiry、Expose／Unexpose、**Rotate**、**Revoke**、**Remove／Archive**、**Change local MCP port**、**Retry** |
| **Quick connection** | Agent Integration 分頁 | 綁目前工作區的一次性連線；**Expose host**、Copy、**End external agent mode** |
| **Copy connection kit** | 連線設定旁 | 複製 `mcpServers["lantide-data"]` JSON；離開畫面後不再顯示 |
| **Copy onboarding prompt** | Agent Integration 頂部 | 給外部 Agent 的首次引導 |
| **Approve & Connect** | Codex 配對流程 | 核准後才建立 credential 並合併本機設定 |
| **Disconnect session**、**Select workspace**、**Resolve conflict** | Agent Integration 的狀態面 | 處理 recovery、writer conflict、佔用 |

## 連線狀態

| 顯示 | 意義 |
| --- | --- |
| 頂端藍色 **External session observing** | Observe 連線；不取得 writer，內建 Agent 仍可用 |
| 頂端綠色 **External agent mode enabled** | Execute／Admin writer；內建 Agent 暫停 |
| 側邊欄工作區列的藍點／綠點 | 該工作區有 active external session |
| Header 膠囊的 **link-off** | 中斷目前 session（不 unexpose、不 revoke） |
| Header 膠囊或 AI 面板的 **Manage** | 開啟 Agent Integration |

**Exposed waiting** 代表 endpoint 可接受連線但還沒有 active session；Header 不會把它顯示成 connected。

## Plan 與 Report

| 地標 | 用途 |
| --- | --- |
| Plan 分頁工具列 **Approve & Execute** | 核准目前 Plan 版本並啟動執行 |
| Plan 工具列 **Resolve (N)** | 處理批註 |
| Plan 工具列 **Progress** | 看執行進度與 Steps |
| **Visual／Markdown** 切換、**Save** | 編輯與儲存；Executing／Executed 時隱藏 Save |
| Report 工具列 **HTML Report** | **Generate HTML Report**、**Re-generate**、**Open Report**、**Export HTML Report** |
| **Quick Edit HTML** | 手動改區塊、全域樣式與既有 Custom Script |
| **Open Live Preview** | 開啟本機預覽頁；patch 成功後約 2 秒自動重載 |

聊天在 **Ask** 模式時，需要寫入的按鈕會提示切回 **Agent**（可選 **Switch & Continue**）。

## 核對面

| 面板 | 看什麼 |
| --- | --- |
| 右側 **External MCP Activity** | initialize、resource read、tool call、審批與錯誤的事實紀錄；展開看遮蔽後的安全摘要與 `change_context` 的 meaning／reason（未確認）；成功的 content mutation 有 **Undo／Revert**；**History** 切換過往 session；藍點是未讀活動，不代表仍連線 |
| **Project changes**（Activity 面板底部） | 對目前這份工作切 **Allow／Block**；Block 擋產物與 SQL 分頁結構寫入 |
| 右側 **Save History** | managed 與手動結果存檔：`Preparing`、`Ready to save`、`Saved`、失敗、過期 |
| 頂端 **Pending Admin approvals** | Execute 連線的 Admin 操作；**Approve**／**Reject**／**Approve all**；逾時約 5 分鐘 |

External MCP Activity 不是外部對話的紀錄，也不保存變更正文。

## 資料來源

| 地標 | 用途 |
| --- | --- |
| **Data** 側邊欄 | 已索引的檔案、來源狀態 |
| `source(s) need attention` | 來源有問題；可 **Clear**／**Clear all**（使用者的動作，沒有對應的 MCP 工具） |
| **Relocate**（單檔） | 開啟作業系統選檔視窗重新定位 |
| **Locate folder**（資料夾） | 重新綁定目錄 |
| **Connections** | SQL Server／Cloud folder 需要補齊憑證時開啟的表單 |

## 該請使用者看哪裡

- 寫完或改完 Plan：請使用者到 **Plan 分頁**審閱；聊天摘要只是導航。
- 正式執行中：請使用者看 Plan 的 **Progress** 與 Steps。
- 交付：請使用者看 **Save History** 的狀態與目的地。
- 想知道 Agent 實際做了什麼：**External MCP Activity**。
- 連線、recovery、conflict：**Agent Integration** 的狀態面，不要只看 Toast。
