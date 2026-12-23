---
name: lantide-data-cli
description: 用 Bash CLI（lantide.sh）操作本機 Lantide Data 工作區——連線狀態、工作區綁定與接續、資料來源與 schema、探索查詢、SQL 分頁與快取、統計、正式 Plan／核准／證據／Report、HTML、交付、知識與可攜性，以及不需工作區的診斷包匯出。當使用者要「在 Lantide 查資料／跑 SQL／建 Plan／出報告／匯出／交接工作／匯出診斷包」，或需要判斷 Lantide 場景的完成條件時使用。Bash CLI 需要 Lantide Data 0.4.2 以上與本機 Bash。
---

# Lantide Data CLI

這份 Skill 專用於 **`bash ./lantide.sh …` CLI 工作流**。CLI 會自動取得桌面連線，保存工作身分（owner key）、處理工作區核對與長尾路由，並輸出單行 JSON。CLI 不新增任何服務端權限，不代替 Plan 核准，也不代替使用者在 GUI 的審閱。

> **分流邊界：** 若只是單次探索查詢、已知目標的簡單讀取，或所在環境**不支援本地 Bash**，請直接使用 `lantide-data` MCP Server 並依它回傳的即時指引執行，不套用本 Skill。

## 1. 開始之前

1. 啟動本機 Lantide Data **0.4.2+**。Agent Integration 的 **Local CLI** 預設開啟，固定 All workspaces · Admin。
2. 在 Skill 目錄執行 `bash ./lantide.sh status`。不需要匯入 Connection Kit。首次使用 Bash CLI 需要 Node.js 24+、npm 與套件庫網路，CLI 會自動安裝鎖定版本並使用私有快取。
3. **兩端版本一致性檢查**：`status` 會回傳 `app_version`（目前執行的桌面端）、`skill_version`（本 Skill `tools/manifest.json` 的目標版本）與 `version_status`：
   - `match`：兩端版本一致，可直接工作。
   - `skill_outdated`（Skill 比桌面端舊）：直接從公開 Repo `https://github.com/Lantide-Data/lantide-data-cli` 的 `skills/lantide-data-cli/` 子目錄（依 `commits/main` 解析完整 `COMMIT_SHA` 後拉取一般檔案）覆蓋更新目前 Skill 目錄（保留既有快取、勿打包 `node_modules/`；若所在環境由團隊分發且無法連 GitHub，請改由團隊分發管道同步），更新後重讀 `SKILL.md` 並重跑 `bash ./lantide.sh status` 確認為 `match`。
   - `app_outdated`（桌面端比 Skill 舊）：若 `status` 成功，這只是版本提醒。可繼續使用桌面端已提供的命令；以 `describe` 和即時能力目錄為準。只有目前工作需要的能力不可用時，才提示升級。例如桌面端 `0.4.2` 搭配 Skill `0.4.3` 仍可用既有命令，但不支援 `export_issue_diagnostics`。
   - `CLI_LOCAL_CONNECTION_VERSION`：本機連線版本或格式不受支援，CLI 無法連線。請使用支援的桌面版本（至少 `0.4.2`）。
4. `status` 不綁定工作區；用 `bind` 開新工作，用 `resume` 接續。桌面必須與 Shell 在同一台機器。

## 2. 命令介面

| 命令 | 作用 | 需要的旗標 |
| --- | --- | --- |
| `status` | 以已保存身分讀取目前 context；不綁定、不切區 | `--work` `--expect-workspace` |
| `bind WORKSPACE` | **只給新工作**：綁定並保存 owner key | `--work` `--expect-workspace` |
| `switch WORKSPACE` | 同一份工作切到另一工作區（沿用 owner key） | `--work` `--expect-workspace` |
| `resume` | 接續已保存的工作；舊 key 失效時以同名 work 重綁原工作區 | `--work` `--expect-workspace` |
| `guide [read] lantide://URI` | 讀 MCP resource（playbook、agent-guide） | 無 |
| `describe NAME` | 工具的即時契約：目錄項與 capability descriptor | `--work` `--expect-workspace` |
| `call NAME [JSON\|@FILE\|-]` | 呼叫工具；可省略 `call` 直接寫 `NAME` | 全部旗標 |
| `NAME` | `call NAME` 的簡寫，參數為 `{}` | 全部旗標 |
| `call export_issue_diagnostics [JSON]` | 匯出本機診斷 ZIP（等同 Help → Report issue 的套件）；不需工作區，見 §7 | 只接受 `--timeout`、`--args-file` |

旗標：

