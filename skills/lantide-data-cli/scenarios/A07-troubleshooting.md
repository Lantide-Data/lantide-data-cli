# A07 排查

**目標**：從一行 JSON 錯誤與退出碼出發，判斷問題屬於哪一類、先做哪個不改變狀態的檢查，以及該由 Agent 修正命令，還是請使用者到 GUI 處理。
**連線**：任意。
**工具**：[`get_analysis_context`](../tools/get_analysis_context.md)、[`search_capabilities`](../tools/search_capabilities.md)、[`get_gui_review`](../tools/get_gui_review.md)、[`export_issue_diagnostics`](../tools/export_issue_diagnostics.md)；CLI 的 `status`、`resume`、`describe`。完整代碼表見[退出碼與錯誤](../concepts/exit-codes-and-errors.md)。

## 前置條件

- 已完成 [A01](A01-setup.md)。
- 保留失敗那次的完整命令（含旗標）、stdout JSON 與退出碼。不要只留一句「失敗了」。

## 流程

1. 讀三樣東西：退出碼、`code`、`message`。回執裡有 `retryable`、`agent_action`、`next_actions`、`review_id`、`operation_id`、`failure_kind` 也一起看。
2. 先跑 `status`。它不會建立、切換或撤銷任何東西：

   ```bash
   bash ./lantide.sh status --work review
   ```

3. 依退出碼決定第一步：

   | 退出碼 | 類別 | 第一步 |
   | --- | --- | --- |
   | `0` | 收到正常回執，但內容不是預期 | 看回執的 `status`、`state`、`warnings`；`0` 不代表完成 |
   | `1` | CLI 本機錯誤或其他工具錯誤 | 對照下方五類；`CLI_RESULT_UNKNOWN` 不重送 |
   | `2` | 等待核准或確認 | 到 GUI 處理，再用 `get_gui_review` 或原工具查結果 |
   | `3` | 綁定或工作身分 | `status` → `resume`；不要 `bind` |
   | `4` | 能力、範圍或連線不可用 | `describe`／`search_capabilities`；連線類到 Agent Integration |

4. 依類別排查：

   | 類別 | 代表 `code` | 檢查 | 處理 |
   | --- | --- | --- | --- |
   | CLI 本機 | `CLI_USAGE`、`CLI_INVALID_JSON`、`CLI_LOCAL_CONNECTION_*`、`CLI_NODE_REQUIRED`、`CLI_DEPENDENCY_INSTALL_FAILED`、`CLI_PRIVATE_STATE_REQUIRED`、`CLI_WORK_*`、`WORKSPACE_BINDING_MISMATCH`、`CLI_TOOL_UNAVAILABLE`、`CLI_CROSS_WORKSPACE_UNAVAILABLE`、`CLI_CALL_FAILED`、`CLI_RESULT_UNKNOWN` | 命令與旗標、JSON 是否為物件、桌面連線／work 是否存在、狀態目錄權限、鎖 | 依訊息修正；換工具前先 `describe`；`CLI_WORK_BUSY` 先確認鎖目錄 `pid` 的程序已停 |
   | 連線與認證 | `PERSISTENT_PROFILE_*`、`MCP_CONNECTION_AUTH_*`、`PERSISTENT_LISTENER_NOT_READY`、`MCP_RUNTIME_DESCRIPTOR_STALE` | 全域開關、profile 是否 exposed、expiry、Rotate／Revoke、port | 請使用者到 Agent Integration；不要自己猜 URL 或 token |
   | 工作身分 | `OWNER_*`、`WORKSPACE_SELECTION_REQUIRED`、`WORKSPACE_NOT_FOUND`、`WORKSPACE_NOT_ALLOWED`、`WORKSPACE_OCCUPIED`、`WORKSPACE_SWITCH_IN_FLIGHT`、`WORKSPACE_RECOVERY_REQUIRED` | `status` 的 `workspace_id` 與 `local_transition` | 未綁定→[A03](A03-locate-and-switch-workspace.md)；佔用→使用者到 GUI；切換中→等完成；key 失效→[A05](A05-resume-work.md) |
   | 跨工作區 | `CROSS_WORKSPACE_*`、`SOURCE_SNAPSHOT_MISMATCH`、`SOURCE_CHANGED_DURING_READ` | descriptor 的 `workspace_read_scope`、`--in` 的目標、來源身分 | [A06](A06-cross-workspace-snapshot-read.md)；錯誤都帶 `binding_unchanged: true` |
   | 治理與生命週期 | `EXECUTE_APPROVAL_REQUIRED`、`ADMIN_OPERATION_REVIEW_REQUIRED`、`PROJECT_WRITE_BLOCKED`、`PLAN_*`、`EXECUTION_PLAN_REF_*`、`PURPOSE_REQUIRED`、`REPORT_*`、`WRONG_TOOL`、`RESOLVE_FAILED` | Plan 狀態與 digest、Report 契約、批註 | 退出碼 2→GUI；Plan 類→[C02](C02-plan-approval.md)／[C04](C04-revise-or-stop-plan.md)；Report 類→[C05](C05-closeout-report.md)／[C07](C07-report-revisions.md)；批註→[C08](C08-annotations.md)；有 `failure_kind` 時依它分支，`edit_index` 指出失敗的那一筆 |

