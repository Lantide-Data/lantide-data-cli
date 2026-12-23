# A03 定位與切換工作區

**目標**：在 All workspaces 連線上找出正確的工作區，決定沿用、綁定、切換或新建，並讓 CLI 的工作身分與後端一致。
**連線**：All workspaces（Observe／Execute／Admin）；Single workspace 連線不能跨區。
**工具**：[`list_available_workspaces`](../tools/list_available_workspaces.md)、[`get_workspace_overview`](../tools/get_workspace_overview.md)、[`list_workspace_projects`](../tools/list_workspace_projects.md)、[`select_workspace`](../tools/select_workspace.md)、[`create_workspace_and_select`](../tools/create_workspace_and_select.md)、[`get_analysis_context`](../tools/get_analysis_context.md)；CLI 的 `bind`、`switch`、`resume`、`status`。

## 前置條件

- 已完成 [A01](A01-setup.md)；`status` 顯示 `connection_scope` 為 `multi_workspace`。
- 知道這個 profile 下有沒有已保存的 work：`status --work review` 的 `work` 是否為 `null`。

## 流程

1. 先決定這次要用的 `--work` 名稱，再看目前狀態：
   - **獨立工作**：自訂專屬 `--work`（如 `--work sales-q4`），不要共用 `default` 或照抄範例的 `review`；不想切換桌面視窗可加上 `--keep-gui`。
   - **接續舊工作**：沿用原 `--work` 名稱。
   - **已協調在同一工作區分跑不同 Plan**：依[並行規則](../concepts/identity-and-state.md#多工作與並行會話怎麼決定---work)共用已綁定的 `--work`。確認綁定有效後直接執行分配的 Plan，不走下方新綁定或切換流程。

   ```bash
   bash ./lantide.sh status --work <work_name>
   ```

   `workspace_selection_required: true` 且 `workspace_id` 為 `null` 表示未綁定。這不是權限失敗。若 `status` 顯示該 `--work` 已綁到**別的任務**（`work` 非 `null`），不要用 `switch` 搶走它——換一個新的 `--work` 名稱重新 `status`／`bind`。

2. 用探索讀取比較工作區（不改變綁定、不切 GUI、不讀專案或資料內容）：

   ```bash
   bash ./lantide.sh call list_available_workspaces
   bash ./lantide.sh call get_workspace_overview '{"workspace_id":"finance"}'
   bash ./lantide.sh call list_workspace_projects '{"workspace_id":"finance"}'
   ```

   - `list_available_workspaces` 回 `workspaces[]`，每筆有 `workspace_id`、`workspace_name`、`status`（`ready` 或 `archived`；已封存另附 `archived: true`）、`project_count`、`data_source_count`、`sql_tab_count`。
   - `get_workspace_overview` 回 `workspace`（同一組欄位）、`caller_binding`、`workspace_selection_required`；找不到回 `WORKSPACE_NOT_FOUND`。
   - `list_workspace_projects` 回 `projects[]`（`project_id`、`name`、`status`、`updated_at`）。

3. 決定：沿用目前工作區，除非資料／連線／安全邊界不同，或使用者明確要求另一個。不要因為是新對話或閒置就換區或新建。

4. 依情況執行：

   ```bash
   # 新工作：這個 work 還沒有 key
   bash ./lantide.sh bind sales --work review

   # 已有工作：同一份工作換到另一個工作區
   bash ./lantide.sh switch finance --work review --expect-workspace sales

   # Admin：建立並綁定新工作區，可同時指定主資料夾
   bash ./lantide.sh call create_workspace_and_select '{"workspace_name":"sales-2026","default_folder_path":"D:/data/sales"}' --work review
   ```

   `bind`／`switch` 只接受工作區名稱；`idempotency_key` 由 CLI 本機管理，不要放進參數。

5. 用回執：成功時有 `status: "ok"`、`workspace_id`、`binding`、`runtime_id`、`gui_activation`（`applied`、`deferred`、`skipped_by_request`、`skipped_observe`）、`access_mode`，以及內嵌的 `analysis_context`。先使用內嵌 context；目錄不變，不必重新列工具。

6. 核對：

   ```bash
   bash ./lantide.sh resume --work review --expect-workspace finance
   ```

## 分支

| 情況 | 處理 |
| --- | --- |
| `WORKSPACE_OCCUPIED`，回 `evictable_sessions` | 向使用者說明是哪個 session（`display_name`、`owner_kind`）佔用；取得同意後，請使用者到 **Agent Integration** 處理（**Disconnect session**／**Resolve conflict**，或 Header 的 link-off）。CLI 不接受 `evict_session_ids`，系統不會靜默搶占 |
| `WORKSPACE_SWITCH_IN_FLIGHT` | 有切換或查詢進行中；等它完成再試同一個命令 |
| `WORKSPACE_ARCHIVED` | 目標工作區已封存：先請使用者在 Lantide 取消封存（工作區標題右鍵 → **Manage Archived Workspaces…**）再選取；不要重複 `select_workspace` 或建新工作區替代 |
| `CLI_WORK_EXISTS` | 這個 work 已綁定：確認是否就是本次要接續的工作——是就用 `resume`（同一工作換區才用 `switch`）；若屬於別的並行任務，換一個新的 `--work` 名稱再開新工作 |
| `CLI_WORK_MISSING` | 沒有已保存的 key：新工作用 `bind`；要接續舊工作則要求明確交接（[A05](A05-resume-work.md)） |
| `WORKSPACE_BINDING_MISMATCH`（退出碼 3） | `status` 看後端實際綁定；不要用 `bind` 繞過 |
| `CLI_WORK_SWITCH_UNCERTAIN` | 舊工作區仍是選中狀態；等進行中的切換結束，再重試同一個 `switch` |
| `CLI_RESULT_UNKNOWN` | 請求已送出但沒有回執：先 `status`／`resume`，不要重送 |
| Single workspace 連線要跨區 | 連線範圍不允許（`WORKSPACE_NOT_ALLOWED`）：請使用者在 Agent Integration 建立或改用 All workspaces profile；不要建立新工作區冒充切換 |
| Observe 連線 | 選區是唯讀綁定：不切 GUI、不取得 writer、不會 `WORKSPACE_OCCUPIED`；`create_workspace_and_select` 不可用（`TOOL_NOT_AVAILABLE`） |
| Execute／Admin 連線 | 選區預設會把 Lantide GUI 切到該工作區（`activate_gui` 預設 true）；只有使用者明確要求不打斷畫面時才不切 |
| 切換工作區 | 沿用同一把 key，保留 Plan 版本核准與待審紀錄；進行中或待恢復的操作要先完成 |
| 切回原工作區 | 重新取得 writer，確認 Plan 版本仍有效；未變更的已核准 Plan 不必再核准 |
| `create_workspace_and_select` 的路徑無效 | `DEFAULT_FOLDER_PATH_INVALID`／`DEFAULT_FOLDER_BIND_FAILED`；目錄必須已存在、可讀、在 Admin 允許的根目錄內。若回 `cleanup_required`，先處理殘留工作區 |
| 未綁定時呼叫工作工具 | `WORKSPACE_SELECTION_REQUIRED`：先選工作區 |
| 要匯入別人的工作區 | 新工作區匯入（`import_new`）可在未綁定時完成；不要先建空工作區再選（[D05](D05-portability.md)） |

## GUI 地標

- **Agent Integration**：連線的 scope（Single／All workspaces）與 access mode 在這裡選；佔用與 recovery 也看這裡（**Disconnect session**、**Select workspace**、**Resolve conflict**）。
- Header：藍色 **External session observing**／綠色 **External agent mode enabled**；側邊欄工作區列的藍點／綠點。
- 新工作區的主資料夾：建立後可在 **Data** 側邊欄看到來源與已索引的檔案。

## 完成

- `bind`／`switch` 退出碼 `0`，回執 `status: "ok"`，`workspace_id` 等於目標。
- `resume --expect-workspace <目標>` 退出碼 `0`，回執 `workspace_id` 相符。
- `status` 的 `context_identity.binding` 為 `selected`，`workspace_selection_required` 為 `false`。
- 切區後 Plan 核准仍在：讀 Plan 的狀態仍是 `executing`（若有正在執行的 Plan）。

## 未完成

- 只做了探索讀取，沒有綁定：工作工具仍會回 `WORKSPACE_SELECTION_REQUIRED`。
- `WORKSPACE_OCCUPIED` 還沒處理就繼續呼叫工作工具。
- `switch` 回 `CLI_WORK_SWITCH_UNCERTAIN` 或 `CLI_RESULT_UNKNOWN`，本機 work 與後端可能不一致。
- 把 `focus_project` 當成選區，或把選區當成 Plan 核准。
- 用 `create_workspace_and_select` 冒充切換到既有工作區。

## 相關

- [A01 設定連線](A01-setup.md)、[A05 接續工作](A05-resume-work.md)、[A06 跨工作區快照讀取](A06-cross-workspace-snapshot-read.md)、[D04 整理](D04-organize.md)
- [身分與狀態](../concepts/identity-and-state.md)、[核准與生命週期](../concepts/approval-and-lifecycle.md)
