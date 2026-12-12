# D03 工作筆記與 Skill

**目標**：把檔案之外的進展（方向變動、發現、阻礙、交接、口徑更正）留給下一個 Agent，並在需要時載入對的方法論。
**連線**：讀 Observe 以上；寫筆記 Execute 或 Admin。
**工具**：[`record_analysis_note`](../tools/record_analysis_note.md)、[`list_analysis_notes`](../tools/list_analysis_notes.md)、[`read_analysis_note`](../tools/read_analysis_note.md)、[`read_workspace_manifest`](../tools/read_workspace_manifest.md)、[`read_workspace_changes`](../tools/read_workspace_changes.md)、[`list_skills`](../tools/list_skills.md)、[`load_skill`](../tools/load_skill.md)、[`read_skill_resource`](../tools/read_skill_resource.md)

## 前置條件

- 已綁定 work；`record_analysis_note` 需要 `project_id`。
- 寫筆記前先讀現有筆記，避免重複；Lantide 不會自動收到外部對話。
- 載入 Skill 前先 `list_skills` 確認名稱；未綁定時只允許 `lantide:workspace-portability`。

## 流程

1. 讀目前脈絡。Manifest 第一頁的 `work_notes` 由舊到新；要看完整內容再翻清單。

   ```bash
   bash ./lantide.sh call read_workspace_manifest '{"project_id":"sales-analysis"}' --work review
   bash ./lantide.sh call list_analysis_notes '{"project_id":"sales-analysis"}' --work review
   bash ./lantide.sh call read_analysis_note '{"project_id":"sales-analysis","note_id":"<note_id>"}' --work review
   ```

2. 追加一筆新進展。每筆是不可變事件，只寫新的進展、理由與下一步。

   ```json
   {
     "project_id": "sales-analysis",
     "kind": "finding",
     "summary": "…",
     "reason": "…",
     "next_step": "…",
     "basis_refs": [],
     "idempotency_key": "note-2026-12-12-01"
   }
   ```

   ```bash
   bash ./lantide.sh call record_analysis_note @note.json --work review
   ```

3. 使用者糾正定義、指標、方法或口徑時，用 `kind: "correction"`，並帶 `trigger`（何時適用）與 `applies_to`（`refs` 或 `scope` 至少一個）。

   ```bash
   bash ./lantide.sh call record_analysis_note '{"project_id":"sales-analysis","kind":"correction","summary":"…","reason":"…","trigger":"…","applies_to":{"scope":"…"},"idempotency_key":"note-2026-12-12-02"}' --work review
   ```

4. 接續時，從 Manifest 的 `resume_cursor` 讀增量變更，讀到 `has_more=false`，並保留最後的 `next_cursor`。

   ```bash
   bash ./lantide.sh call read_workspace_changes '{"project_id":"sales-analysis","since_cursor":"<manifest 的 resume_cursor>"}' --work review
   ```

5. 需要方法論時：先看 metadata，再載入符合任務／階段的那一個，再讀它指名的資源。

   ```bash
   bash ./lantide.sh call list_skills --work review
   bash ./lantide.sh call load_skill '{"skill_id":"lantide:plan-execution"}' --work review
   bash ./lantide.sh call read_skill_resource '{"skill_id":"lantide:plan-execution","relative_path":"<load_skill 回傳索引中的路徑>"}' --work review
   ```

6. Skill 改版或回 `SKILL_CATALOG_STALE` 時刷新目錄；指令預算用盡時連同收據一起清。

   ```bash
   bash ./lantide.sh call list_skills '{"refresh_catalog":true}' --work review
   bash ./lantide.sh call list_skills '{"refresh_catalog":true,"reset_loaded":true}' --work review
   ```

## 分支

| 情況 | 處理 |
| --- | --- |
| 使用者說「只要回答就好」或明確不保存 | 不寫筆記；含糊的「just reply」不構成寫入授權 |
| 已經有內容相同的筆記 | 不重複寫；只追加新的進展、理由或下一步 |
| 回 `NOTE_ARGUMENTS_RETIRED` | 已移除的欄位（如 `supersedes`／`resolves`）不再接受；換新的 `idempotency_key` 重新保存 |
| Observe 連線 | 不能寫筆記；讀取與 Skill 仍可用 |
| Project changes = Block | 筆記仍可寫；被擋的是產物與 SQL 分頁結構 |
| 未綁定 | `list_skills` 只列 `lantide:workspace-portability`，也只能載入／讀它 |
| 收據顯示已載入，但 context 裡沒有文本 | 重新 `load_skill`；收據不證明模型仍持有內容 |
| `relative_path` 讀不到 | 用 `load_skill` 回傳的資源索引裡的路徑；不要猜檔名 |
| 使用者要建立或分享 Skill | 外部 Agent 不能直接建立 managed Skill：寫成私有草稿後交接 GUI；不要隱藏啟用，也不要直接寫 managed 檔案 |
| 筆記與 artifact 不一致 | 以 artifact 為準；筆記是未確認陳述 |

## GUI 地標

- 右側 **External MCP Activity**：展開筆記卡可看摘要、原因與下一步；清除 Activity 不會刪掉筆記。
- **Project changes**（Activity 面板底部）：Block 時筆記仍可寫。
- Plan／Report 分頁：筆記提到的內容以這裡的正文為準。

## 完成

- `record_analysis_note` 回 `status: "ok"`，退出碼 `0`；`list_analysis_notes` 依建立順序出現該筆，`read_analysis_note` 讀回原文。
- `read_workspace_changes` 讀到 `has_more=false`。
- `load_skill` 回主文與資源索引；`read_skill_resource` 回該資源內容。

## 未完成

- 在聊天裡說「我記下了」，但沒有 `record_analysis_note` 的回執。
- 把筆記說成 Plan 核准、已驗證證據或執行授權。
- 宣稱已載入 Skill，卻沒有 `load_skill` 回執，或只憑後端收據。
- 未綁定卻宣稱載入了工作區的 managed Skill。
- `read_workspace_changes` 還有 `has_more=true` 就當成讀完。

## 相關

- [知識分層](../concepts/knowledge-layers.md)、[能力與路由](../concepts/capabilities-and-routing.md)
- [D01 知識](D01-knowledge.md)、[D06 審閱與活動](D06-reviews-and-activity.md)、[A05 接續工作](A05-resume-work.md)
- [SKILL.md](../SKILL.md)
