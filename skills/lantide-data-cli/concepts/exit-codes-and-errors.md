# 退出碼與錯誤

CLI 把每一個結果印成一行 JSON。錯誤的形狀是 `{"status":"error","code":"…","message":"…"}`，可能還帶 `retryable`、`agent_action`、`next_actions`、`review_id`、`operation_id`。

## 退出碼

| 碼 | 判定 | 常見 `code` |
| --- | --- | --- |
| `0` | 正常回執 | — |
| `2` | 等待核准或確認 | `EXECUTE_APPROVAL_REQUIRED`、`ADMIN_OPERATION_REVIEW_REQUIRED`；或 `status` 為 `pending_approval`、`awaiting_user`／`awaiting_confirmation`／`awaiting_approval`／`awaiting_review`、`confirmation_required`、`approval_required`、`gui_review_required` |
| `3` | 綁定或工作身分 | `OWNER_*`、`WORKSPACE_BINDING_*`、`CLI_WORK_*`、`WORKSPACE_SELECTION_REQUIRED` |
| `4` | 能力或範圍不可用 | `CAPABILITY_NOT_FOUND`、`CAPABILITY_DIRECT_CALL_REQUIRED`、`CLI_TOOL_UNAVAILABLE`、`CLI_CROSS_WORKSPACE_*`、`CROSS_WORKSPACE_*`、`SOURCE_SNAPSHOT_MISMATCH`、`SOURCE_CHANGED_DURING_READ`、`PERSISTENT_PROFILE_*`、`MCP_CONNECTION_AUTH_*`、`WORKSPACE_NOT_ALLOWED`，以及以 `FORBIDDEN`／`UNAVAILABLE`／`NOT_ALLOWED` 結尾的代碼 |
| `1` | 其他錯誤 | 工具回 `isError`、`ok=false`、`status` 為 `failed`／`error`／`cancelled`／`canceled`；本機與傳輸錯誤 |

`0` 只代表收到正常回執。`status: "ok"` 的匯出可能還在 staging；`status: "ok"` 的審批請求可能還沒被核准。

## CLI 本機錯誤

| `code` | 原因 | 處理 |
| --- | --- | --- |
| `CLI_USAGE` | 命令、旗標或參數用法錯；含保留欄位、直接呼叫 invoker、bootstrap 工具帶 `evict_session_ids`／`idempotency_key` | 依訊息修正；不要換工具繞過 |
| `CLI_INVALID_JSON` | 參數不是 JSON 物件 | 檢查檔案內容 |
| `CLI_NPM_REQUIRED`／`CLI_DEPENDENCY_INSTALL_FAILED`／`CLI_DEPENDENCY_CACHE_INVALID` | 首次依賴無法自動準備 | 確認 Node.js 24+、npm 與套件庫連線；再依 CLI 錯誤提示重試 |
| `CLI_LOCAL_CONNECTION_*` | 本機桌面未就緒、停用或版本不符 | 確認 Lantide 0.4.2+ 與 Local CLI 開關 |
| `CLI_PRIVATE_STATE_REQUIRED` | 狀態目錄或檔案不是私有的 | 修正權限或換 `LANTIDE_CLI_HOME` |
| `CLI_WORK_MISSING`／`CLI_WORK_EXISTS` | 沒有已保存的 work；這個 work 已綁定 | `resume`／`switch`；新工作才 `bind`，或換 `--work` |
| `CLI_WORK_BUSY` | 另一個程序正持有工作鎖 | 等該操作完成，用同一 `--work` 和 `--expect-workspace` 執行 `status`；不要重新 `bind` 或清除仍在使用的鎖 |
| `CLI_WORK_BINDING_UNCERTAIN` | 有未完成的綁定或切區 | 先 `status`；首次綁定用**完全相同**的命令重試才會沿用原 idempotency key |
| `CLI_WORK_SWITCH_UNCERTAIN` | 切區未完成，舊工作區仍是選中狀態 | 等進行中的切換結束，再明確重試同一個 `switch` |
| `WORKSPACE_BINDING_MISMATCH` | 已保存或 `--expect-workspace` 的工作區與後端不符 | `status` 看實際綁定；不要直接 `bind` |
| `CLI_TOOL_UNAVAILABLE` | 這個名稱在目前連線不可用 | `describe` 或 `search_capabilities` 找正確名稱 |
| `CLI_CROSS_WORKSPACE_UNAVAILABLE` | `--in` 用在非快照讀取、目標等於目前工作區、或沒有已綁定 work | 改用 `switch`，或確認 descriptor 的 `workspace_read_scope` |
| `CLI_CALL_FAILED` | 傳輸或本機 I/O 失敗，請求未送出 | 看 `message`；修好再試 |
| `CLI_RESULT_UNKNOWN` | 請求已送出但沒收到可驗證的回執 | 先查對應狀態或 operation，不自動重送 |

