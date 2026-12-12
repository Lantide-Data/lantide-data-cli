# A02 探索能力

**目標**：在使用某個 Lantide 能力之前，確認這條連線現在有哪些工具、它們的即時契約，以及這個任務該讀哪些指引與 Skill。
**連線**：任意；未綁定時只有探索讀取與 Skill 讀取可用。
**工具**：[`get_analysis_context`](../tools/get_analysis_context.md)、[`search_capabilities`](../tools/search_capabilities.md)、[`list_skills`](../tools/list_skills.md)、[`load_skill`](../tools/load_skill.md)、[`read_skill_resource`](../tools/read_skill_resource.md)；CLI 的 `describe`、`guide`。

## 前置條件

- 已完成 [A01](A01-setup.md)，profile 可用。
- 知道這條連線的 `access_mode` 與 `connection_scope`：`bash ./lantide.sh status`。

## 流程

1. 查一個工具的即時契約。`describe` 會同時查目錄與 capability：

   ```bash
   bash ./lantide.sh describe read_artifact --work review
   ```

   回執有 `tool_name`，以及 `direct`（目錄項：說明與 `inputSchema`）和／或 `capability`（descriptor）。兩者都沒有就是 `CLI_TOOL_UNAVAILABLE`（退出碼 4）。

2. 用「動作 + 對象」搜尋長尾能力，一次只搜一個動作：

   ```bash
   bash ./lantide.sh call search_capabilities '{"query":"edit CSS styles of an existing HTML report","domain":"html","limit":5}' --work review
   ```

   回執的 `capabilities[]` 每筆要看：
   - `tool_name`、`capability_id`（`lantide.tool.<tool_name>`）、`input_schema`。
   - `invocation`：`direct`、`read`、`write`。
   - `side_effect`：`none`、`workspace_write`、`external_write`、`admin`。
   - `workspace_read_scope`：`bound_only` 或 `cross_workspace_snapshot`。
   - `availability` 與 `binding_state`：`available_before_selection`、`restricted_before_selection`、`workspace_selection_required`。
   - `risk`、`requires_confirmation`、`preconditions`；查詢類會附 `execution_contract`。
   - `include_contract=true` 時，高頻工具會多回 `output_schema`、`result_guidance`、`input_examples`。

3. 取得任務路由。`task_hint` 寫使用者這次要做的事（最多 1000 字，不含憑證或文件全文）：

   ```bash
   bash ./lantide.sh call get_analysis_context '{"task_hint":"create analysis plan for monthly revenue"}' --work review
   ```

   看 `task_guidance`：`matched`、`routes[]`（`id`、`when`、`guides`、`skills`、`boundary`）、`guide_uris`、`skill_ids`、`skill_load_scope`、`reading_rule`。路由只說「該讀什麼」，不是授權，也不要求全部載入。

4. 在觸發時讀對應的指引，不要全部抓下來：

   ```bash
   bash ./lantide.sh guide read lantide://agent-guide/planning
   bash ./lantide.sh guide read lantide://agent-guide/product-map
   ```

   All workspaces 連線未綁定時，`guide` 只接受 `lantide://external_agent_playbook`、`lantide://agent-guide/<topic>`、`lantide://multi_workspace_state`、`lantide://current_state`；其他 URI 回 `WORKSPACE_SELECTION_REQUIRED`。

5. 需要方法論時：

   ```bash
   bash ./lantide.sh call list_skills --work review
   bash ./lantide.sh call load_skill '{"skill_id":"lantide:plan-authoring"}' --work review
   bash ./lantide.sh call read_skill_resource '{"skill_id":"lantide:plan-authoring","relative_path":"references/optional-visuals.md"}' --work review
   ```

   `load_skill` 回主文與資源索引；只讀它點名的資源。`loaded_in_session`、`session.loaded_skills` 是後端讀取收據，**不代表模型還持有文本**。

6. 統計與 HTML 沒有 `activate_*` 這類內部工具：直接以 `domain` 為 `statistics` 或 `html` 搜尋目標能力。

## 分支

| 情況 | 處理 |
| --- | --- |
| `describe` 回 `CLI_TOOL_UNAVAILABLE` | 用 `search_capabilities` 找正確名稱；不要自己猜別名 |
| `invocation` 為 `direct` | CLI 直接呼叫該工具 |
| `invocation` 為 `read`／`write` | CLI 自動走對應 invoker；不要自己呼叫 `invoke_read_capability`／`invoke_write_capability` |
| 搜尋結果含 `skills[]` | Skill 只能用 `load_skill`；不能用 invoker |
| 加了 `domain` 卻無結果 | 去掉 `domain`、把動作寫更具體，再搜一次 |
| `binding_state` 為 `workspace_selection_required` | 先選工作區（[A03](A03-locate-and-switch-workspace.md)）；搜尋本身不解鎖工具 |
| 未綁定時要載入 Skill | 只有 `lantide:workspace-portability` 可讀；其他要選工作區後 |
| Skill 改版或回 `SKILL_CATALOG_STALE` | `list_skills '{"refresh_catalog":true}'`，再載入新 digest |
| 指令預算用盡 | `list_skills '{"refresh_catalog":true,"reset_loaded":true}'`；只清本 session 的收據，不影響綁定與 Plan 核准 |
| context 被壓縮後 | 即使收據與入口版本相符，也要重新載入需要的指引與 Skill |
| `guide` 帶了 `--work` 或 `--expect-workspace` | `CLI_USAGE`：`guide` 不使用工作身分 |
| 連線是 Observe | 目錄裡沒有寫入與執行類工具；這是 mode 上限，不是故障 |

## GUI 地標

- Access mode 與 scope 由使用者在 **Agent Integration** 選擇；外部 Agent 不能透過 MCP 調整。缺能力是 mode 的問題時，請使用者在那裡改連線。
- **External MCP Activity** 可核對實際發生了哪些 resource read 與 tool call。

## 完成

- `describe` 退出碼 `0`，回執含 `direct` 或 `capability`，且 `input_schema`／`inputSchema` 足以組出參數。
- 搜尋回執 `count` 大於 0，且目標 `tool_name` 在其中。
- `task_guidance.matched` 為 `true` 時，已列出 `routes[].id` 與 `guide_uris`。
- 讀過的指引與 Skill 有實際內容在目前 context 中，而不是只有 metadata 或收據。

## 未完成

- 只列出工具名稱，沒有讀契約就開始呼叫。
- 把 `loaded_in_session` 當成「模型還記得」。
- 把讀過指引或 Skill 當成 Plan 核准或執行授權。
- 用 `write` 路由去呼叫唯讀能力，或反過來。
- 把搜尋結果的 `skills[]` 當成可 invoke 的能力。

## 相關

- [A01 設定連線](A01-setup.md)、[A03 定位與切換工作區](A03-locate-and-switch-workspace.md)、[A06 跨工作區快照讀取](A06-cross-workspace-snapshot-read.md)
- [D03 工作筆記與 Skill](D03-work-notes-and-skills.md)
- [能力與路由](../concepts/capabilities-and-routing.md)
