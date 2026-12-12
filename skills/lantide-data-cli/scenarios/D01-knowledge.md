# D01 知識

**目標**：讀出已核准的 User／Project Knowledge，或在明確意圖下把一筆 durable 事實寫進正確的那一層。
**連線**：讀取 Observe 以上；寫入 Execute 或 Admin。
**工具**：[`read_applicable_knowledge`](../tools/read_applicable_knowledge.md)、[`admin_read_knowledge`](../tools/admin_read_knowledge.md)、[`admin_patch_knowledge`](../tools/admin_patch_knowledge.md)、[`focus_project`](../tools/focus_project.md)

## 前置條件

- 已連上 Local CLI，且有一份已綁定的 work（`status` 的 `workspace_id` 不是 `null`）；未綁定時這些工具會回 `WORKSPACE_SELECTION_REQUIRED`。
- 要讀 Project Knowledge：先知道要看哪個專案，並用 `focus_project` 把它設成目前 focus。
- 要寫入：先和使用者確認要記的是「跨工作區的偏好」還是「這個工作區的事」，兩者寫到不同 scope。

## 流程

1. 先看 metadata。`status` 會帶 `knowledge` 的摘要（是否啟用、digest、scope）；**metadata 不是內容**，沒讀過內容就不能說「沒有這條規則」。

   ```bash
   bash ./lantide.sh status --work review
   ```

2. 讀 User Knowledge。第一頁可能是目錄；是目錄就挑相關的精確父標籤，帶 `catalogs` 再讀一次。

   ```bash
   bash ./lantide.sh call read_applicable_knowledge '{"scope":"user"}' --work review
   bash ./lantide.sh call read_applicable_knowledge '{"scope":"user","catalogs":["<父標籤>"]}' --work review
   ```

3. 讀 Project Knowledge。這個 reader 只讀**目前 focus 的專案**，不接受任意 `project_id`。

   ```bash
   bash ./lantide.sh call focus_project '{"project_id":"sales-analysis"}' --work review
   bash ./lantide.sh call read_applicable_knowledge '{"scope":"project"}' --work review
   ```

4. 要寫入時，先讀目前文件，拿 `content_hash` 與 `format_contract`。寫入是**整份替換**，所以回傳的 `content` 就是模板。

   ```bash
   bash ./lantide.sh call admin_read_knowledge '{"scope":"project","target_ref":"sales-analysis"}' --work review
   ```

5. 以模板做最小修改（保留標頭、metadata、`## Rules`／`## Info` 的順序與其他條目），把整份放進私有 JSON 檔再送出。`project` scope 要帶 `change_context` 與 `context_operation_key`；`user` scope 不帶 `target_ref`。

   ```json
   {
     "scope": "project",
     "target_ref": "sales-analysis",
     "expected_hash": "<admin_read_knowledge 回的 content_hash>",
     "patch": { "content": "<以回傳文件為模板、只改必要條目的全文>" },
     "idempotency_key": "knowledge-2026-12-12-01",
     "change_context": { "kind": "analysis_change", "meaning": "…", "reason": "…", "basis_refs": [] },
     "context_operation_key": "knowledge-2026-12-12-01"
   }
   ```

   ```bash
   bash ./lantide.sh call admin_patch_knowledge @knowledge-patch.json --work review
   ```

6. 讀回驗證：再跑一次 `admin_read_knowledge`，確認 `content_hash` 變了、新條目在、其餘條目與版面沒被動到。

## 分支

| 情況 | 處理 |
| --- | --- |
| 使用者說「在這個工作區記一筆」 | 寫該工作區某個專案的 Project Knowledge，或做成 Reference（[D02](D02-references.md)）。沒有合適專案而使用者要 durable 筆記，先建立筆記專案（[D04](D04-organize.md)）。不要寫 `scope=user` |
| 使用者要的是跨工作區偏好 | `scope=user`；先說明這是全域，會出現在所有工作區 |
| 第一頁是目錄 | 用 `catalogs` 帶精確父標籤再讀；不要從標籤或筆數推論規則 |
| 回覆顯示覆蓋被截斷或有缺漏 | 明說讀到的範圍；不要把沒讀到的部分當成不存在 |
| `expected_hash` 不符 | 重跑 `admin_read_knowledge` 取新雜湊與最新內容，再重做最小修改 |
| Execute 連線 | 回 `status: "pending_approval"` 與 `review_id`（退出碼 `2`）：請使用者在頂端 **Pending Admin approvals** 核准；不要重送，也不要另外送 `request_gui_review` |
| Admin 連線 | 先在對話確認意圖；讀回執裡的 `ADMIN_OPERATION_WARNING` 並保留 audit id |
| Observe 連線 | 只能讀；寫入會以能力不可用失敗（退出碼 `4`） |
| 待核准的知識建議 | 不在 `read_applicable_knowledge` 的範圍；不要自行核准或把它當成已核准知識 |
| 定義可能已經過期 | 對照即時資料或契約；digest／scope 與目前 context 相同就不必重讀全文 |

## GUI 地標

- 頂端 **Pending Admin approvals**（Execute 連線）：逐筆 **Approve**／**Reject** 或 **Approve all**；逾時約 5 分鐘，過期不能再核准。
- 右側 **External MCP Activity**：看得到這次寫入，以及 `change_context` 的 meaning／reason（標示為未確認）。
- 專案側邊欄：Project Knowledge 與 Reference 的顯示位置。

## 完成

- `read_applicable_knowledge` 回 `status: "ok"`，退出碼 `0`，且回覆含所選 scope 的內容（目錄已用 `catalogs` 展開到要看的那幾項）。
- 寫入後再讀 `admin_read_knowledge`：`content_hash` 與寫入前不同，`content` 含新條目，其他條目與 `## Rules`／`## Info` 的順序未變。
- Admin 連線的回執含 `ADMIN_OPERATION_WARNING` 與 audit id；Execute 連線則是使用者在 GUI 核准後，查 `get_gui_review`（[D06](D06-reviews-and-activity.md)）看到該請求已被套用。

## 未完成

- 只看了 `status` 的 `knowledge` metadata 就回答「沒有這條規則」。
- `admin_patch_knowledge` 回 `pending_approval`（退出碼 `2`）或審批已過期，卻說已寫入。
- 指定工作區的筆記被寫進 `scope=user`。
- 覆蓋被截斷卻當成完整；或把待核准建議說成已核准知識。
- 沒有讀回驗證，無法指出新舊 `content_hash` 的差異。

## 相關

- [知識分層](../concepts/knowledge-layers.md)、[退出碼與錯誤](../concepts/exit-codes-and-errors.md)
- [D02 Reference](D02-references.md)、[D04 整理](D04-organize.md)、[D06 審閱與活動](D06-reviews-and-activity.md)、[A02 探索能力](A02-capability-discovery.md)
- [SKILL.md](../SKILL.md)