## 連線與認證

`PERSISTENT_PROFILE_NOT_FOUND`、`PERSISTENT_PROFILE_AUTH_INVALID`、`MCP_CONNECTION_AUTH_*`、`PERSISTENT_LISTENER_NOT_READY`、`MCP_RUNTIME_DESCRIPTOR_STALE`。這些通常對應到 GUI 的 Expose／Rotate／Revoke／port 變更或後端重啟。請使用者到 **Agent Integration** 檢查全域開關、profile 是否 exposed、是否過期或被撤銷、port 是否被占用（**Retry**）。不要自己猜 URL 或 token。

## 工作身分

| `code` | 意義 |
| --- | --- |
| `OWNER_KEY_REQUIRED` | 這個工具需要已綁定的工作 |
| `OWNER_KEY_INVALID` | key 失效（如後端重啟或工作結束）；`status` 若附 `next_action.command: "resume"`，直接以原 work 和工作區執行 `resume` |
| `OWNER_BOOTSTRAP_KEY_REQUIRED`／`OWNER_BOOTSTRAP_CONFLICT` | 首次綁定需要或衝突 idempotency key |
| `OWNER_LIMIT_REACHED` | 這條連線的工作數到上限 |
| `WORKSPACE_SELECTION_REQUIRED` | 尚未選工作區；不是權限失敗 |
| `WORKSPACE_NOT_FOUND`／`WORKSPACE_NOT_ALLOWED` | 工作區不存在；連線範圍不允許（Single workspace） |
| `WORKSPACE_OCCUPIED` | 另一個 writer 持有；回 `evictable_sessions` |
| `WORKSPACE_SWITCH_IN_FLIGHT` | 切換或查詢進行中；完成後再試 |
| `WORKSPACE_RECOVERY_REQUIRED` | 需要恢復；請使用者到 GUI 處理 |

## 跨工作區快照讀取

`CROSS_WORKSPACE_READ_NOT_AVAILABLE`（非 multi-workspace）、`CROSS_WORKSPACE_TARGET_REQUIRED`、`CROSS_WORKSPACE_READ_FORBIDDEN`（能力未獲准）、`CROSS_WORKSPACE_TARGET_NOT_FOUND`、`SOURCE_SNAPSHOT_MISMATCH`（來源身分已變，回 `source`）、`SOURCE_CHANGED_DURING_READ`（讀取期間變更，回 `source_before`／`source_after`）、`CROSS_WORKSPACE_READ_POLICY_VIOLATION`。全部帶 `binding_unchanged: true`：目前的寫入端綁定沒有被改動。

## 診斷包匯出

`export_issue_diagnostics` 的失敗回執。完整或部分匯出都是退出碼 `0`。

