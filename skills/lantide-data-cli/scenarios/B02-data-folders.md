# B02 資料夾

**目標**：把本機資料夾或雲端儲存綁進工作區，讓其中的檔案能被索引與查詢。
**連線**：Execute（Admin 操作走 GUI 核准）或 Admin（直接執行）。需要已綁定的 work。
**工具**：[`admin_list_additional_folders`](../tools/admin_list_additional_folders.md)、[`admin_preview_additional_folder`](../tools/admin_preview_additional_folder.md)、[`admin_add_additional_folder`](../tools/admin_add_additional_folder.md)、[`admin_rebind_additional_folder`](../tools/admin_rebind_additional_folder.md)、[`admin_list_cloud_folders`](../tools/admin_list_cloud_folders.md)、[`admin_preview_cloud_folder`](../tools/admin_preview_cloud_folder.md)、[`admin_add_cloud_folder`](../tools/admin_add_cloud_folder.md)、[`admin_rebind_cloud_folder`](../tools/admin_rebind_cloud_folder.md)、[`admin_preview_bind_workspace_directory`](../tools/admin_preview_bind_workspace_directory.md)、[`admin_bind_workspace_directory`](../tools/admin_bind_workspace_directory.md)

## 前置條件

- 使用者已給出**絕對路徑**；該目錄在 Lantide 這台機器上存在、可讀，且在 Admin 允許的根目錄內。
- 已經確定這是哪一種：工作區的第一個本機資料夾、額外的本機根目錄（Additional Folder）、或雲端儲存（Cloud Folder）。
- 雲端：已有 provider 與結構欄位。憑證由使用者提供；Admin 連線可一次性代傳，Execute 連線一律在 GUI 輸入。
- Admin 連線要先在對話確認使用者的意圖，再執行。

## 流程

1. 看現況。

```bash
bash ./lantide.sh call admin_list_additional_folders --work review
bash ./lantide.sh call admin_list_cloud_folders --work review
```

2. 工作區還沒有本機資料夾：先 preview，再帶 `preview_id` 綁定主資料夾。

```bash
bash ./lantide.sh call admin_preview_bind_workspace_directory '{"directory_path":"D:\\data\\sales"}' --work review
bash ./lantide.sh call admin_bind_workspace_directory '{"directory_path":"D:\\data\\sales","preview_id":"<preview_id>","reason":"primary data folder"}' --work review --expect-workspace sales
```

綁定前先 `describe admin_bind_workspace_directory`；目前連線若提供 `idempotency_key`，替同一份已確認綁定請求記住並沿用同一個值。逾時先核對狀態，不要盲目重送。

3. Additional Folder：preview 時就決定 `action` 是 `create` 還是 `rebind`，再用同一組 `alias`、`directory_path`、`preview_id` 套用。

```bash
bash ./lantide.sh call admin_preview_additional_folder '{"alias":"archive","directory_path":"D:\\data\\archive","action":"create"}' --work review
bash ./lantide.sh call admin_add_additional_folder '{"alias":"archive","directory_path":"D:\\data\\archive","preview_id":"<preview_id>","reason":"2024-2025 archive"}' --work review --expect-workspace sales
bash ./lantide.sh call admin_rebind_additional_folder '{"alias":"archive","directory_path":"E:\\archive","preview_id":"<preview_id>"}' --work review --expect-workspace sales
```

4. Cloud Folder：preview 只收結構欄位，不收也不存憑證；套用時才帶 `preview_id`。

```bash
bash ./lantide.sh call admin_preview_cloud_folder '{"alias":"lake","provider":"s3","bucket":"analytics","prefix":"sales/","region":"ap-east-1","action":"create"}' --work review
bash ./lantide.sh call admin_add_cloud_folder '{"alias":"lake","provider":"s3","bucket":"analytics","prefix":"sales/","region":"ap-east-1","preview_id":"<preview_id>"}' --work review --expect-workspace sales
```

`provider` 為 `s3`、`oss`、`adls_gen2`、`azure_blob`、`azure_files`；各家的必填欄位不同（`bucket`／`endpoint`／`account`／`file_system`／`mounted_path`），以 `describe admin_preview_cloud_folder` 為準。整個 bucket 不帶 prefix 要明講 `allow_empty_prefix`。

5. 驗證來源已進入工作區。

```bash
bash ./lantide.sh call show_tables '{"source_kind":"initial_folder","binding":"D:/data/sales"}' --work review
bash ./lantide.sh call show_tables '{"source_kind":"folder","alias":"archive","source_id":"<source_id>","binding":"<binding>"}' --work review
```

## 分支

| 情況 | 怎麼做 |
| --- | --- |
| 工作區的第一個本機資料夾 | 用主資料夾工具；不要用 Additional Folder 工具 |
| 全新工作區 | 在 `create_workspace_and_select` 帶 `default_folder_path`，一次建立並綁定（[A03](A03-locate-and-switch-workspace.md)）；不要先建空工作區再綁 |
| Execute 連線 | 套用類工具回 `pending_approval`、`review_id`、`expires_at`，退出碼 `2`；使用者在 **Pending Admin approvals** 核准後，用 `get_gui_review` 確認是否已套用；不要重送 |
| Admin 連線 | 直接執行；讀回執裡的 `ADMIN_OPERATION_WARNING` 並保留 audit id |
| 需要憑證 | Execute 會丟棄密文，核准後開 **Connections** 由使用者補齊，補完才算完成；Admin 可一次性帶入 `secret_access_key`／`account_key`／`sas_token`，不回顯、不進審批或稽核 |
| 換根目錄 | 用 `rebind`，保留 `alias`；不要移除再新建 |
| preview 失敗 | 路徑不存在、不可讀或不在允許範圍；把原因告訴使用者，不要換路徑硬試 |
| 退出碼 `4` | 這條連線沒有這個能力；確認 access mode 與工作區綁定 |

## GUI 地標

- 頂端 **Pending Admin approvals**：Execute 連線的 Admin 操作；**Approve**／**Reject**／**Approve all**，逾時約 5 分鐘。
- **Connections**：需要補齊憑證時開啟的表單。
- **Data** 側邊欄：綁定後可看到來源與已索引的檔案。

## 完成

- 套用類呼叫回執 `status` 為 ok（Admin），或 `get_gui_review` 顯示該 `review_id` 已套用（Execute）。
- `show_tables` 用對應的 `source_kind` 列出該來源的檔案。
- **Data** 側邊欄出現同一個來源。

## 未完成

- 只做了 preview，沒有套用。
- 回執仍是 `pending_approval`（退出碼 `2`），或 `get_gui_review` 顯示未核准／已過期。
- Execute 連線的憑證 handoff 還停在 **Connections**。
- `admin_list_additional_folders`／`admin_list_cloud_folders` 看不到剛綁的 `alias`。
- `show_tables` 對該來源回空或錯誤。

## 相關

- [B01 讀 schema](B01-schema.md)、[B03 資料庫連線](B03-database-connections.md)、[B04 MCP 來源設定](B04-mcp-source-configuration.md)
- [A03 定位與切換工作區](A03-locate-and-switch-workspace.md)、[核准與生命週期](../concepts/approval-and-lifecycle.md)、[GUI 地標](../concepts/gui-landmarks.md)
