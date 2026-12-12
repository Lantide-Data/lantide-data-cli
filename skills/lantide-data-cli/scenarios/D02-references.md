# D02 Reference

**目標**：讀專案裡的 Reference（權威文件、對照表、來源文件），或依來源用正確的工具建立／修改一份。
**連線**：讀 Observe 以上；寫入 Execute 或 Admin（以 `local_path` 匯入本機檔案僅 Admin）。
**工具**：[`read_artifact`](../tools/read_artifact.md)、[`read_reference`](../tools/read_reference.md)、[`read_reference_source`](../tools/read_reference_source.md)、[`add_reference`](../tools/add_reference.md)、[`patch_reference`](../tools/patch_reference.md)、[`prepare_external_ref`](../tools/prepare_external_ref.md)、[`get_external_ref_import`](../tools/get_external_ref_import.md)、[`save_external_ref`](../tools/save_external_ref.md)

## 前置條件

- 已綁定 work，且知道目標專案；不確定檔名時先 `list_project_files`。
- 先依來源載入**一個** Skill：對話／分析整理出的原生 Reference 用 `lantide:reference-authoring`；真實本機文件用 `lantide:load-external-ref`。不要預設兩個都載。
- 匯入需要一份已獲授權的來源：Admin 可給絕對路徑；其他連線要有 Lantide 建立的 `source_request_id`。

## 流程

1. 找 Reference，並讀到最後一頁。`read_artifact` 的 `type` 必須是 `reference`；用 `mode` 分段，跟 `next_cursor` 讀到 `truncated=false`。

   ```bash
   bash ./lantide.sh call list_project_files '{"project_id":"sales-analysis"}' --work review
   bash ./lantide.sh call read_artifact '{"type":"reference","project_id":"sales-analysis","file_name":"ref_01.md","mode":"outline"}' --work review
   bash ./lantide.sh call read_reference '{"project_id":"sales-analysis","file_name":"ref_01.md","mode":"chunk"}' --work review
   ```

2. 匯入而來的 Reference 還留著來源快照。先從 `read_reference` 的 `source.selector_kinds`／`source.selectors` 取得可用的 selector，不要猜 kind；`truncated` 為 true 時用 `cursor` 續讀。

   ```bash
   bash ./lantide.sh call read_reference_source '{"project_id":"sales-analysis","file_name":"ref_01.md","selector":{"kind":"page","value":"3"},"max_chars":8000}' --work review
   ```

3. 原生 Reference：一次寫入正文、顯示別名與必填的 Intro。

   ```bash
   bash ./lantide.sh call load_skill '{"skill_id":"lantide:reference-authoring"}' --work review
   ```

   ```json
   {
     "project_id": "sales-analysis",
     "display_alias": "活動口徑對照",
     "markdown_content": "<完整 Markdown 正文>",
     "intro": { "purpose": "…", "when_to_read": "…", "notes": "…" },
     "idempotency_key": "ref-2026-12-12-01",
     "change_context": { "kind": "analysis_change", "meaning": "…", "reason": "…", "basis_refs": [] },
     "context_operation_key": "ref-2026-12-12-01"
   }
   ```

   ```bash
   bash ./lantide.sh call add_reference @reference.json --work review
   ```

4. 小幅修改既有 Reference：先讀目前內容，`old_text` 逐位元組相同。

   ```bash
   bash ./lantide.sh call patch_reference '{"project_id":"sales-analysis","file_name":"ref_01.md","edits":[{"old_text":"<目前內容中的原字串>","new_text":"<新字串>"}],"change_context":{"kind":"analysis_change","meaning":"…","reason":"…","basis_refs":[]},"context_operation_key":"ref-patch-2026-12-12-01"}' --work review
   ```

5. 匯入真實文件：staging → 檢查 → 存檔。`prepare_external_ref` 只啟動本機 staged parse，不會改動專案。

   ```bash
   bash ./lantide.sh call prepare_external_ref '{"project_id":"sales-analysis","local_path":"D:\\docs\\活動設計.xlsx","idempotency_key":"ref-import-2026-12-12-01"}' --work review
   bash ./lantide.sh call get_external_ref_import '{"import_id":"<import_id>","view":"status"}' --work review
   bash ./lantide.sh call get_external_ref_import '{"import_id":"<import_id>","view":"warnings"}' --work review
   ```