| `code` | 退出碼 | 意義 | 處理 |
| --- | --- | --- | --- |
| `CLI_TOOL_UNAVAILABLE` | `4` | 這個桌面版本沒有這項能力，或契約不是未綁定可用的寫入能力 | 請使用者更新 Lantide Data 桌面端；不要改用工作區匯出或綁定 |
| `CAPABILITY_NOT_FOUND` | `4` | 這條連線的授權看不到這項能力 | 請使用者檢查 Agent Integration 的連線範圍；不要提升權限 |
| `ISSUE_DIAGNOSTICS_BRIDGE_UNAVAILABLE` | `4` | 桌面沒在跑，或沒接手這次請求 | 請使用者啟動 Lantide Data 後再試 |
| `ISSUE_DIAGNOSTICS_BUSY` | `1` | 另一個診斷匯出還在進行 | 等它結束再試 |
| `ISSUE_DIAGNOSTICS_WRITE_FAILED` | `1` | 桌面寫不出 ZIP | 回報失敗；不要宣稱有路徑 |
| `ISSUE_DIAGNOSTICS_RESULT_UNKNOWN` | `1` | 桌面接了請求但沒確認結果 | 不自動重送；先看本機診斷目錄 |
| `INVALID_CAPABILITY_ARGUMENTS` | `1` | 開關不是布林值，或夾帶了工作區身分欄位 | 依 `validation_error` 修正；不要帶工作區參數 |

## 治理與生命週期

| 類別 | 代碼 |
| --- | --- |
| 核准 | `EXECUTE_APPROVAL_REQUIRED`、`ADMIN_OPERATION_REVIEW_REQUIRED`、`REVIEW_EXPIRED`、`REVIEW_NOT_FOUND` |
| Plan | `PLAN_NOT_EXECUTING`、`PLAN_DEPRECATED`、`PLAN_APPROVAL_STALE`、`PLAN_REVISION_STALE`、`PLAN_NOT_STOPPABLE`、`PLAN_ALREADY_EXECUTED`、`PLAN_DEPRECATION_CONFIRMATION_REQUIRED`、`PLAN_DEPRECATION_INCOMPLETE`、`PLAN_COMPLETION_REF_REQUIRED` |
| 正式步驟 | `EXECUTION_PLAN_REF_INVALID`、`EXECUTION_PLAN_REF_STALE`、`PURPOSE_REQUIRED`、`FORMAL_AND_POST_EXECUTION_REF_CONFLICT` |
| Report | `REPORT_EXECUTING_PLAN_REQUIRED`、`REPORT_EXECUTING_PLAN_AMBIGUOUS`、`REPORT_WRITE_BLOCKED_WHILE_PLAN_EXECUTING`、`REPORT_CONTRACT_INVALID`、`REPORT_CONTRACT_STALE`、`REPORT_EVIDENCE_NOT_LINKED`、`ARTIFACT_VERIFICATION_REQUIRED`、`ARTIFACT_SECTION_MAP_INVALID` |
| 產物 | `PROJECT_WRITE_BLOCKED`、`WRONG_TOOL`、`RESOLVE_FAILED`、`FILE_REF_NOT_FOUND` |
| 查詢 | `SQLSERVER_CROSS_SOURCE_REQUIRES_MATERIALIZATION`、`SQLSERVER_LARGE_REMOTE_WARNING_REQUIRED`、`TAB_CACHE_NOT_READY` |

帶 `failure_kind` 的錯誤要依 `failure_kind` 分支（它是穩定的），`code` 只是粗分類；`edit_index`（從 1 開始）指出失敗的那一筆編輯。

## 恢復原則

1. 先 `status`：它不會建立、切換或撤銷任何東西。
2. `CLI_RESULT_UNKNOWN` 不重送；查 `operation_id`、`review_id`、`export_id`、`import_id` 對應的狀態。`ISSUE_DIAGNOSTICS_RESULT_UNKNOWN` 也一樣：先看本機診斷目錄。
3. 首次 `bind` 沒拿到回執時，只有**同 profile、同 work、同參數**的明確重試會沿用原本的 idempotency key。
4. 切區逾時先 `resume` 核對，不要直接再 `switch` 到別處。
5. 退出碼 `2` 是流程的一部分，不是故障：到 GUI 處理，再查結果。
6. 不確定就問使用者；不要用「最新的一份」或另一個工具替代缺失的狀態。
