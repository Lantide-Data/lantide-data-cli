# 知識分層

Lantide 把「記下來的東西」分成五層，各有各的壽命、權威與寫法。放錯層不會被系統擋下，但會讓後來的人把未確認的話當成事實。

| 層 | 內容 | 壽命與權威 | 讀 | 寫 |
| --- | --- | --- | --- | --- |
| User Knowledge | 跨工作區的穩定偏好與事實 | 已核准、全域 | `read_applicable_knowledge(scope="user")` | `admin_patch_knowledge(scope="user")` |
| Project Knowledge | 簡短的已核准專案事實與索引 | 已核准、限該專案 | `read_applicable_knowledge(scope="project")` | `admin_patch_knowledge(scope="project", target_ref=<project_id>)` |
| Reference | 較大的權威、對照表、來源文件 | 專案內的正式文件 | `read_artifact(type="reference")`、`read_reference` | `add_reference`、`patch_reference`、`save_external_ref` |
| Skill | 可重用的方法與程序 | 共用方法論 | `list_skills`、`load_skill`、`read_skill_resource` | Skill 編寫走 GUI 交接 |
| 工作筆記 | 進展、發現、阻礙、交接 | **未確認**，不是核准也不是證據 | `read_workspace_manifest`、`list_analysis_notes`、`read_analysis_note` | `record_analysis_note` |

沒有獨立的「table document」層；一張表的說明就是一份 Reference。

## 讀已核准知識

1. `status`（`get_analysis_context`）看 `knowledge` 的 metadata：是否啟用、digest、scope。
2. digest 或 scope 是新的、目前 context 沒有，就呼叫 `read_applicable_knowledge`。metadata 不是內容。
3. `scope="project"` 只讀**目前 focus 的專案**；先 `focus_project` 到明確的專案，不要把任意 `project_id` 塞給它。
4. 第一頁若是目錄，用 `catalogs=[…]` 帶入精確的父標籤再讀一次；不要從標籤或筆數推論規則，覆蓋不全要明說。

待核准的建議（queued）不在讀取範圍內。

## 寫知識

`admin_patch_knowledge` 是**整份替換**：

1. 先 `admin_read_knowledge(scope, target_ref)`，拿 `content_hash` 與 `format_contract`。
2. 以回傳的文件為模板，保留標頭、metadata、Rules／Info 區段與清單版面，只做必要修改。
3. 帶 `expected_hash` 與 `patch.content` 呼叫 `admin_patch_knowledge`；雜湊不符就重讀，不要硬寫。

**`scope="user"` 是跨工作區的全域知識。** 使用者要求「在這個工作區記一筆」時，筆記屬於該工作區既有專案的 Project Knowledge 或 Reference；沒有合適專案而使用者要 durable 筆記，就建立一個筆記專案。不要把工作區筆記寫進全域知識。

## Reference

| 來源 | 工具 | 備註 |
| --- | --- | --- |
| 對話或分析整理出的原生 Reference | `add_reference(project_id, display_alias, markdown_content, intro, idempotency_key, …)` | `intro` 必填 `purpose` 與 `when_to_read`；canonical `ref_N` 由 Lantide 配置 |
| 小幅修改既有 Reference | `patch_reference` | 先讀，`old_text` 逐位元組相同 |
| 匯入真實本機文件 | `prepare_external_ref` → `get_external_ref_import` → `save_external_ref` | staging 不等於已保存；要驗證 commit 與讀回 |

不要用 `add_reference` 偽裝成匯入來源。`read_reference` 只回 Markdown，不含圖片像素；要看圖，請使用者在 Reference Visual 編輯器右鍵 **Copy image** 再貼進對話。

## 工作筆記

`record_analysis_note` 追加一筆不可變事件：

```json
{"project_id": "sales-analysis", "kind": "finding", "summary": "…", "reason": "…", "next_step": "…", "idempotency_key": "note-2026-12-12-01"}
```

- `kind`：`direction_change`、`finding`、`blocker`、`handoff`、`correction`。
- `correction` 要加 `trigger`（何時適用）與 `applies_to`（`refs` 或 `scope`）。
- 只寫新的進展、理由與下一步；不重貼舊背景、不寫操作或權限清單。
- 寫入需要 `idempotency_key`；已移除的 `supersedes`／`resolves` 會回 `NOTE_ARGUMENTS_RETIRED`，換新 key 重存。
- Observe 不能寫；Project changes = Block 時仍可寫。

筆記是 Agent 的未確認陳述：不是 Plan 核准、不是已驗證證據、不是執行授權。較新的筆記不會自動作廢較早的限制。

## `change_context`

每個正式的 Plan／Report／Reference／managed HTML 寫入都要在同一個呼叫帶：

| 欄位 | 內容 |
| --- | --- |
| `kind` | `analysis_change`、`presentation_only`、`lifecycle_change` |
| `meaning` | 這次改了什麼（分析意義） |
| `reason` | 為什麼改；不知道就寫 `unknown`，不要編造 |
| `basis_refs` | 這次修改依據的證據（資料、其他 artifact），不是被寫的那份 |

再加一個穩定的 `context_operation_key` 供精確重試。成功寫入會回 `content_digest`，可作為下一次 `basis_refs` 的依據。External MCP Activity 面板會顯示 `meaning` 與 `reason`，但標示為未確認。

專案建立／改名／刪除是結構事實，不需要分析理由；`create_project` 仍需要 `context_operation_key`。
