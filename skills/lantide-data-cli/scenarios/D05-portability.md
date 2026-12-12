# D05 可攜性

**目標**：把整個 Workspace 打包成 `.lantide.zip` 帶走，或把別人的 bundle 匯入成新工作區／更新既有工作區。
**連線**：Execute 或 Admin。匯入成新工作區（`import_new`）可在未綁定時完成。
**工具**：[`prepare_workspace_export`](../tools/prepare_workspace_export.md)、[`start_workspace_export`](../tools/start_workspace_export.md)、[`get_workspace_export`](../tools/get_workspace_export.md)、[`save_workspace_export`](../tools/save_workspace_export.md)、[`cancel_workspace_export`](../tools/cancel_workspace_export.md)、[`archive_workspace_export`](../tools/archive_workspace_export.md)、[`prepare_workspace_import`](../tools/prepare_workspace_import.md)、[`plan_workspace_import`](../tools/plan_workspace_import.md)、[`get_workspace_import`](../tools/get_workspace_import.md)、[`apply_workspace_import`](../tools/apply_workspace_import.md)、[`cancel_workspace_import`](../tools/cancel_workspace_import.md)

## 前置條件

- 先 `load_skill` `lantide:workspace-portability`，讀它的流程說明。
- 匯出：work 已綁定要匯出的工作區；使用者已確認**完整的絕對 `.lantide.zip` 目的地**，以及是否取代既有檔案。
- 匯入：來源是 Lantide 授權的 bundle（`source_request_id`），或 Admin 連線提供的本機路徑；加密 bundle 不接受。

## 流程

### 匯出 Workspace

1. 準備。目的地在這一步就固定，之後不能改。`options` 沒指定的項目，預設會包含本機資料夾檔案、實體資料、MCP cache 與 agent query ledger；要排除就明確設為 `false`（以 `describe` 與回執為準）。

   ```bash
   bash ./lantide.sh call load_skill '{"skill_id":"lantide:workspace-portability"}' --work review
   bash ./lantide.sh call prepare_workspace_export '{"suggested_destination":"D:\\backup\\sales.lantide.zip","options":{"include_mcp_cache":false},"idempotency_key":"ws-export-2026-12-12-01"}' --work review
   ```

2. 開始複製與打包，再輪詢到 `state` 為 `ready`（有界退避，不要密集重打）。

   ```bash
   bash ./lantide.sh call start_workspace_export '{"export_id":"<export_id>","idempotency_key":"ws-export-start-2026-12-12-01"}' --work review
   bash ./lantide.sh call get_workspace_export '{"export_id":"<export_id>","include_warnings":true}' --work review
   ```

3. 存檔到已固定的目的地。存檔只接受 `export_id`。

   ```bash
   bash ./lantide.sh call save_workspace_export '{"export_id":"<export_id>","idempotency_key":"ws-export-save-2026-12-12-01"}' --work review
   ```

### 匯入

1. 匯入成新工作區時，用一個**尚未綁定**的 `--work` 名稱；未綁定的 `prepare_workspace_import` 必須明確帶 `action: "import_new"` 與穩定的 `idempotency_key`。不要先建空工作區再選。

   ```bash
   bash ./lantide.sh call prepare_workspace_import '{"action":"import_new","source_request_id":"<Lantide 授權的 id>","idempotency_key":"ws-import-2026-12-12-01"}' --work imported
   ```

2. 看 `relations`，選一個安全關係，凍結計畫；`get_workspace_import` 取 `plan_digest`。

   ```bash
   bash ./lantide.sh call plan_workspace_import '{"import_id":"<import_id>","action":"import_new","target_workspace_name":"sales-copy"}' --work imported
   bash ./lantide.sh call get_workspace_import '{"import_id":"<import_id>"}' --work imported
   ```

3. 套用凍結的計畫，再讀回最終狀態。

   ```bash
   bash ./lantide.sh call apply_workspace_import '{"import_id":"<import_id>","plan_digest":"<get_workspace_import 回的 plan_digest>","idempotency_key":"ws-import-apply-2026-12-12-01"}' --work imported
   bash ./lantide.sh call get_workspace_import '{"import_id":"<import_id>"}' --work imported
   ```

