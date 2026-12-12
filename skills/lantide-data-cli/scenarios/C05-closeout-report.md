# C05 結案 Report

**目標**：用 `add_report` 為執行中的 Plan 結案，產生正式 Markdown Report，Plan 隨之變成 `executed`。
**連線**：Execute 或 Admin。
**工具**：[`load_skill`](../tools/load_skill.md)、[`read_skill_resource`](../tools/read_skill_resource.md)、[`read_plan`](../tools/read_plan.md)、[`set_execution_report_contract`](../tools/set_execution_report_contract.md)、[`verify_report`](../tools/verify_report.md)、[`add_report`](../tools/add_report.md)、[`read_artifact`](../tools/read_artifact.md)、[`open_artifact`](../tools/open_artifact.md)

## 前置條件

- Plan 狀態是 `executing`，核准的版本沒有變過。
- 正式步驟已完成，並且在 Plan 的 execution progress 裡看得到。
- Todo 的必要更新已做完；結案成功後不能再寫 Todo。
- 已從 `read_plan` 取得 `formal_evidence_ref_template`。

## 流程

1. 載入方法論。Report 寫作與驗證是兩個 Skill，可讀性是第三個。

```bash
bash ./lantide.sh call load_skill '{"skill_id":"lantide:report-authoring"}' --work review
bash ./lantide.sh call read_skill_resource '{"skill_id":"lantide:report-authoring","relative_path":"references/report-template.md"}' --work review
bash ./lantide.sh call load_skill '{"skill_id":"lantide:document-readability"}' --work review
bash ./lantide.sh call load_skill '{"skill_id":"lantide:report-verifier"}' --work review
```

2. 確認 Report Contract。執行中的 Plan 沒有 contract，或回 `REPORT_CONTRACT_STALE` 時，先取得使用者明確確認，再補上。

```bash
bash ./lantide.sh call set_execution_report_contract @contract.json --work review --expect-workspace sales
```

`contract.json`：

```json
{
  "project_id": "sales-analysis",
  "file_name": "01_plan.md",
  "contract": {"audience": "目前使用者自審", "intended_use": "回答 12 月營收變化", "depth": "最少的必要發現", "delivery_surface": ["markdown"], "outline_policy": "required_sections", "additional_sections": "allowed", "required_outline": ["結論摘要", "關鍵發現", "證據範圍", "分析附錄"]},
  "user_confirmation_summary": "使用者確認以 Plan 內的 Report Contract 為準",
  "change_context": {"kind": "analysis_change", "meaning": "補上執行中 Plan 的 Report Contract", "reason": "舊 Plan 沒有可解析的 contract", "basis_refs": []},
  "context_operation_key": "set-contract-01-plan-20261212"
}
```

這個工具只能確認缺少的 contract，或用**執行中 Plan 鎖定的 contract** 原樣修復；已定案的 contract 不能替換，要改就走停止與重新規劃（[C04](C04-revise-or-stop-plan.md)）。

3. 寫 Report Markdown。主文以決策為先，定義、檢查、方法、血緣與較長的限制移到 Analysis Appendix。Plan 的 Required Outline 每一項都要成為 H2，標題正規化後要相同。

4. 驗證草稿。`verify_report` 是獨立審查，不能代替結案。

```bash
bash ./lantide.sh call verify_report @verify-report.json --work review
```

`verify-report.json`：

```json
{
  "project_id": "sales-analysis",
  "content": "<完整 Report Markdown>",
  "section_map": {"decision_summary": "結論摘要", "key_findings": "關鍵發現", "implications_actions": "影響與下一步", "evidence_scope": "證據範圍", "analysis_appendix": "分析附錄"},
  "findings": [],
  "contract_ref": {"plan_file": "01_plan.md", "plan_content_digest": "sha256:…", "contract_digest": "sha256:…"}
}
```

五個鍵是固定的語意角色，值是實際的 H2 標題；多個角色可以共用一個 H2。`contract_ref` 的三個 digest 要來自 Plan 與 contract 的回執，不要自己算。

5. 一次送出結案。

```bash
bash ./lantide.sh call add_report @add-report.json --work review --expect-workspace sales
```

`add-report.json`：

