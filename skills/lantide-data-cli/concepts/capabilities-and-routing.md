# 能力與路由

Lantide 的工具目錄有兩層：**精簡固定目錄**（core）與**完整能力集**（長尾）。All workspaces 連線的 `tools/list` 只給精簡目錄，而且選區前後不變；長尾能力要用搜尋加 invoker 觸達。CLI 把這兩層包在 `describe` 與 `call` 裡。

## 精簡目錄

Execute／Admin 連線的核心工具：

`add_plan`、`add_report`、`focus_project`、`get_analysis_context`、`invoke_read_capability`、`invoke_write_capability`、`list_project_files`、`list_projects`、`load_skill`、`open_artifact`、`patch_plan`、`patch_report`、`query_result`、`read_applicable_knowledge`、`read_artifact`、`read_artifact_evidence_chain`、`read_schema`、`read_skill_resource`、`read_workspace_manifest`、`record_analysis_note`、`run_query`、`search_capabilities`、`show_tables`、`validate_query`。

Observe 連線少了寫入與執行類（`add_plan`、`add_report`、`patch_plan`、`patch_report`、`record_analysis_note`、`run_query`、`validate_query`）。另外 All workspaces 連線會有 `select_workspace`、`create_workspace_and_select`（Admin）、`list_available_workspaces`、`get_workspace_overview`、`list_workspace_projects` 這組綁定與探索工具。

## `describe` 與 `call` 的路由

`describe NAME` 回兩塊：

- `direct`：這個名稱在目前目錄裡的即時項（名稱、說明、`inputSchema`）。
- `capability`：`search_capabilities` 找到的 descriptor。

`call NAME` 的路由規則：

| 情況 | 實際呼叫 |
| --- | --- |
| `NAME` 在目錄裡 | 直接呼叫 `NAME` |
| 不在目錄，`invocation=read` | [`invoke_read_capability`](../tools/invoke_read_capability.md)`(capability_id, arguments)` |
| 不在目錄，`invocation=write` | [`invoke_write_capability`](../tools/invoke_write_capability.md)`(capability_id, arguments)` |
| 加了 `--in TARGET` | `invoke_read_capability` + `target_workspace_id` + `expected_source` |

兩條路都走同一份原始工具 schema 與政策；invoker 不會提高 access mode，也不會跳過確認、證據、生命週期或稽核。CLI 會擋掉直接呼叫 `invoke_read_capability`／`invoke_write_capability`。

## Descriptor 欄位

| 欄位 | 意義 |
| --- | --- |
| `capability_id` | `lantide.tool.<tool_name>` |
| `invocation` | `direct`（核心或 `direct_only`）、`read`（`side_effect=none`）、`write`（其他） |
| `side_effect` | `none`、`workspace_write`、`external_write`、`admin` |
| `workspace_read_scope` | `bound_only` 或 `cross_workspace_snapshot`（可搭配 `--in`） |
| `direct_only` | 只能走直接工具，不能經 invoker |
| `availability`／`binding_state` | `bound`／`unbound`；未綁定時會標 `available_before_selection`、`restricted_before_selection`、`workspace_selection_required` |
| `risk`、`requires_confirmation`、`preconditions` | 風險與前置條件提示 |
| `input_schema` | 呼叫時的參數契約 |
| `execution_contract` | 查詢類工具會附帶「不帶 plan ref 是探索、帶 plan ref 是正式證據」的說明 |

`describe` 會加 `include_contract=true`，高頻工具會多回 `output_schema`、`result_guidance`、`input_examples`。這些欄位是條件性的：錯誤或待核准的回覆可能沒有成功欄位。

## 搜尋規則

`search_capabilities` 一次只搜**一個動作**，用「動作 + 對象」的簡短中英文描述，例如 `compare average revenue between two independent customer groups`。不要只搜 `test`、`report`、`add`、`analysis`。

