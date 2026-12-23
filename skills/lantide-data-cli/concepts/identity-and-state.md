# 身分與狀態

CLI 用三個名稱描述「誰、用哪條連線、做哪一份工作」：

| 名稱 | 是什麼 | 決定什麼 |
| --- | --- | --- |
| Local CLI | 桌面提供的固定連線 | All workspaces · Admin |
| `--work` | 一份工作在本機的書籤 | 這份工作綁在哪個工作區、owner key 是什麼 |
| workspace | Lantide 後端的工作區 | 資料、連線、權限與安全邊界 |

同一個 profile 可以有多份 work；同一個 workspace 也可以被不同 work 綁定。profile 決定**能做什麼**（ Observe／Execute／Admin 與範圍），work 決定**正在做哪一份**。

## 狀態檔

狀態目錄預設是 Windows 的 `%LOCALAPPDATA%\Lantide CLI`、其他平台的 `~/.lantide-cli`；`LANTIDE_CLI_HOME` 可改指向自管目錄。目錄與檔案必須只有目前使用者能讀寫，否則 `CLI_PRIVATE_STATE_REQUIRED`。

| 檔案 | 內容 | 何時寫入 |
| --- | --- | --- |
| `work.<profile>.<work>.json` | `key`（owner key）、`workspace` | `bind` 成功、`switch` 完成、匯入完成 |
| `pending.<profile>.<work>.json` | 未完成綁定的意圖：`kind`、`target`、`fingerprint`、`idempotency` | 綁定或切區送出前 |
| `mutation.<profile>.<work>.lock` | 鎖目錄（內含 `pid`） | 設定與綁定類操作執行中 |


## owner key

owner key 是 Lantide 回給這份工作的**私有接續憑證**：

- 不是使用者身分，不是 Plan 核准，也不是權限提升。
- 同一個 profile 的 Agent 可以共用；profile 的 mode 與工作區範圍仍然適用。
- 重連與切換工作區沿用同一把 key；**後端重啟會讓它失效**，需要重新綁定，但已保存的 Plan 版本核准仍保留。
- 平常不顯示、不貼進聊天、不寫進 artifact、筆記或日誌。CLI 的輸出會遮蔽它。

CLI 每次工作呼叫都自動帶 `owner_key` 與 `expected_workspace_id`，所以不需要（也不能）在參數裡手動傳。

## 四個命令的分工

| 命令 | 前提 | 會不會改變綁定 | 用途 |
| --- | --- | --- | --- |
| `status` | 不需要已保存的 work | 不會 | 看目前 context；也會回報未完成的本機轉移 |
| `bind WS` | 這個 work **還沒有** key | 會：建立新綁定 | 只給新工作 |
| `switch WS` | 這個 work 已有 key | 會：同一份工作換工作區 | 保留 key、Plan 核准與待審紀錄 |
| `resume` | 這個 work 已有 key | key 失效時重綁原工作區；或收尾未完成的切區 | 核對工作區，不重放舊操作 |

`--expect-workspace` 核對的是**目前**工作身分，不是目標；和後端回報不同就以 `WORKSPACE_BINDING_MISMATCH` 失敗。

已保存的 work 不能再 `bind`（`CLI_WORK_EXISTS`）；沒有 key 的 work 不能 `switch` 或 `resume`（`CLI_WORK_MISSING`）。key 遺失時**要求明確交接**。已保存的 key 失效時，由 `resume` 嘗試重綁原工作區，保留 work 名稱但回 `binding: "recreated"` 標明是新的後端工作身分。

## 多工作與並行會話（怎麼決定 `--work`）

