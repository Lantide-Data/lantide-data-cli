# C08 批註

**目標**：處理 Plan 或 Report 上的 active annotations：依批註修改正文、回覆使用者，並讓批註標記為已處理。
**連線**：Execute 或 Admin（讀取：Observe）。
**工具**：[`read_artifact`](../tools/read_artifact.md)、[`load_skill`](../tools/load_skill.md)、[`resolve_annotations`](../tools/resolve_annotations.md)、[`open_artifact`](../tools/open_artifact.md)

## 前置條件

- `read_artifact` 回傳 `open_annotation_count` 或 `active_annotation_count` 大於 0，並帶 `annotations` 與 `patch_guidance`。
- 已載入對應的 authoring skill：Plan 用 `lantide:plan-authoring`，Report 用 `lantide:report-authoring`。
- 已讀目前正文；`old_text` 必須從那個 `content` 逐位元組複製。

## 流程

1. 讀正文與批註。

```bash
bash ./lantide.sh call read_artifact '{"type":"report","project_id":"sales-analysis","file_name":"01_report.md"}' --work review
```

`content` 是磁碟上的 Markdown，含 `<mark data-annotation-id="…">` 標籤。用 `content` 裡的 mark 與 `annotation_id` 定位；忽略 sidecar 的 `anchor.span`、`anchor.span_text`、`anchor.quote`，它們在舊資料上可能已過期。

2. 選模式。

   - **Mode A（結構性編輯，標記可能需要移動）**：`old_text` 與 `new_text` 是 `content` 的精確子字串，**可以包含** id-only 的 `<mark>`。修改後，每個被解決的 `annotation_id` 都要在 `new_text` 裡以有效的 `<mark data-annotation-id="{id}">…</mark>` 出現；伺服器不會自動放標記。
   - **Mode B（只改正文，標記留在原本的選取）**：`old_text` 與 `new_text` **不得包含** `<mark>`，而且替換不能與該批註現有的 mark 相交。

3. 解決批註。一次呼叫原子處理多筆；`resolutions` 至少一筆。

```bash
bash ./lantide.sh call resolve_annotations @resolutions.json --work review --expect-workspace sales
```

`resolutions.json`：

```json
{
  "project_id": "sales-analysis",
  "file_name": "01_report.md",
  "resolutions": [
    {
      "annotation_id": "<annotation_id>",
      "old_text": "<從 content 逐位元組複製>",
      "new_text": "<替換後的文字>",
      "agent_reply": "已補上分母說明。"
    }
  ],
  "change_context": {"kind": "analysis_change", "meaning": "依批註補上分母說明", "reason": "審閱者要求標示分母", "basis_refs": []},
  "context_operation_key": "resolve-01-report-20261212"
}
```

`agent_reply` 是使用者看得到的回覆：依 User Knowledge 的回覆語言規則；沒有規則時，用該批註 `user_comment` 的語言。

4. 失敗時讀 `failed[]` 再重試。帶 `failure_kind` 的錯誤要依 `failure_kind` 分支，`code` 只是粗分類；`edit_index`（從 1 開始）指出失敗的是第幾筆。只要有失敗，這次呼叫不會套用任何變更。

5. 結構性改動（清單↔表格、段落搬移）拆成較小的 resolve 步驟；標記必須跟著移動時優先 Mode A。

6. 讀回確認。

```bash
bash ./lantide.sh call read_artifact '{"type":"report","project_id":"sales-analysis","file_name":"01_report.md"}' --work review
```

## 分支

| 情況 | 處理 |
| --- | --- |
| `failure_kind` 是 `byte_exact_mismatch` | `old_text` 在 `content` 裡找不到：重讀正文再複製 |
| `failure_kind` 是 `byte_exact_ambiguous` | `old_text` 不唯一：加長上下文字串 |
| `failure_kind` 是 `mode_conflict` | Mode A 沒保留 mark，或 Mode B 碰到 mark；依 `suggested_mode` 調整 |
| 其他 `resolve_preflight` | 依回執的 `reason` 修正該筆 |
| 有 active annotations 卻想用 `patch_report`／`update_report` | 不要繞過；用 `resolve_annotations` |
| 多筆批註互相影響 | 拆成多次呼叫，一次處理一組 |
| 批註要求改數字 | 先取得證據（[C06](C06-evidence-lineage.md)）或走 [C07](C07-report-revisions.md) 的補充證據流程，再 resolve |
| 批註在 Plan 上 | `type: "plan"`，載入 `lantide:plan-authoring` |
| Observe 連線 | 只能讀；請使用者在 GUI 用 **Resolve (N)** |

## GUI 地標

- Plan／Report 工具列的 **Resolve (N)**：未處理的批註數。
- 批註側欄：每筆批註的內容與回覆。
- External MCP Activity：這次 resolve 的卡片。

## 完成

- `resolve_annotations` 退出碼 `0`，回執 `status: "ok"`。
- 讀回的 `open_annotation_count` 下降，正文與 `agent_reply` 說的一致。
- GUI 的 **Resolve (N)** 數字下降。
- 沒有任何 active annotation 的標記被刪掉。

## 未完成

- 回 `RESOLVE_FAILED`，或 `failed[]` 還有項目。
- 用一般 patch／update 工具繞過批註。
- 標記被刪除或移到不對的位置。
- `agent_reply` 宣稱的修改與實際正文不符。

## 相關

- [產物與介面](../concepts/artifacts-and-surfaces.md)、[知識分層](../concepts/knowledge-layers.md)
- [C01 撰寫 Plan](C01-plan-authoring.md)、[C05 結案 Report](C05-closeout-report.md)、[C07 Report 的四種修訂](C07-report-revisions.md)
