# 產物與介面

## 產物種類

| 產物 | 檔名 | 性質 | 寫入工具 |
| --- | --- | --- | --- |
| Plan | `NN_plan.md` | 正式分析契約 | `add_plan`、`patch_plan`、`update_plan` |
| Markdown Report | `NN_report.md` | 已核准 Plan 的結案敘事 | `add_report`（結案）、`patch_report`、`update_report` |
| Managed HTML Report | `NN_report.html` | 同名 Markdown 的呈現 sibling | `create_html_report`、HTML chunk／style／script 工具 |
| Reference | `ref_*.md` | 專案內的權威文件 | `add_reference`、`patch_reference`、`save_external_ref` |
| SQL 分頁 | persist tab（`tab_id`） | 可重用、可審閱的腳本 | `create_sql_tab`、`edit_sql_tab` |
| 快取表 | cache（tab 標題或 `agent_qr_*`） | 物化的查詢結果 | `run_query`／`run_sql_tab`／`source_run_sql_tab` 的副產物 |

外來的 `.html` 檔不是 Lantide 產物：不要用 `add_report` 貼成 `html_content`，也不要當成 managed HTML。

## 讀與開啟

- `list_project_files(project_id)`：每筆有 `file_type`、`suggested_read_tool`、`is_archived`；Report 會多 `has_html_report`、`has_external_delivery`。
- `read_artifact(type, project_id, file_name, mode, cursor, section, max_chars)`：`type` 必須是 `plan`、`report`、`reference`，要和檔案種類相符；用錯會回 `WRONG_TOOL` 與 `suggested_tool`。`ref_*.md` 不能用 `type=plan`。
- `mode`：`outline`、`chunk`（預設）、`section`、`full`；Plan 另有 `execution_summary`、`execution_steps`。分頁要跟 `next_cursor` 讀到 `truncated=false`。
- `open_artifact(type, project_id, file_name)`：在 GUI 開分頁。`open_plan`／`open_report` 仍可呼叫。
- 專用的 `read_plan`／`read_report`／`read_reference` 仍可用（長尾能力）。
- 專用的開啟工具 [`open_plan`](../tools/open_plan.md)／[`open_report`](../tools/open_report.md) 也仍可呼叫，參數是 `project_id` 與 `file_name`。

`file_name` 可以是 canonical 名（`01_plan.md`）、stem（`01_plan`）或顯示別名。`rename_md_alias` 只改顯示名，不改實體檔名、不改內容；它需要 `artifact_ref`、`alias`、`change_context`、`context_operation_key`。

## Markdown 與 HTML

- HTML 的 `file_name` 一律用**來源 Markdown Report 的名字**（例如 `18_report.md`），不是 `.html` 路徑。
- HTML 有獨立版本：改 HTML 不會更新 Markdown，也不會更新它的核准。
- 數字與欄位以來源 Markdown Report 為準；Markdown 沒有才退而用 Plan 執行進度或 SQL 結果；不要猜。
- CSS 可以把限制藏起來、script 可以改計算：`presentation_only` 是宣告，不是已驗證的正確性。

## SQL 分頁與快取

| 動作 | 工具 |
| --- | --- |
| 列出分頁 | `list_sql_tab(project_id, include_sql_preview, limit)` |
| 讀分頁（含 SQL、lineage） | `open_sql_tab(tab_id, include_lineage, gui_bring_front)` |
| 建立／修改 | `create_sql_tab(name, content, project_id, label)`、`edit_sql_tab(tab_id, content, label, tab_name, action, confirmation_id)` |
| 執行 | `run_sql_tab(tab_id)` |
| 重建上游依賴鏈 | `source_run_sql_tab(tab_id)` |
| 讀最新結果 | `sql_tab_result(tab_id, limit)` |
| 讀快取來源 SQL | `get_cache_source(tab_id \| cache_name \| result_id)`（三選一） |

- 分頁內容必須是**單一 SQL 敘述**；多敘述執行會失敗。
- `open_sql_tab` 預設在背景開啟，不搶使用者的編輯器；只有要讓使用者看時才 `gui_bring_front=true`。
- `edit_sql_tab` 的結構影響會先暫存：先看 impact，再用只有 `tab_id` 與 `confirmation_id` 的呼叫套用。
- `run_sql_tab` 會物化出以分頁標題為名的快取表，其他 SQL 用 `FROM` 引用。普通 Run 用目前輸入與快取，**不等於重建上游**；要依賴鏈重建就用 Source Run，並檢查實際節點結果。
- `persist_sql_tab` 與 `cached_table` 可能是同一個 `tab_id` 的兩個拖曳面（管線視圖與釘住的結果視圖），不是重複鍵。

## 查詢結果

`run_query` 回傳 `result_id`、最多 200 筆預覽列，以及條件性的 `cached_table_name`。`query_result(result_id)` 讀回摘要、預覽與 `sql`；省略 `result_id` 讀最新一筆。`list_query_steps(limit, include_sql)` 列出這段對話的近期步驟。

## 交付

| 目標 | 流程 |
| --- | --- |
| 本機檔案（查詢結果） | `stage_result_export` → `get_staged_result_export`（到 `state=ready`）→ `save_staged_result_export` |
| 本機檔案（HTML Report） | `stage_html_report_export` → `get_staged_html_export` → `save_staged_html_export` |
| 外部位置指標（P4、KM、URL） | `link_external_delivery`／`update_external_delivery`／`unlink_external_delivery` |

存檔只接受 `export_id`，目的地在 stage 時就固定，Agent 不能在存檔時換路徑。外部交付指標只是 metadata，不會開啟或驗證該位置。

## 文件內的連結與視覺

- 成功的 SQL／文件工具回傳的 `artifact_url` 用標準 Markdown 連結、搭配可讀標籤；不要自己拼機器路徑。
- SQL 連結開的是**目前腳本**，不是釘住的歷史執行。
- Plan／Report／Reference 支援 Mermaid 與 managed image（含 SVG）；視覺是選用，沒有配額。
- 刪除專案會讓它底下所有資產的目前狀態失效。