- **獨立工作**：指定專屬 `--work <任務或工作區短名>`（例如 `--work sales-q4`），不要共用 `default` 或照抄範例裡的 `review`；需要不干擾桌面當前畫面時，在 `bind`／`switch` 加 `--keep-gui`。
- **接續或交接既有工作**：沿用原本的 `--work` 並先執行 `resume`，不要另起新名稱假裝接續。
- **窄例外：同一工作區分跑不同 Plan**。只有明確分工後，才在同一台機器、同一 Local CLI profile 和私有狀態目錄下共用已綁定的 `--work`。各 session 先用 `status --work WORK --expect-workspace WS` 確認綁定；並行期間不 `bind`、不 `switch`。正常的 `resume` 只讀核對，不拿鎖；只有在需要處理失效 key 或未完成的綁定操作時，才會與其他綁定操作互斥。若收到 `CLI_WORK_BUSY`，等操作結束再用 `status` 核對；需要恢復時只由一個 session 處理。
  - 共用的是同一個 writer owner，**不是多個獨立 writer**，綁定鎖不會替一般操作排隊。每份 Plan 指派一個寫入 session；各自使用明確的 `execution_plan_ref`、`result_id`、快取名稱和操作鍵。不並行修改同一份檔案或工作區設定。
- **遇到 `CLI_WORK_EXISTS` 或 `status` 顯示已綁到其他工作區**：確認是否為同一份工作；若不是，不要用 `switch` 搶蓋別人的 work，另取名稱再檢查目標工作區是否可綁。
- **不同 owner 的寫入限制**：不同 `--work` 綁到**不同工作區**時可並行；同一工作區同一時間只允許一個 writer owner，第二個獨立 owner 會收到 `WORKSPACE_OCCUPIED`。只需查另一個工作區的資料時，用 `--in`（[A06](../scenarios/A06-cross-workspace-snapshot-read.md)）。

## 三件事互不推論

- **工作區選擇**（`bind`／`switch`）：這份工作在哪個資料與安全邊界裡。
- **專案 focus**（`focus_project`）：GUI 與導覽的目前專案；不是權限，也不是工作區選擇。
- **Plan 核准**：跟著 Plan 的保存版本；切區、重連都不撤銷，Plan 內容改變就失效。

任何一件都不會因為另一件而自動改變。

## 未綁定時

All workspaces 連線每次 initialize 都從未綁定開始。CLI 在未綁定時只放行：

- 探索讀取：`list_available_workspaces`、`get_workspace_overview`、`list_workspace_projects`、`search_capabilities`、`get_analysis_context`。
- Skill 讀取：`list_skills`、`load_skill`、`read_skill_resource`（伺服器此時只允許 app-owned 的 `lantide:workspace-portability`）。
- 新工作區匯入：`prepare_workspace_import`（必須 `action="import_new"` 並帶穩定的 `idempotency_key`）及其後續 `plan_workspace_import`／`get_workspace_import`／`apply_workspace_import`／`cancel_workspace_import`（帶 `import_id`）。

其他工具會回 `WORKSPACE_SELECTION_REQUIRED`；這不是權限失敗。詳見 [A03](../scenarios/A03-locate-and-switch-workspace.md)。

## 佔用與踢除

目標工作區已有另一個 writer session 時，`bind`／`switch` 會回 `WORKSPACE_OCCUPIED` 與 `evictable_sessions`（`session_id`、`owner_kind`、`display_name`）。CLI 不接受 `evict_session_ids`：請使用者在自己的對話確認，並到 **Agent Integration** 處理該 session（**Disconnect session**、**Resolve conflict**，或 Header 的 link-off）。系統不會靜默搶占；被踢除的 session 結束，但 profile 的 expose 與 token 設定仍保留。

## 交接

使用者明確要求把工作交給另一個 Agent 時：

1. 原 Agent 透過使用者選的私有管道提供 owner key、目前工作區與簡短進度。
2. 接手者用**同一份本機狀態**，先 `resume` 讀回目前進度與工作區綁定，再依回傳的 context 工作。
3. 原 Agent 停手，避免同時切區或寫入。

共用不等於獨占移交；把 key 放進 artifact 或產品日誌會讓它外洩到工作區。

## 鎖與殘留

`CLI_WORK_BUSY` 表示某個綁定操作還持有鎖。鎖目錄裡有 `pid`；先確認該程序已停止且屬於那次執行，再移除。移除本機狀態檔不會撤銷服務端 profile；要撤銷請到 GUI。
