# C09 HTML Report

**目標**：從來源 Markdown Report 產生或修改 managed HTML Report（`NN_report.html`）。
**連線**：Execute 或 Admin（讀取：Observe）。
**工具**：[`read_artifact`](../tools/read_artifact.md)、[`load_skill`](../tools/load_skill.md)、[`read_skill_resource`](../tools/read_skill_resource.md)、[`get_html_profile_contract`](../tools/get_html_profile_contract.md)、[`get_html_report_metadata`](../tools/get_html_report_metadata.md)、[`create_html_report`](../tools/create_html_report.md)、[`begin_html_report_draft`](../tools/begin_html_report_draft.md)、[`append_html_report_draft`](../tools/append_html_report_draft.md)、[`get_html_report_draft`](../tools/get_html_report_draft.md)、[`commit_html_report_draft`](../tools/commit_html_report_draft.md)、[`get_html_live_preview`](../tools/get_html_live_preview.md)、[`read_html_text`](../tools/read_html_text.md)、[`get_html_chunk_by_id`](../tools/get_html_chunk_by_id.md)、[`patch_html_chunk_by_id`](../tools/patch_html_chunk_by_id.md)、[`insert_html_chunk`](../tools/insert_html_chunk.md)、[`delete_html_chunk`](../tools/delete_html_chunk.md)、[`get_html_styles`](../tools/get_html_styles.md)、[`patch_html_styles`](../tools/patch_html_styles.md)、[`get_html_scripts`](../tools/get_html_scripts.md)、[`patch_html_scripts`](../tools/patch_html_scripts.md)、[`validate_html_report`](../tools/validate_html_report.md)、[`announce_html_report_ready`](../tools/announce_html_report_ready.md)

## 前置條件

- 來源 Markdown Report 已完成、內容可分享；HTML 版面救不了弱的敘事。
- 已確認要做的是新建、局部修改，還是 `regenerate`。
- `file_name` 一律用來源 Markdown Report 的名字（例如 `01_report.md`），不是 `.html` 路徑。

## 流程

1. 讀來源與方法論。`layout_mode` 是 `presentation` 時改載 `lantide:html-presentation-design`。

```bash
bash ./lantide.sh call read_artifact '{"type":"report","project_id":"sales-analysis","file_name":"01_report.md"}' --work review
bash ./lantide.sh call load_skill '{"skill_id":"lantide:html-report-design"}' --work review
bash ./lantide.sh call read_skill_resource '{"skill_id":"lantide:html-report-design","relative_path":"references/design.md"}' --work review
bash ./lantide.sh call read_skill_resource '{"skill_id":"lantide:html-report-design","relative_path":"references/contract-workflow.md"}' --work review
```

2. 讀 profile contract 與既有 HTML 的 metadata。

```bash
bash ./lantide.sh call get_html_profile_contract '{"profile":"standard-chartjs"}' --work review
bash ./lantide.sh call get_html_report_metadata '{"project_id":"sales-analysis","file_name":"01_report.md"}' --work review
```

`profile` 可選 `standard`、`standard-chartjs`、`revealjs`、`offline`；需要的 head contract 逐字複製。metadata 會回 managed 狀態、`report_profile`、`spec_digest`、`request_spec`、`script_policy`（欄位以回執為準）。

3. 向使用者確認完整設定（layout／style／CDN／chart），standard 版還要在對話提出 section + chart/table outline 並等核准。設定確認不等於 outline 核准。`html_report_spec` 逐字取自 GUI 的 copy 或 metadata 的 `request_spec`；衍生欄位（`report_profile`、`spec_digest`、`request_id`）不能放進 spec，`spec_digest` 只放 `configuration_confirmation`。

4. 建立（payload 不大時）。

```bash
bash ./lantide.sh call create_html_report @create-html.json --work review --expect-workspace sales
```

`create-html.json`：

```json
{
  "project_id": "sales-analysis",
  "file_name": "01_report.md",
  "html_content": "<!doctype html>…",
  "html_report_spec": {"project_id": "sales-analysis", "source_file_name": "01_report.md", "layout_mode": "standard", "style_preset": "professional", "color_scheme": "light", "allow_cdn": true, "script_policy": "managed"},
  "configuration_confirmation": {"confirmed": true, "spec_digest": "sha256:…"},
  "operation": "create",
  "change_context": {"kind": "presentation_only", "meaning": "建立 01_report 的 HTML 呈現", "reason": "使用者要求可分享的網頁版", "basis_refs": []},
  "context_operation_key": "create-html-01-20261212"
}
```

5. 大型或腳本生成的 HTML 用 draft。

```bash
bash ./lantide.sh call begin_html_report_draft '{"project_id":"sales-analysis","file_name":"01_report.md","transfer_mode":"auto"}' --work review --expect-workspace sales
bash ./lantide.sh call get_html_report_draft '{"draft_id":"<draft_id>"}' --work review
bash ./lantide.sh call commit_html_report_draft @commit-html.json --work review --expect-workspace sales
```

