# D04 整理

**目標**：決定工作區、專案與 focus 該怎麼擺，並在需要時建立、改名或設定顯示別名——先讀再決策，沿用優先。
**連線**：讀 Observe 以上；變更 Execute 或 Admin。
**工具**：[`list_projects`](../tools/list_projects.md)、[`list_project_files`](../tools/list_project_files.md)、[`create_project`](../tools/create_project.md)、[`focus_project`](../tools/focus_project.md)、[`rename_md_alias`](../tools/rename_md_alias.md)、[`admin_list_workspaces`](../tools/admin_list_workspaces.md)、[`admin_create_workspace`](../tools/admin_create_workspace.md)、[`admin_rename_workspace`](../tools/admin_rename_workspace.md)、[`admin_rename_project`](../tools/admin_rename_project.md)

## 前置條件

- 已綁定 work；先讀目前狀態再談整理。
- 任何會改變結構的 Admin 變更，先在對話向使用者說明決策並取得同意。
- 知道四個單位的差別：工作區是資料／連線／安全邊界；專案是可持續追蹤的分析議題；focus 是導覽上下文；Plan 是正式執行契約。

## 流程

1. 讀現況：目前 context、專案清單、檔案清單；需要時讀 artifact 正文。

   ```bash
   bash ./lantide.sh status --work review
   bash ./lantide.sh call list_projects --work review
   bash ./lantide.sh call list_project_files '{"project_id":"sales-analysis"}' --work review
   ```

2. 依決策表判斷，並先告訴使用者結論與理由：

   | 單位 | 沿用 | 建立／設定 | 不要 |
   | --- | --- | --- | --- |
   | 工作區 | 目前邊界已能安全完成工作 | 使用者明確要求，或資料／連線／安全邊界不同 | 因為新對話、閒置或想整齊而新建 |
   | 專案 | 同一業務問題的追問、修訂、新角度 | 使用者要 durable 的 Plan／Report，且沒有既有專案代表這個問題 | 一次性探索 |
   | focus | — | 要讀寫該專案的 durable artifact，或使用者要在 GUI 看它 | 當成選工作區或權限 |
   | Plan | — | 需要可審閱範圍、正式證據或可追溯 Report | 當成每次探索的容器 |

3. 需要新專案時（`create_project` 是結構事實，仍要穩定的 `context_operation_key`）：

   ```bash
   bash ./lantide.sh call create_project '{"name":"活動復盤 2026-12","context_operation_key":"project-2026-12-12-01"}' --work review
   ```

4. 需要時才設 focus：

   ```bash
   bash ./lantide.sh call focus_project '{"project_id":"sales-analysis"}' --work review
   ```

5. 設定或清除顯示別名（只改顯示名，不改檔名、不改內容）：

   ```bash
   bash ./lantide.sh call rename_md_alias '{"artifact_ref":{"project_id":"sales-analysis","file_name":"01_report.md"},"alias":"12 月活動復盤","change_context":{"kind":"presentation_only","meaning":"…","reason":"…","basis_refs":[]},"context_operation_key":"alias-2026-12-12-01"}' --work review
   ```

6. 工作區層級的變更。`admin_create_workspace` **不會**切換目前 session；要建立並直接綁定用 [A03](A03-locate-and-switch-workspace.md) 的 `create_workspace_and_select`。

   ```bash
   bash ./lantide.sh call admin_list_workspaces --work review
   bash ./lantide.sh call admin_create_workspace '{"target_workspace_name":"finance-2026","idempotency_key":"ws-2026-12-12-01"}' --work review
   bash ./lantide.sh call admin_rename_workspace '{"old_name":"finance","new_name":"finance-2026","idempotency_key":"ws-rename-2026-12-12-01"}' --work review
   bash ./lantide.sh call admin_rename_project '{"project_id":"sales-analysis","expected_name":"活動分析","new_name":"活動復盤","idempotency_key":"proj-rename-2026-12-12-01"}' --work review
   ```

## 分支

| 情況 | 處理 |
| --- | --- |
| 新對話、暫時沒有活動 | 沿用目前工作區與專案；不要新建 |
| 同一業務問題的追問 | 沿用既有專案 |
| 一次性探索 | 不建立專案 |
| 使用者要另一個**既有**工作區，但連線是 Single workspace | 請使用者到 **Agent Integration** 建立或改用 All workspaces profile；不要建立新工作區冒充切換 |
| 要改的是目前綁定的工作區名 | `admin_rename_workspace` 一律拒絕；先切到別的工作區，或請使用者在 GUI 改名 |
| `expected_name` 不符 | 專案名稱已變；先 `list_projects` 取目前名稱再送 |
| Execute 連線 | 回 `status: "pending_approval"` 與 `review_id`（退出碼 `2`）：請使用者在頂端 **Pending Admin approvals** 核准；不要重送，也不要另外送 `request_gui_review` |
| Admin 連線 | 先在對話確認意圖；讀 `ADMIN_OPERATION_WARNING`、保留 audit id |
| Project changes = Block | `create_project`、`rename_md_alias` 等產物寫入回 `PROJECT_WRITE_BLOCKED`；請使用者切回 **Allow** 後重試 |
| 改名之後 | 舊的拖入 token 與別名都失效；需要新的 token |
| 要刪除專案 | 沒有對應的外部工具；交接 GUI。刪除後該專案底下所有資產的目前狀態都失效 |

## GUI 地標

- 側邊欄的工作區與專案清單：整理後的實際樣子。
- Plan／Report 分頁標題：顯示別名。
- 頂端 **Pending Admin approvals**（Execute 連線）：Approve／Reject／Approve all。
- 右側 **External MCP Activity**：建立、改名的活動紀錄。
- **Agent Integration**：需要不同連線範圍時在這裡處理。

## 完成

- `create_project` 回 `status: "ok"`；`list_projects` 出現新的 `project_id`。
- `focus_project` 後，`status` 的 `focus` 指向該專案。
- `rename_md_alias` 回執含 `display_alias`；`list_project_files` 的 `file_name` 不變。
- Admin 模式：回執含 `ADMIN_OPERATION_WARNING` 與 audit id。Execute 模式：使用者核准後，`get_gui_review` 顯示該請求已套用。

## 未完成

- 退出碼 `2` 的請求還沒被核准，就說已建立或已改名。
- 沒有先讀現況、也沒有向使用者說明，就大量建立或重組。
- 把 `focus_project` 說成選了工作區或取得權限。
- 改名後仍用舊的 token 或舊別名定位檔案。
- 刪除專案後仍引用它底下的資產。

## 相關

- [產物與介面](../concepts/artifacts-and-surfaces.md)、[核准與生命週期](../concepts/approval-and-lifecycle.md)、[GUI 地標](../concepts/gui-landmarks.md)
- [A03 定位與切換工作區](A03-locate-and-switch-workspace.md)、[D01 知識](D01-knowledge.md)、[D06 審閱與活動](D06-reviews-and-activity.md)
- [SKILL.md](../SKILL.md)