## 分支

| 情況 | 處理 |
| --- | --- |
| 使用者要匯出的是 **Project** | 說明 Project 是「分析脈絡與結果」的單位，外部 managed 流程目前以 Workspace 為單位；交接 GUI。不要用 Workspace 匯出代替，即使專案是空的或沒有對應工具 |
| 目的地已存在 | 預設保護；只有使用者明確選擇整包取代，才在 prepare 時帶 `overwrite: true`；存檔階段不能改 |
| 實體資料超過 200 MiB | Execute：`state` 變 `awaiting_large_confirmation`，需要額外 GUI 確認。Admin：使用者確認後帶 `large_confirmation_digest`（目前 file set digest，欄位以回執為準） |
| `state` 還是 `prepared`／`staging` | 繼續輪詢；ready 之前不送審、不存檔 |
| 匯出失敗或卡住 | 先 `get_workspace_export` 帶 `recheck: true`；再決定 `cancel_workspace_export` 或 `archive_workspace_export`（封存會保留 staging 與目的地檔案） |
| 要更新既有工作區 | 先綁定該工作區；依 `relations` 選 `update_exact`、`restore_exact`、`downgrade_exact`、`apply_fork_to_parent`、`replace_fork_from_source` 或 `equal_noop` |
| `relations` 分歧 | 失敗關閉；不要硬選一個 action |
| Admin 要用本機路徑 | `admin_bundle_path`、`admin_load_dir`；`admin_additional_folders_destination` 只有使用者指定既有自訂基底目錄時才帶，否則 Additional Folders 會還原到授權位置內的 `additional/<alias>` |
| Execute 連線的存檔或套用 | 回 `pending_approval`（退出碼 `2`）：請使用者在 GUI 核准，之後用 `get_workspace_export`／`get_workspace_import` 確認 |
| Admin 連線 | 先在對話確認意圖；讀 `ADMIN_OPERATION_WARNING`、保留 audit id |
| 只想帶分析結果 | 在 `options` 明確關掉實體資料等項目，並告訴使用者排除了什麼 |
| 放棄匯入 | `cancel_workspace_import`（限 prepared、planned、failed） |

## GUI 地標

- 頂端 **Pending Admin approvals**（Execute 連線）：大型匯出確認、存檔與套用的核准。
- 右側 **Save History**：managed 存檔的狀態與目的地。
- 側邊欄工作區清單：匯入完成後出現的新工作區。
- **Agent Integration**：需要不同連線範圍時處理。

## 完成

- 匯出：`get_workspace_export` 的 `state` 到 `ready`；`save_workspace_export` 之後 `state` 為 `saved`，且目的地檔案就在使用者確認的路徑上。
- 匯入：`apply_workspace_import` 回 `status: "ok"`；`get_workspace_import` 的 `state` 為 `applied`；`status` 的 `workspace_id` 是新工作區，且 CLI 已把這個 `--work` 存成已綁定。
- Execute 連線：上述狀態在使用者核准之後才改變。

## 未完成

- `state` 還在 `prepared`、`awaiting_large_confirmation` 或 `staging` 就送審或存檔。
- 退出碼 `2` 的請求尚未核准，就說已存檔或已套用。
- 用 Workspace 匯出代替 Project 匯出。
- 先建空工作區再選，或在匯入未完成時宣稱已有可用的工作區。
- `plan_digest` 與凍結計畫不符仍嘗試套用。
- 沒告訴使用者 `options` 排除了哪些內容。

## 相關

- [身分與狀態](../concepts/identity-and-state.md)、[核准與生命週期](../concepts/approval-and-lifecycle.md)、[退出碼與錯誤](../concepts/exit-codes-and-errors.md)
- [A03 定位與切換工作區](A03-locate-and-switch-workspace.md)、[A05 接續工作](A05-resume-work.md)、[C10 交付](C10-delivery.md)
- [SKILL.md](../SKILL.md)