`transfer_mode=auto` 回 `local_file` 時，直接把檔案寫到回執的 staging path，檢查 bytes 與 digest 後 commit；回 chunked 時改用 `append_html_report_draft`（`draft_id`、`sequence`、`content`、`content_digest`）。`commit-html.json` 要帶 `draft_id`、`expected_bytes`、`expected_digest`（`sha256:…`）、`html_report_spec`、`configuration_confirmation`、`operation`、`change_context`、`context_operation_key`。

6. 局部修改既有 HTML。

```bash
bash ./lantide.sh call get_html_live_preview '{"project_id":"sales-analysis","file_name":"01_report.md"}' --work review
bash ./lantide.sh call read_html_text '{"project_id":"sales-analysis","file_name":"01_report.md","mode":"blocks"}' --work review
bash ./lantide.sh call get_html_chunk_by_id '{"project_id":"sales-analysis","file_name":"01_report.md","text_id":"<text_id>"}' --work review
bash ./lantide.sh call patch_html_chunk_by_id @patch-chunk.json --work review --expect-workspace sales
```

`patch-chunk.json`：

```json
{"project_id": "sales-analysis", "file_name": "01_report.md", "text_id": "<text_id>", "mode": "replace", "replacements": [{"old_string": "<原字串>", "new_string": "<新字串>"}], "change_context": {"kind": "presentation_only", "meaning": "更新結論區塊的標題", "reason": "使用者要求", "basis_refs": []}, "context_operation_key": "patch-chunk-01-20261212"}
```

單點修改用 `old_string`／`new_string`；同一個 chunk 兩處以上用 `replacements` 一次送出；整塊重寫用 `mode: "full"` 加 `html_fragment`。新增段落用 `insert_html_chunk`（`ref_text_id`、`position`、`new_text_id`、`chunk_desc`、`html_fragment`）；刪除用 `delete_html_chunk`（`text_id`），Report 至少要留一個 chunk。樣式先 `get_html_styles` 再 `patch_html_styles(css_text)`。自訂腳本只在 `script_policy` 是 `custom` 時可用：先 `get_html_scripts`，再 `patch_html_scripts`（`action`、`script_id`、`expected_content_hash`、`location`、`position`、`src`、`javascript`）。

7. 收尾。

```bash
bash ./lantide.sh call validate_html_report '{"project_id":"sales-analysis","file_name":"01_report.md"}' --work review
bash ./lantide.sh call announce_html_report_ready '{"project_id":"sales-analysis","file_name":"01_report.md","summary":"HTML 報告已可審閱"}' --work review
```

`announce_html_report_ready` 只呼叫一次。

## 分支

| 情況 | 處理 |
| --- | --- |
| 使用者說「直接生成」 | 可跳過 outline 等待；設定確認仍要 |
| 改一句話 | `read_html_text` → `get_html_chunk_by_id` → `patch_html_chunk_by_id`（`mode: "replace"`） |
| 同一個 chunk 改兩處以上 | 一次 `replacements`，不要分多輪 |
| 加一段或刪一段 | `insert_html_chunk`／`delete_html_chunk` |
| 改樣式 | `get_html_styles` → `patch_html_styles` |
| 加自訂 JavaScript | `script_policy` 必須是 `custom`；建立或 commit 時要 `custom_script_acknowledgment` |
| 數字或欄位要更新 | 先查來源 Markdown Report；沒有才用 Plan 執行進度或 SQL 結果；不要猜 |
| 整份重做 | `operation: "regenerate"`，另需 `overwrite_confirmation`，並先確認既有局部修改會被覆蓋 |
| `content_warnings` | 先處理再 `announce_html_report_ready` |
| 純 CSS 變更 | 免查證據鏈 |
| metadata 顯示不是 managed | 那不是 Lantide HTML artifact；不要當成可修改的產物 |
| 要匯出成檔案 | 走 [C10](C10-delivery.md) 的 HTML 匯出 |

## GUI 地標

- Report 分頁工具列 **HTML Report**：**Generate HTML Report**、**Re-generate**、**Open Report**、**Export HTML Report**。
- **Quick Edit HTML** 與 **Open Live Preview**：手動編輯與本機預覽；patch 成功後預覽約 2 秒自動重載。
- 側邊欄的 delivery bubble：`announce_html_report_ready` 的呈現。
- **Custom Script** 黃色標記：`script_policy` 是 `custom` 時出現。

## 完成

- `create_html_report` 或 `commit_html_report_draft` 退出碼 `0`，回執 `status: "ok"`。
- `validate_html_report` 通過，`content_warnings` 已處理。
- `list_project_files` 的該 Report `has_html_report` 為 true；GUI 有同名的 `.html` sibling。
- `announce_html_report_ready` 已呼叫一次。

## 未完成

- 只有聊天裡的 HTML，或只寫了本機檔案。
- 直接改檔案系統裡的 artifact，或用了 `file://` 連結。
- 設定或 outline 沒有取得使用者確認。
- `regenerate` 沒有另外的覆寫同意。

## 相關

- [產物與介面](../concepts/artifacts-and-surfaces.md)、[GUI 地標](../concepts/gui-landmarks.md)
- [C05 結案 Report](C05-closeout-report.md)、[C07 Report 的四種修訂](C07-report-revisions.md)、[C10 交付](C10-delivery.md)