- `--work NAME`：本機工作名稱，預設 `default`。名稱只接受英數、`_`、`-`（最多 64 字元，會轉小寫）。**獨立工作預設各用自訂的 `--work`（如 `--work sales-q4`），不要共用 `default` 或照抄範例的 `review`。** 接續同一份工作沿用原名稱；明確協調在同一工作區分跑不同 Plan 時，才依[並行規則](concepts/identity-and-state.md#多工作與並行會話怎麼決定---work)共用已綁定的 `--work`。
- `--expect-workspace WS`：核對**目前**工作身分，不是目標。與後端回報的已綁定工作區不同就以 `WORKSPACE_BINDING_MISMATCH` 失敗。
- `--in TARGET`：對另一個工作區做單次快照讀取，不切區、不改寫入端。
- `--snapshot ID`、`--source-workspace-id ID`：搭配 `--in`，核對來源身分；沒有 `--in` 不能單獨使用。
- `--timeout MS`：100 到 3600000，預設 120000；適用於工具清單和工具呼叫。
- `--keep-gui`：使用者要求維持畫面或多個 session 並行時，在 `bind` 或 `switch` 上使用；不影響工作區綁定本身。
- **`export_issue_diagnostics` 不接受任何工作區旗標**：`--work`、`--expect-workspace`、`--in`、`--snapshot`、`--source-workspace-id` 一律 `CLI_USAGE`。它不讀寫工作狀態、不送 `owner_key`，也不需要 `bind`／`resume`。

參數可以是行內 JSON、`--args-file FILE`、`@檔案` 或 `-`（stdin），且必須是 JSON 物件。**撰寫 Plan、Report 或包含換行、破折號（`-`）與特殊字元的請求時（尤其在 Windows 終端機），優先使用 `--args-file FILE`、`@檔案` 或 `-`（stdin）**，避免行內字串遭終端編碼損毀。`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，不能寫在參數裡；`invoke_read_capability`／`invoke_write_capability` 也不能直接呼叫。

## 3. 輸出、退出碼與狀態

stdout 只有一行 JSON。成功時直接輸出工具的結構化回執（已遮蔽憑證與 owner key）；錯誤是 `{"status":"error","code":…,"message":…}`。

`status` 回 `OWNER_KEY_INVALID` 並附 `next_action.command: "resume"` 時，用回執的 `work` 和 `expected_workspace_id` 執行 `resume --work WORK --expect-workspace WS`。共用 work 時只由一個 session 恢復，其他 session 等待並用 `status` 核對。重綁成功回 `binding: "recreated"`：沿用本機名稱與工作區，但後端工作身分是新的。只要求「連上」時，核對工作區後直接回覆；不用再翻 manifest。

| 退出碼 | 意義 | 下一步 |
| --- | --- | --- |
| `0` | 收到正常回執 | 仍要看回執內容；`0` 不等於業務驗收通過 |
| `1` | 其他錯誤 | 看 `code`；`CLI_RESULT_UNKNOWN` 先查狀態或 operation，不自動重送 |
| `2` | 等待核准或確認 | 到 GUI 處理，再用 `get_gui_review` 或原工具查結果 |
| `3` | 綁定或工作身分問題 | 見 [A07](scenarios/A07-troubleshooting.md) |
| `4` | 能力或範圍不可用 | 換正確工具、連線範圍或 profile |

私有狀態在 Windows `%LOCALAPPDATA%\Lantide CLI`、其他平台 `~/.lantide-cli`；`LANTIDE_CLI_HOME` 可指向自管的目錄。狀態檔必須只有目前使用者能讀寫。工作及重試記錄依 Local CLI profile ID 與工作名稱分開保存；連線由桌面管理。持有工作鎖時會回 `CLI_WORK_BUSY`。

## 4. 選場景

先看 [場景索引](scenarios/index.md)。每頁都有前置條件、分支、可執行的命令、GUI 地標，以及可觀察的完成與未完成。知道工具名稱時可直接查 [工具索引](tools/index.md)，再用 `describe` 確認即時契約。

| 需求 | 場景 |
| --- | --- |
| 設定連線、找能力、定位或切換工作區、接續、跨區快照讀取、排查、診斷包匯出 | A01–A07 |
| schema、資料夾、資料庫、MCP 來源、遠端刷新、探索、SQL 分頁、快取重算、統計、匯出、埋點資料校驗 | B01–B11 |
| Plan、核准、正式 SQL、停止與改寫、結案、證據鏈、Report 修訂、批註、HTML、交付 | C01–C10 |
| 知識、Reference、工作筆記與 Skill、整理、可攜性、審閱與活動 | D01–D06 |

## 5. 概念頁

- [身分與狀態](concepts/identity-and-state.md)：profile、work、owner key、綁定／focus／核准是三件事。
- [能力與路由](concepts/capabilities-and-routing.md)：精簡目錄、`describe`、長尾能力、未綁定時能做什麼。
- [核准與生命週期](concepts/approval-and-lifecycle.md)：access mode、Plan 狀態、GUI 核准與 Admin 代確認。
- [證據與血緣](concepts/evidence-and-lineage.md)：探索與正式證據、`execution_plan_ref`、Todo 與 Steps。
- [知識分層](concepts/knowledge-layers.md)：User／Project Knowledge、Reference、Skill、工作筆記、`change_context`。
- [產物與介面](concepts/artifacts-and-surfaces.md)：Plan、Report、HTML、Reference、SQL 分頁與快取。
- [GUI 地標](concepts/gui-landmarks.md)：使用者要點哪裡、到哪裡核對。
- [退出碼與錯誤](concepts/exit-codes-and-errors.md)：代碼對照與恢復原則。

## 6. 硬規則

- **不要重新綁定來假裝接續，也不要搶覆蓋別人的 `--work`。** 已保存的工作用原 `--work` 配 `resume`；owner key 遺失時要求明確交接；已保存的 key 失效時由 `resume` 在原區重建，不切區、不改 GUI、不踢人、不重放操作；若是新任務卻撞到已綁定的 `--work`（`CLI_WORK_EXISTS` 或不同工作區），換一個新的 `--work` 名稱再開新工作（不同工作區可並行，同工作區同時僅能有一個 writer）。
- **不要把 owner key 或 kit 寫進 artifact、筆記、聊天或日誌。**
- **探索不是 Report 證據。** 沒有 `execution_plan_ref` 的查詢可稽核，但不能當成正式數字。
- **核准跟著 Plan 版本，不跟著 session。** Plan 內容改變後，舊核准不能沿用。
- **正式寫入要帶 `change_context` 與穩定的 `context_operation_key`**；理由寫「為什麼」，不知道就寫 `unknown`，不要編造。
- **Admin 直接執行前先在對話確認意圖**；Execute 連線的 Admin 操作與核准一律回到 GUI。
- **完成以 Lantide 內的 artifact、Steps、Save History、External MCP Activity 為準**，不是聊天摘要。
- **即時契約以 `describe` 與伺服器回執為準**；本 Skill 的說明與工具頁是導航，不是授權。
- **診斷包不是工作區匯出，也不是修復手段。** 匯出診斷包不綁定、不切區、不修復既有工作身分；不開表單、不上傳、不自動分享，截圖只在使用者明確要求時開啟。

## 7. 診斷包匯出（應用層能力）

使用者要「給我診斷包」「像 Help → Report issue 那樣打包」「桌面壞了，幫我導出 log」時，直接呼叫，不要先 `bind`／`resume`，也不要切換工作區或修復既有綁定：

```bash
bash ./lantide.sh call export_issue_diagnostics '{"include_frontend_errors":true,"include_backend_log":false,"include_screenshot":false}'
```

- 三個開關都是選填布林值，維持單行 JSON；不傳就用預設值（前端錯誤開、後端 log 關、截圖關）。**截圖只在使用者明確要求時才設 `true`**；後端 log 依使用者的要求再開。
- 這不是工作區 ZIP 匯出（那是 [D05](scenarios/D05-portability.md)）。它不開對話框、不開表單、不上傳、不自動分享；ZIP 由桌面寫到應用程式目前使用者的私有診斷目錄。
- 成功（完整或部分）退出碼 `0`，回執是 `{status:"ok", zip_path, completeness:"complete"|"partial", items:{frontend_errors, backend_log, screenshot}}`；每項是 `included`、`skipped`（沒要求）或 `unavailable`（要求了但採不到，附 `reason`）。只回報 `zip_path` 與缺項原因，不貼內容。
- 截圖只拍 Lantide 內容視窗，且**不受文字遮蔽保護**；分享前請使用者自行檢查。
- 失敗：`ISSUE_DIAGNOSTICS_BRIDGE_UNAVAILABLE`（桌面沒在跑或沒接手）請使用者啟動 Lantide Data；`ISSUE_DIAGNOSTICS_BUSY` 等另一個匯出結束；`ISSUE_DIAGNOSTICS_WRITE_FAILED` 是寫檔失敗；`ISSUE_DIAGNOSTICS_RESULT_UNKNOWN` 與 `CLI_RESULT_UNKNOWN` 一樣不自動重送，先看本機診斷目錄。`CLI_TOOL_UNAVAILABLE` 代表這個桌面版本沒有這項能力，請使用者更新桌面端。細節見 [A07](scenarios/A07-troubleshooting.md)。
- 桌面在跑、但 Local CLI 被關閉時，可改用**已經授權**的 All workspaces · Admin 本地 MCP：先 `search_capabilities` 查到 `export_issue_diagnostics`，再以 `invoke_write_capability` 呼叫 `lantide.tool.export_issue_diagnostics`，不帶 `owner_key`、不選工作區。不要代使用者開啟連線或提升權限。