5. 恢復原則：
   - `CLI_RESULT_UNKNOWN`：請求已送出，先查 `operation_id`、`review_id`、`export_id`、`import_id` 對應的狀態，不重送。
   - 首次 `bind` 沒拿到回執：只有同 profile、同 work、同參數的明確重試會沿用原本的 idempotency key；換目標會回 `CLI_WORK_BINDING_UNCERTAIN`。
   - 切區逾時：先 `resume` 核對，不要直接 `switch` 到別處。
   - 退出碼 `2` 是流程的一部分，不是故障。
   - 不移除鎖或狀態檔，除非確認對應程序已停止。
   - 同一個失敗命令反覆重試不會改變結果；先改條件再試。

6. 回報：`code`、退出碼、已做過的檢查、下一步（命令或 GUI 位置）。回報裡不貼 kit、bearer 或 owner key。

## 診斷包匯出

使用者要的是本機診斷 ZIP（等同 Help → Report issue 的套件），不是工作區匯出，也不是把問題修好：

1. 直接呼叫，不要先 `bind`／`resume`，也不要為了它去修復既有綁定或切換工作區：

   ```bash
   bash ./lantide.sh call export_issue_diagnostics '{"include_frontend_errors":true,"include_backend_log":false,"include_screenshot":false}'
   ```

2. 開關：三個都是選填布林值，維持單行 JSON；不傳用預設（前端錯誤開、後端 log 關、截圖關）。**只有使用者明確要求才開截圖**；後端 log 依要求開。`--work`、`--expect-workspace`、`--in`、`--snapshot`、`--source-workspace-id` 一律拒絕（`CLI_USAGE`），不要換別的旗標或工具繞過。
3. 讀回執：`status: "ok"` 且退出碼 `0` 代表匯出成功；`completeness` 是 `complete` 或 `partial`（要求了卻採不到的項目在 `items` 裡是 `unavailable` 並附 `reason`）。只回報 `zip_path` 與缺項原因；不開表單、不上傳、不自動分享。截圖未經文字遮蔽，分享前請使用者檢查。
4. 失敗時：

   | `code` | 意義 | 處理 |
   | --- | --- | --- |
   | `CLI_TOOL_UNAVAILABLE` | 這個桌面版本沒有這項能力，或契約不是未綁定可用的寫入能力 | 請使用者更新 Lantide Data 桌面端；不要改用工作區匯出或綁定來替代 |
   | `ISSUE_DIAGNOSTICS_BRIDGE_UNAVAILABLE` | 桌面沒在跑，或沒接手這次請求 | 請使用者啟動 Lantide Data 後再試 |
   | `ISSUE_DIAGNOSTICS_BUSY` | 另一個診斷匯出還在進行 | 等它結束再試 |
   | `ISSUE_DIAGNOSTICS_WRITE_FAILED` | 桌面寫不出 ZIP | 回報失敗；不要宣稱有路徑 |
   | `ISSUE_DIAGNOSTICS_RESULT_UNKNOWN` | 桌面接了請求但沒確認結果 | 不自動重送；先看本機診斷目錄 |
   | `CLI_RESULT_UNKNOWN` | 請求已送出但沒收到回執 | 不自動重送；先看本機診斷目錄 |

