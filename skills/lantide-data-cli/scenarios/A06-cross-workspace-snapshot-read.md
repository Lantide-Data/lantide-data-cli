# A06 跨工作區快照讀取

**目標**：在不改變目前綁定、不切 GUI、不動 Plan 核准的情況下，讀另一個工作區的快照安全產物。
**連線**：All workspaces，且已綁定一份工作（`--in` 需要已保存的 work）。
**工具**：[`invoke_read_capability`](../tools/invoke_read_capability.md)（CLI 自動選用，呼叫時仍寫目標工具名）；可跨區的能力見下方清單，實際以 `describe` 為準。

## 前置條件

- 已完成 [A01](A01-setup.md) 與 [A03](A03-locate-and-switch-workspace.md)；`status --work review` 的 `work` 非 `null`、`workspace_id` 為 `sales`。
- 目標工作區與目前工作區不同。
- 目標能力在 descriptor 的 `workspace_read_scope` 為 `cross_workspace_snapshot`，且 `direct_only` 為 `false`。

## 流程

1. 確認能力可跨區：

   ```bash
   bash ./lantide.sh describe read_artifact --work review
   ```

   看 `capability.workspace_read_scope` 與 `capability.direct_only`。Admin 目錄中標為 `cross_workspace_snapshot` 的有：`list_projects`、`list_project_files`、`list_sql_tab`、`read_artifact`、`read_plan`、`read_report`、`read_reference`、`read_artifact_evidence_chain`、`list_external_deliveries`、`get_html_report_metadata`、`read_html_text`、`get_html_chunk_by_id`、`get_html_styles`。

2. 找目標的專案與檔案（這兩步本身也是快照讀取）：

   ```bash
   bash ./lantide.sh call list_projects --work review --in finance
   bash ./lantide.sh call list_project_files '{"project_id":"finance-analysis"}' --work review --in finance
   ```

3. 讀目標產物。參數只放目標工具的輸入；`target_workspace_id` 與 `expected_source` 由 `--in`、`--snapshot`、`--source-workspace-id` 帶入：

   ```bash
   bash ./lantide.sh call read_artifact '{"type":"report","project_id":"finance-analysis","file_name":"01_report.md"}' --work review --in finance
   ```

4. 要核對來源身分時，加上先前快照讀取回執裡的 `source.snapshot_id` 與 `source.workspace_id`：

   ```bash
   bash ./lantide.sh call read_artifact '{"type":"report","project_id":"finance-analysis","file_name":"01_report.md"}' --work review --in finance --snapshot <snapshot_id> --source-workspace-id <workspace_id>
   ```

   兩者都只是核對；提供哪一個就核對哪一個。文件的 `content_digest` 不能當成 snapshot ID。

5. 讀回執：
   - `cross_workspace_read: true`、`read_request_id`。
   - `binding.bound_workspace_id`（仍是 `sales`）與 `binding.unchanged: true`。
   - `source`：`workspace_name`、`workspace_id`、`snapshot_id`、`content_digest`、`observed_at`。
   - `capability`：`capability_id`、`tool_name`。
   - `result`：目標工具的回執（例如 `read_artifact` 的 `content`、`content_digest`、`truncated`）。

6. 讀完後再 `status` 一次，確認綁定沒有變。

## 分支

| 情況 | 處理 |
| --- | --- |
| 沒有已保存的 work | `CLI_WORK_MISSING`（退出碼 3）：先 `bind` |
| `--in` 等於目前工作區 | `CLI_CROSS_WORKSPACE_UNAVAILABLE`（退出碼 4）：直接呼叫即可 |
| 能力不是 `cross_workspace_snapshot`，或 `direct_only` 為 `true` | `CLI_CROSS_WORKSPACE_UNAVAILABLE`：這個能力不能跨區；改用 `switch`（[A03](A03-locate-and-switch-workspace.md)） |
| 帶了 `--snapshot` 或 `--source-workspace-id` 卻沒有 `--in` | `CLI_USAGE` |
| 連線不是 multi-workspace | `CROSS_WORKSPACE_READ_NOT_AVAILABLE` |
| 目標工作區不存在 | `CROSS_WORKSPACE_TARGET_NOT_FOUND` |
| 來源身分不符 | `SOURCE_SNAPSHOT_MISMATCH`，回 `source`：目標已變更；重新讀一次並改用新的 `snapshot_id` |
| 讀取期間目標改變 | `SOURCE_CHANGED_DURING_READ`，回 `source_before`／`source_after`：重試 |
| 能力未獲准跨區 | `CROSS_WORKSPACE_READ_FORBIDDEN` |
| 需要即時查詢、schema、來源清單、GUI 開啟、寫入或待處理的操作 | 快照讀取不允許；用 `switch` |
| 多次呼叫 | 每次各自核對來源；多次呼叫不保證形成同一個 transactional snapshot。需要一致的多筆讀取就 `switch` |
| 錯誤回執 | 都帶 `binding_unchanged: true`：目前的寫入端綁定沒有被改動 |

## GUI 地標

`--in` 不切換 Lantide GUI：側邊欄與分頁仍停在原本的工作區。使用者若要親自看目標工作區的內容，要自己在 GUI 切換工作區，或由 Agent 走 [A03](A03-locate-and-switch-workspace.md) 的 `switch`。

## 完成

- 退出碼 `0`，回執 `cross_workspace_read` 為 `true`，`binding.unchanged` 為 `true`，`result.status` 為 `"ok"`。
- `status` 的 `workspace_id` 仍是原本的工作區。
- 分頁讀取已跟 `result` 的 `next_cursor` 讀到 `truncated: false`。

## 未完成

- 目標工作區被切換，或 `binding.unchanged` 為 `false`。
- 回 `SOURCE_SNAPSHOT_MISMATCH`／`SOURCE_CHANGED_DURING_READ` 卻仍引用讀到的內容。
- `result` 內是錯誤，卻把它當成讀到的資料。
- 把快照讀到的內容當成可以寫入、執行或核准的依據。

## 相關

- [A03 定位與切換工作區](A03-locate-and-switch-workspace.md)、[A04 解讀拖入的物件](A04-dropped-object.md)、[C06 證據鏈](C06-evidence-lineage.md)
- [能力與路由](../concepts/capabilities-and-routing.md)、[退出碼與錯誤](../concepts/exit-codes-and-errors.md)