6. 存檔成 Reference bundle，再讀回確認。

   ```bash
   bash ./lantide.sh call save_external_ref '{"import_id":"<import_id>","project_id":"sales-analysis","target":{"mode":"create"},"display_alias":"活動設計","intro":{"purpose":"…","when_to_read":"…"},"source_retention":"auto","idempotency_key":"ref-save-2026-12-12-01","change_context":{"kind":"analysis_change","meaning":"…","reason":"…","basis_refs":[]},"context_operation_key":"ref-save-2026-12-12-01"}' --work review
   bash ./lantide.sh call read_artifact '{"type":"reference","project_id":"sales-analysis","file_name":"<回執的 file_name>"}' --work review
   ```

## 分支

| 情況 | 處理 |
| --- | --- |
| 內容來自對話或分析 | `add_reference`；`intro` 的 `purpose` 與 `when_to_read` 必填 |
| 內容來自真實本機檔案 | `prepare_external_ref` → `get_external_ref_import` → `save_external_ref`；不要用 `add_reference` 偽裝成匯入來源 |
| 非 Admin 連線要匯入 | `local_path` 僅 Admin；請使用者在 Lantide 授權一個檔案，取得 `source_request_id` 再帶入 |
| staging 完成但還沒存 | parse-ready 不等於已保存；先看 `view=status` 與 `view=warnings` |
| 要替換既有 Reference | `target.mode="replace_if_unchanged"` 並帶 `file_name` 與 `expected_content_hash`；雜湊不符就會失敗，不要硬覆蓋 |
| 只改幾個對照值 | `patch_reference`；先讀再改，不建立新檔 |
| `read_reference` 沒有圖片 | 它只回 Markdown；要看圖，請使用者在 Reference Visual 編輯器右鍵 **Copy image** 貼進對話 |
| Reference 的定義改了 | 可能需要重讀依賴它的分析；只依明確 lineage（[C06](C06-evidence-lineage.md)），不要自動作廢所有結論 |
| Project changes = Block | 寫入回 `PROJECT_WRITE_BLOCKED`；請使用者把開關切回 **Allow** 後重試同一操作 |

## GUI 地標

- 專案側邊欄：Reference 檔與它的顯示別名。
- Reference 的 Visual 編輯器：右鍵 **Copy image**。
- 右側 **External MCP Activity**：建立、替換或修改 Reference 的活動卡（含 `change_context` 的 meaning／reason，未確認）。

## 完成

- `read_artifact(type="reference")` 或 `read_reference` 讀到 `truncated=false`，退出碼 `0`。
- `add_reference`／`save_external_ref` 回 `status: "ok"`；`list_project_files` 出現該 `ref_*.md`，且讀回的正文與送出的內容一致。
- `patch_reference` 後讀回：舊字串不存在、新字串存在，其餘內容未變。
- 匯入的 Reference 可用 `read_reference_source` 讀到來源快照的對應 selector。

## 未完成

- 只到 staging（`get_external_ref_import` 還沒 ready 或有未處理的 warnings）就說 Reference 已建立。
- 沒讀到 `truncated=false` 就下結論。
- 用 `add_reference` 蓋掉真實文件來源，讓 provenance 不實。
- `save_external_ref` 失敗後改用其他工具硬寫同一份文件。
- 把 Reference 的內容當成「目前資料一定如此」：它是權威文件，事實是否仍成立要對照即時查詢。

## 相關

- [知識分層](../concepts/knowledge-layers.md)、[產物與介面](../concepts/artifacts-and-surfaces.md)
- [D01 知識](D01-knowledge.md)、[D03 工作筆記與 Skill](D03-work-notes-and-skills.md)、[D04 整理](D04-organize.md)、[C06 證據鏈](C06-evidence-lineage.md)
- [SKILL.md](../SKILL.md)