- `domain` 是選填的單一分類（`workspace`、`project`、`query`、`statistics`、`plan`、`report`、`html`、`skill`、`reference`、`mcp_source`、`export`、`governance`、`admin`、`artifact`）；不確定就省略。篩選後無結果，去掉 `domain`、把動作寫得更具體再搜一次。
- `side_effect` 篩的是**目標能力**，不是搜尋本身；探索時維持 `any`。
- `limit` 最多 10。
- 搜尋永遠不執行能力，也不會解鎖工作區綁定的工具。

## 未綁定時

`search_capabilities` 在未綁定時可用，但只會回報 `binding_state`，不會讓工作區工具變成可呼叫。`load_skill` 在未綁定時只允許 `lantide:workspace-portability`；其他 Skill 要先選工作區。未綁定時能完成的寫入類流程有兩個：**新工作區匯入**（`import_new`），以及不屬於任何工作區的應用層能力（見下方）。

## 應用層能力

`export_issue_diagnostics` 不屬於任何工作區：它不在精簡目錄裡，只在 **All workspaces · Admin** 連線的 `search_capabilities` 投影中出現（未選區時 `binding_state=available_before_selection`、`invocation=write`），而且只能透過 `invoke_write_capability` 執行。它不需要 `bind`／`resume`，不帶 `owner_key`；CLI 把它列在 `APP_CAPABILITIES`，在讀取工作狀態之前就分流，並拒絕所有工作區旗標。可用性只看連線授權，與用 CLI 或 MCP 呼叫無關。用途與限制見 [A07 診斷包匯出](../scenarios/A07-troubleshooting.md)。

## 指引資源

`guide read lantide://…` 走 MCP `resources/read`，不需要 work：

| URI | 何時讀 |
| --- | --- |
| `lantide://external_agent_playbook` | `get_analysis_context` 回報 `methodology.playbook.must_read=true`，或入口路線不在目前 context |
| `lantide://agent-guide/orientation`、`product-map` | 要說明產品或這條連線的能力 |
| `lantide://agent-guide/working-patterns` | 要推薦工作方式（雙開／單開） |
| `lantide://agent-guide/connection-setup`、`objects` | 使用者要新連線；或要解讀貼上的 `lantide_object` |
| `lantide://agent-guide/methodology` | 不熟悉 Skill 的探索與載入 |
| `lantide://agent-guide/planning`、`execution`、`reports`、`annotations`、`html` | 對應階段的寫作與執行規則 |
| `lantide://agent-guide/artifacts`、`history`、`knowledge`、`administration`、`connections` | 讀寫產物、接續與交接、知識、治理操作 |
| `lantide://multi_workspace_state`、`lantide://current_state` | All workspaces 連線的綁定狀態與相容查閱 |
| `lantide://recommended_next_steps`、`project_index` | 單一工作區連線的相容、恢復或深入查閱 |

入口只給路線；任務指引要在觸發時才讀，不要全部抓下來。讀過不代表取得核准。

`guide` 不帶 work，也不會帶 owner key：All workspaces 連線未綁定時只能讀上表的 app-owned 資源，其他 URI 會回 `WORKSPACE_SELECTION_REQUIRED`。工作區內容（manifest、變更、artifact）要用帶身分的工作工具讀，不要依賴 `resources/read`。

## Skill

`list_skills` 看 metadata；`load_skill(skill_id)` 載入主文；`read_skill_resource(skill_id, relative_path)` 讀已索引的資源。Skill 是共用方法論，不是 MCP 授權。

- `loaded_in_session` 與 `session.loaded_skills` 是後端讀取收據，**不代表模型還持有文本**；context 被壓縮後要重新載入。
- Skill 改版或回 `SKILL_CATALOG_STALE` 時，用 `list_skills(refresh_catalog=true)` 再載入新 digest。
- 指令預算用盡時，`list_skills(refresh_catalog=true, reset_loaded=true)` 只清本 session 的收據與預算，不會選區、踢除、改工具、重跑查詢或重設 Plan 核准。

外部 Agent 不會看到 `activate_*` 這類內部工具；統計、HTML 直接搜尋目標能力即可。