5. Local CLI 被關閉但桌面在跑：可改用已經授權的 All workspaces · Admin 本地 MCP，先 `search_capabilities` 查到 `export_issue_diagnostics`，再以 `invoke_write_capability` 呼叫 `lantide.tool.export_issue_diagnostics`，不帶 `owner_key`、不選工作區。不要代使用者開啟連線或提升權限。

## 分支

| 情況 | 處理 |
| --- | --- |
| 沒有 `code`，只有傳輸錯誤 | `CLI_CALL_FAILED`：請求未送出；看 `message` 與可能有的 `http_status`，修好再試 |
| `CLI_USAGE` | 對照 [SKILL.md](../SKILL.md) 的命令介面；常見原因是旗標用在不支援的命令、JSON 含保留欄位、直接呼叫 invoker、bootstrap 工具帶 `idempotency_key`／`evict_session_ids` |
| `version_status: "skill_outdated"` | 從 `https://github.com/Lantide-Data/lantide-data-cli`（`skills/lantide-data-cli/`）更新 Skill；內網／受管環境改由團隊分發同步。重讀 `SKILL.md` 後重跑 `status` |
| `status` 成功，`version_status: "app_outdated"` | 繼續使用現有命令，以 `describe` 和即時能力目錄確認支援範圍；目前工作需要的能力缺失時才提示升級 |
| `CLI_LOCAL_CONNECTION_VERSION` | 本機連線版本或格式不受支援，無法連線；請使用支援的桌面版本（至少 `0.4.2`） |
| 工具名不存在 | `CLI_TOOL_UNAVAILABLE`：`describe` 或 `search_capabilities` 找正確名稱；長尾能力本來就不在精簡目錄裡 |
| 退出碼 `0` 但結果不對 | 看 `warnings`（例如 `PLAN_STEPS_NOT_RECORDED`）與 `state`（匯出可能還在 staging、審批可能還沒核准） |
| 使用者說 Lantide 關掉又重開 | 預期舊 owner key 失效；`status` 提示 `resume`，由 CLI 重綁原工作區；見 [A05](A05-resume-work.md) |
| 需要使用者授權 | 給出具體位置：Plan 分頁的 **Approve & Execute**、頂端的 **Pending Admin approvals**、**Agent Integration** |
| 同一個問題連續出現 | 保留不含憑證的 `code`、External MCP Activity 的展開內容與重現步驟，再回報 |

## GUI 地標

- **Agent Integration**：**Enable MCP server**、**Expose／Unexpose**、**Rotate**、**Revoke**、**Change local MCP port**、**Retry**、**Disconnect session**、**Resolve conflict**。
- Header：link-off（中斷目前 session）、**Manage**。
- 頂端 **Pending Admin approvals**：**Approve**／**Reject**／**Approve all**；逾時約 5 分鐘。
- **External MCP Activity**：展開卡片看遮蔽後的安全摘要；原始 JSON 右上角有複製按鈕。
- Plan 分頁：**Approve & Execute**、**Resolve (N)**、**Progress**。

## 完成

- 已指出具體的 `code` 與類別，並對應到退出碼。
- 已跑過 `status`，或說明為何不適用。
- 下一步是明確的命令或 GUI 位置。
- 沒有重送結果未知的請求，也沒有為了繞過錯誤而改用別的工具或新的綁定。
- 診斷包只回報 `zip_path` 與缺項原因；沒有開表單、上傳或分享，也沒有為它綁定或切換工作區。

## 未完成

- 只說「失敗」，沒有 `code` 或退出碼。
- 同一個失敗命令反覆重試。
- 用新的 `bind` 繞過工作身分錯誤。
- 清掉鎖或狀態檔，卻沒確認對應程序已停止。
- 把退出碼 `2` 當成故障，或把退出碼 `0` 當成業務完成。
- 把診斷包當成工作區匯出，或沒問使用者就開啟截圖。

## 相關

- [A01 設定連線](A01-setup.md)、[A02 探索能力](A02-capability-discovery.md)、[A03 定位與切換工作區](A03-locate-and-switch-workspace.md)、[A05 接續工作](A05-resume-work.md)、[A06 跨工作區快照讀取](A06-cross-workspace-snapshot-read.md)
- [退出碼與錯誤](../concepts/exit-codes-and-errors.md)、[GUI 地標](../concepts/gui-landmarks.md)、[核准與生命週期](../concepts/approval-and-lifecycle.md)