```json
{
  "project_id": "sales-analysis",
  "content": "<完整 Report Markdown>",
  "verification": {"section_map": {"decision_summary": "結論摘要", "key_findings": "關鍵發現", "implications_actions": "影響與下一步", "evidence_scope": "證據範圍", "analysis_appendix": "分析附錄"}, "findings": [], "contract_ref": {"plan_file": "01_plan.md", "plan_content_digest": "sha256:…", "contract_digest": "sha256:…"}},
  "execution_plan_ref": {"project_id": "sales-analysis", "file_name": "01_plan.md", "plan_revision_digest": "sha256:…"},
  "change_context": {"kind": "analysis_change", "meaning": "以正式證據結案 01_plan", "reason": "計畫步驟已全部完成", "basis_refs": []},
  "context_operation_key": "add-report-01-plan-20261212"
}
```

成功會建立一份**新的** Report，並把 Plan 標為 `executed`。回執會帶新 Report 的 `file_name`；使用者另外提供 P4／KM／URL 位置時，回執的 `external_delivery_linking` 會提示 `link_external_delivery`（[C10](C10-delivery.md)）。

6. 讀回並請使用者到 Report 分頁看。

```bash
bash ./lantide.sh call read_artifact '{"type":"report","project_id":"sales-analysis","file_name":"01_report.md"}' --work review
bash ./lantide.sh call open_artifact '{"type":"report","project_id":"sales-analysis","file_name":"01_report.md"}' --work review
```

7. 結案後的修改走 [C07](C07-report-revisions.md)；要做 HTML 走 [C09](C09-html-report.md)。

## 分支

| 情況 | 處理 |
| --- | --- |
| 執行中的 Plan 沒有 Report Contract | 先 `set_execution_report_contract`，需使用者確認 |
| `REPORT_CONTRACT_STALE` | 只對 pre-fix contract 用該工具原樣重建；已定案則停止並重新規劃 |
| `REPORT_EXECUTING_PLAN_REQUIRED` | 沒有 `executing` 的 Plan：不能結案，需要新的 Plan |
| `REPORT_EXECUTING_PLAN_AMBIGUOUS` | 同時有多個 executing Plan：問使用者要結哪一份 |
| `PLAN_COMPLETION_REF_REQUIRED` 或 `EXECUTION_PLAN_REF_*` | 帶 `read_plan` 的 `formal_evidence_ref_template` |
| 想用 `update_report`／`patch_report` 代替結案 | 不行：`REPORT_WRITE_BLOCKED_WHILE_PLAN_EXECUTING` |
| 想改寫舊 Report 來結案 | 不行；結案一定是新 Report，舊 Report 不會被改寫 |
| 使用者在 GUI 手動建立 Report | 那是合法的人類路徑；不要自動化它來繞過 Agent 的核准規則 |
| 驗證有 blocker | 修草稿再驗，不要帶 blocker 送 `add_report` |
| 還有未完成的正式步驟 | 先完成，或走 [C04](C04-revise-or-stop-plan.md) 停止；不要用部分證據結案 |
| Todo 還沒更新 | 先 `write_plan_todo`；結案後不能再寫 |

## GUI 地標

- Report 分頁：結案後出現新的 `NN_report.md`。
- Plan 分頁：狀態變成 `executed`，Progress 顯示配對的 Report。
- External MCP Activity：這次寫入的卡片與 `change_context` 的 meaning／reason。

## 完成

- `add_report` 退出碼 `0`，回執 `status: "ok"` 並帶新 Report 的 `file_name`。
- `read_plan` 或 `list_project_files` 顯示 Plan 狀態為 `executed`，並與該 Report 配對。
- Report 分頁可以開啟，內容與正式證據一致。
- Report 裡的關鍵數字都能對到 Plan 的正式步驟（[C06](C06-evidence-lineage.md)）。

## 未完成

- 只有驗證結果或聊天裡的草稿，沒有 Report artifact。
- Plan 仍是 `executing`。
- 用 `patch_report` 改舊 Report 冒充結案，或宣稱已結案但 Plan 沒變。
- Report 的主張超出正式證據，或把探索查詢當成依據。

## 相關

- [證據與血緣](../concepts/evidence-and-lineage.md)、[產物與介面](../concepts/artifacts-and-surfaces.md)、[核准與生命週期](../concepts/approval-and-lifecycle.md)
- [C01 撰寫 Plan](C01-plan-authoring.md)、[C02 Plan 核准](C02-plan-approval.md)、[C03 正式 SQL](C03-formal-sql.md)、[C04 修訂或停止](C04-revise-or-stop-plan.md)
- [C06 證據鏈](C06-evidence-lineage.md)、[C07 Report 的四種修訂](C07-report-revisions.md)、[C09 HTML Report](C09-html-report.md)、[C10 交付](C10-delivery.md)
