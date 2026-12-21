# B04 MCP 來源設定

**目標**：建立、修改、測試與移除工作區的 MCP 資料來源設定，並在需要時把來源提升為全域範本。
**連線**：Admin（`mcp_upsert_source`、`mcp_test_source_draft`、`mcp_remove_source`、`mcp_list_global_sources`、`mcp_promote_source_to_global` 只有 Admin）。需要已綁定的 work。
**工具**：[`admin_read_mcp_server_config`](../tools/admin_read_mcp_server_config.md)、[`mcp_test_source_draft`](../tools/mcp_test_source_draft.md)、[`mcp_upsert_source`](../tools/mcp_upsert_source.md)、[`mcp_test_source`](../tools/mcp_test_source.md)、[`mcp_connect_source`](../tools/mcp_connect_source.md)、[`mcp_disconnect_source`](../tools/mcp_disconnect_source.md)、[`mcp_remove_source`](../tools/mcp_remove_source.md)、[`mcp_list_global_sources`](../tools/mcp_list_global_sources.md)、[`mcp_promote_source_to_global`](../tools/mcp_promote_source_to_global.md)

## 前置條件

- 使用者已給出來源型態（`stdio` 或 `http`）、端點或啟動指令，以及需要的認證方式。
- 密文（token、標頭值）由使用者提供；工具不會回顯它們。Admin 連線要先在對話確認意圖。
- 知道 `alias`：它是工作區內的 handle，改名會讓歷史拖入的 token 失效。

## 流程

1. 讀目前的 MCP 設定、認證狀態與 GUI 引導。

```bash
bash ./lantide.sh call admin_read_mcp_server_config --work review
```

2. 先用草稿測試連通性，不保存。新來源省略 `alias`，帶 `transport` 與端點或指令；既有來源帶 `alias` 當基底。含密文的請求寫進私有檔再傳，不要放上命令列。

```bash
bash ./lantide.sh call mcp_test_source_draft @draft.json --work review
```

`draft.json`（新來源的形狀）：

```json
{"transport":"http","url":"https://warehouse.internal/mcp","authorization":{"mode":"replace","value":"<token>"}}
```

3. 測通後保存。`mode` 為 `create` 或 `update`；`command`、`authorization`、`headers` 都是 `{"mode":"preserve|replace|clear","value":…}`，不動就 `preserve`。

```bash
bash ./lantide.sh call mcp_upsert_source @request.json --work review --expect-workspace sales
```

`request.json` 在草稿的欄位之外加 `mode`、`alias` 與 `user_confirmation_summary`。保存會讓舊 runtime 失效，**連線要另外再建立**。

4. 連線並用已保存的憑證複測。

```bash
bash ./lantide.sh call mcp_connect_source '{"alias":"warehouse"}' --work review --expect-workspace sales
bash ./lantide.sh call mcp_test_source '{"alias":"warehouse"}' --work review
```

5. 停用或移除。

```bash
bash ./lantide.sh call mcp_disconnect_source '{"alias":"warehouse"}' --work review --expect-workspace sales
bash ./lantide.sh call mcp_remove_source '{"alias":"warehouse","purge_tables":false,"user_confirmation_summary":"使用者確認移除來源，保留已物化表"}' --work review --expect-workspace sales
```

`mcp_disconnect_source` 只斷 runtime，設定與已物化的表都留著。`mcp_remove_source` 刪設定；`purge_tables` 預設 false，已物化的表會保留。

6. 提升為全域範本（Admin）。

```bash
bash ./lantide.sh call mcp_list_global_sources --work review
bash ./lantide.sh call mcp_promote_source_to_global '{"alias":"warehouse"}' --work review --expect-workspace sales
```

提升會把來源注入所有工作區；同名設定**跳過、不覆蓋**；新工作區會繼承範本。它不做確認、連線或物化，要逐工作區看 `results`。

## 分支

| 情況 | 怎麼做 |
| --- | --- |
| 新來源 vs 既有來源 | `mcp_upsert_source` 的 `mode`；草稿測試時新來源不帶 `alias` |
| 只想換密文 | `authorization`／`headers` 用 `replace`；其他欄位 `preserve` |
| 要清掉密文 | `clear` |
| 下載型回應 | 來源設定另有 `download_hosts`；HTTPS 與來源 host 白名單通過後，常規私網單播位址預設放行（回環／link-local／多播／保留位址仍阻擋）。`MCP_DOWNLOAD_ALLOWED_PRIVATE_CIDRS` 已不再讀取，舊 `download_private_cidrs` 設定可保留但不再是放行條件；拉表流程見 [B05](B05-remote-refresh.md) |
| 使用者拖入來源 token | 拖入本身不是探索或重連的請求；不要只因為拖入就 `mcp_connect_source`（[A04](A04-dropped-object.md)） |
| 需要 `configuration_confirmation` | 工具回要求時，帶 `{"confirmed":true,"config_digest":"<digest>"}`；digest 以回執為準 |
| 退出碼 `4` | 這條連線沒有這個能力；確認 access mode |

## GUI 地標

- MCP 來源的側邊欄管理介面：使用者可以在那裡檢視與輸入密文。
- **Data** 側邊欄：來源連上後的狀態與已物化的表。
- `admin_read_mcp_server_config` 回傳的 GUI bootstrap 指引：需要使用者操作時的依據。

## 完成

- `mcp_upsert_source` 回執 `status` 為 ok；`mcp_test_source` 用已保存憑證測通。
- `mcp_connect_source` 成功後，來源在 **Data** 側邊欄顯示為已連線。
- 提升全域後，`mcp_list_global_sources` 出現該 `alias`，且 `results` 裡每個工作區的結果都看過。

## 未完成

- 只做了草稿測試，沒有 `mcp_upsert_source`。
- 保存後沒有重新 `mcp_connect_source`。
- `mcp_remove_source` 用了 `purge_tables: true`，但使用者其實要保留表。
- 提升全域後沒有檢查各工作區的 `results`，或同名來源被跳過而使用者不知道。

## 相關

- [B05 遠端探索與刷新](B05-remote-refresh.md)、[B01 讀 schema](B01-schema.md)
- [A04 解讀拖入的物件](A04-dropped-object.md)、[能力與路由](../concepts/capabilities-and-routing.md)
