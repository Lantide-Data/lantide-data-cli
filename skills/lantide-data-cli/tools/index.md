# Lantide Data CLI 工具參考

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.6 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` 0.4.6）。請勿手改。

- 工具頁 166 頁：核心 21、長尾 137、綁定／探索 5、meta 3。
- Context-gated（只有帶 session context 才投影）77 頁；附結果契約 18 頁；可跨工作區快照讀取 13 頁。
- 內部專用工具（registry 有、外部投影永遠沒有）10 個，不生成本頁。
- 即時契約以 `describe` 與伺服器回執為準；本目錄是導航，不是授權。

## 維護

```bash
python lantide_cli_skill/scripts/generate_tool_reference.py
python lantide_cli_skill/scripts/check_tool_reference.py
```

在 repo 根目錄、用已安裝 backend 相依套件的直譯器執行。生成器只寫 `lantide_cli_skill/lantide-data-cli/tools/`；檢查器唯讀，會重新投影並比對磁碟內容、連結與套件完整性。

## 呼叫方式

```bash
bash ./lantide.sh call TOOL_NAME @request.json
```

- 在 `lantide-data-cli` 目錄執行；`request.json` 只放目標工具的參數。
- 路由：名稱在精簡目錄裡就直接呼叫；否則 CLI 用 `search_capabilities` 找到 `lantide.tool.<name>`，再走 `invoke_read_capability`（`invocation=read`）或 `invoke_write_capability`（`invocation=write`）。CLI 會拒絕直接呼叫這兩個 invoker。
- `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，不能寫在 `request.json`。
- 跨工作區快照讀取：`--in TARGET_WORKSPACE_ID`，可再加 `--snapshot ID`、`--source-workspace-id ID`。
- 綁定：`bind WORKSPACE_ID`（新工作）與 `switch WORKSPACE_ID`（同一工作切區）是 `select_workspace` 的捷徑；`resume` 用已保存的工作接續。加 `--keep-gui` 會帶 `activate_gui=false`，不改變可見的工作區。
- `bash ./lantide.sh tools`：列出目前連線的精簡目錄（即時）。

## 支援的連線範圍

| Access mode | Scope | Transports | 直接目錄（`tools/list`） | 搜尋能力數 |
| --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | persistent_native, native, stdio_bridge | 21 | 45 |
| `observe` | `multi_workspace` | persistent_native | 21 | 49 |
| `draft` | `single_workspace` | persistent_native, native, stdio_bridge | 25 | 75 |
| `execute` | `single_workspace` | persistent_native, native, stdio_bridge | 28 | 148 |
| `execute` | `multi_workspace` | persistent_native | 28 | 152 |
| `admin` | `single_workspace` | persistent_native, native, stdio_bridge | 29 | 155 |
| `admin` | `multi_workspace` | persistent_native | 29 | 163 |

直接目錄由 `build_multi_workspace_tool_descriptors` 產生，選區前後不變，兩種 scope 共用；搜尋能力由 `get_callable_tools` 與 `build_capability_descriptors` 產生，multi_workspace 才會多出綁定／探索的 bootstrap 能力。

## 目錄與盤點 fixture 對照

| Access mode | 盤點 fixture scope | fixture 工具數 | 線上目錄工具數 | 只在線上目錄 |
| --- | --- | --- | --- | --- |
| `observe` | `multi_workspace` | 21 | 21 | — |
| `draft` | `single_workspace` | 21 | 25 | get_workspace_overview, list_available_workspaces, list_workspace_projects, select_workspace |
| `execute` | `multi_workspace` | 28 | 28 | — |
| `admin` | `multi_workspace` | 29 | 29 | — |

fixture 的 draft 列是 single_workspace 的精簡投影，所以不含 bootstrap 工具；各模式有出現在 fixture 的工具，其 schema digest 都與本目錄一致。

## Meta 工具

- [invoke_read_capability](invoke_read_capability.md)：CLI 內部路由
- [invoke_write_capability](invoke_write_capability.md)：CLI 內部路由
- [search_capabilities](search_capabilities.md)：`direct`

三個 meta 工具的綁定標註見各頁的「標註」一節。

## 應用層能力

- [export_issue_diagnostics](export_issue_diagnostics.md)：`invoke_write_capability`；連線授權：admin（僅 multi_workspace）；不需要工作身分

應用層能力不在精簡目錄裡：CLI 先用 `search_capabilities` 確認契約，再以 `invoke_write_capability` 呼叫；不選工作區、不帶 `owner_key`，也不接受工作區旗標。可用性依連線授權（access mode／scope），與用 CLI 或 MCP 呼叫無關。

## 工具頁

| 工具 | 類別 | Domain | 副作用 | 直接目錄（模式） | 搜尋（模式） | CLI 路由 | Context-gated | 結果契約 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [add_plan](add_plan.md) | 核心（精簡目錄直接呼叫） | `plan` | `workspace_write` | draft、execute、admin | draft、execute、admin | `direct` | 否 | — |
| [add_reference](add_reference.md) | 長尾（搜尋 + invoker） | `reference` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [add_report](add_report.md) | 核心（精簡目錄直接呼叫） | `plan` | `workspace_write` | execute、admin | execute、admin | `direct` | 否 | — |
| [admin_add_additional_folder](admin_add_additional_folder.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_add_cloud_folder](admin_add_cloud_folder.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_attach_connection](admin_attach_connection.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | admin | `invoke_write_capability` | 是 | — |
| [admin_bind_workspace_directory](admin_bind_workspace_directory.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_create_sqlserver_connection](admin_create_sqlserver_connection.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_create_workspace](admin_create_workspace.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_detach_connection](admin_detach_connection.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_list_additional_folders](admin_list_additional_folders.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_list_cloud_folders](admin_list_cloud_folders.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_list_connections](admin_list_connections.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_list_workspaces](admin_list_workspaces.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_patch_knowledge](admin_patch_knowledge.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_preview_additional_folder](admin_preview_additional_folder.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_preview_bind_workspace_directory](admin_preview_bind_workspace_directory.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_preview_cloud_folder](admin_preview_cloud_folder.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_preview_sqlserver_connection](admin_preview_sqlserver_connection.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_read_connection_schema](admin_read_connection_schema.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_read_knowledge](admin_read_knowledge.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_read_mcp_server_config](admin_read_mcp_server_config.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_rebind_additional_folder](admin_rebind_additional_folder.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_rebind_cloud_folder](admin_rebind_cloud_folder.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_rebind_sqlserver_credential](admin_rebind_sqlserver_credential.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_reconnect_connection](admin_reconnect_connection.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_refresh_connection_schema](admin_refresh_connection_schema.md) | 長尾（搜尋 + invoker） | `admin` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [admin_remove_connection](admin_remove_connection.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | admin | `invoke_write_capability` | 是 | — |
| [admin_rename_project](admin_rename_project.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_rename_workspace](admin_rename_workspace.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [admin_test_connection](admin_test_connection.md) | 長尾（搜尋 + invoker） | `admin` | `admin` | — | admin | `invoke_write_capability` | 是 | — |
| [announce_html_report_ready](announce_html_report_ready.md) | 長尾（搜尋 + invoker） | `html` | `external_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [append_html_report_draft](append_html_report_draft.md) | 長尾（搜尋 + invoker） | `html` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [apply_workspace_import](apply_workspace_import.md) | 長尾（搜尋 + invoker） | `plan` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [archive_workspace_export](archive_workspace_export.md) | 長尾（搜尋 + invoker） | `export` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [begin_html_report_draft](begin_html_report_draft.md) | 長尾（搜尋 + invoker） | `html` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [cancel_workspace_export](cancel_workspace_export.md) | 長尾（搜尋 + invoker） | `export` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [cancel_workspace_import](cancel_workspace_import.md) | 長尾（搜尋 + invoker） | `artifact` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [claim_plan_approved](claim_plan_approved.md) | 長尾（搜尋 + invoker） | `plan` | `workspace_write` | — | admin | `invoke_write_capability` | 是 | — |
| [commit_html_report_draft](commit_html_report_draft.md) | 長尾（搜尋 + invoker） | `html` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [create_html_report](create_html_report.md) | 長尾（搜尋 + invoker） | `html` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [create_project](create_project.md) | 長尾（搜尋 + invoker） | `project` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [create_sql_tab](create_sql_tab.md) | 長尾（搜尋 + invoker） | `query` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [create_workspace_and_select](create_workspace_and_select.md) | 綁定／探索（僅可直接呼叫） | `workspace` | `admin` | admin | admin（僅 multi_workspace） | `direct` | — | — |
| [delete_html_chunk](delete_html_chunk.md) | 長尾（搜尋 + invoker） | `html` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [deprecate_plan](deprecate_plan.md) | 長尾（搜尋 + invoker） | `plan` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [edit_sql_tab](edit_sql_tab.md) | 長尾（搜尋 + invoker） | `query` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [export_issue_diagnostics](export_issue_diagnostics.md) | 長尾（搜尋 + invoker） | `report` | `external_write` | — | admin（僅 multi_workspace） | `invoke_write_capability` | — | 有 |
| [focus_project](focus_project.md) | 核心（精簡目錄直接呼叫） | `project` | `external_write` | observe、draft、execute、admin | observe、draft、execute、admin | `direct` | 否 | — |
| [get_analysis_context](get_analysis_context.md) | 核心（精簡目錄直接呼叫） | `artifact` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct` | 是 | — |
| [get_cache_source](get_cache_source.md) | 長尾（搜尋 + invoker） | `query` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [get_external_ref_import](get_external_ref_import.md) | 長尾（搜尋 + invoker） | `reference` | `none` | — | draft、execute、admin | `invoke_read_capability` | 否 | — |
| [get_gui_review](get_gui_review.md) | 長尾（搜尋 + invoker） | `governance` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 是 | — |
| [get_html_chunk_by_id](get_html_chunk_by_id.md) | 長尾（搜尋 + invoker） | `html` | `none` | — | observe、draft、execute、admin | `invoke_read_capability`、`invoke_read_capability`（`--in`） | 是 | — |
| [get_html_live_preview](get_html_live_preview.md) | 長尾（搜尋 + invoker） | `html` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 是 | — |
| [get_html_profile_contract](get_html_profile_contract.md) | 長尾（搜尋 + invoker） | `html` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 是 | — |
| [get_html_report_draft](get_html_report_draft.md) | 長尾（搜尋 + invoker） | `html` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 是 | — |
| [get_html_report_metadata](get_html_report_metadata.md) | 長尾（搜尋 + invoker） | `html` | `none` | — | observe、draft、execute、admin | `invoke_read_capability`、`invoke_read_capability`（`--in`） | 是 | — |
| [get_html_scripts](get_html_scripts.md) | 長尾（搜尋 + invoker） | `html` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 是 | — |
| [get_html_styles](get_html_styles.md) | 長尾（搜尋 + invoker） | `html` | `none` | — | observe、draft、execute、admin | `invoke_read_capability`、`invoke_read_capability`（`--in`） | 是 | — |
| [get_staged_html_export](get_staged_html_export.md) | 長尾（搜尋 + invoker） | `html` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [get_staged_result_export](get_staged_result_export.md) | 長尾（搜尋 + invoker） | `export` | `none` | — | execute、admin | `invoke_read_capability` | 是 | 有 |
| [get_workspace_export](get_workspace_export.md) | 長尾（搜尋 + invoker） | `export` | `none` | — | execute、admin | `invoke_read_capability` | 是 | 有 |
| [get_workspace_import](get_workspace_import.md) | 長尾（搜尋 + invoker） | `artifact` | `none` | — | execute、admin | `invoke_read_capability` | 是 | — |
| [get_workspace_overview](get_workspace_overview.md) | 綁定／探索（僅可直接呼叫） | `workspace` | `none` | observe、draft、execute、admin | observe（僅 multi_workspace）、execute（僅 multi_workspace）、admin（僅 multi_workspace） | `direct` | — | — |
| [insert_html_chunk](insert_html_chunk.md) | 長尾（搜尋 + invoker） | `html` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [invoke_read_capability](invoke_read_capability.md) | Meta（搜尋與 invoker） | `artifact` | `none` | observe、draft、execute、admin | — | CLI 內部路由 | — | — |
| [invoke_write_capability](invoke_write_capability.md) | Meta（搜尋與 invoker） | `artifact` | `workspace_write` | observe、draft、execute、admin | — | CLI 內部路由 | — | — |
| [link_external_delivery](link_external_delivery.md) | 長尾（搜尋 + invoker） | `report` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [list_analysis_notes](list_analysis_notes.md) | 長尾（搜尋 + invoker） | `artifact` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [list_available_workspaces](list_available_workspaces.md) | 綁定／探索（僅可直接呼叫） | `workspace` | `none` | observe、draft、execute、admin | observe（僅 multi_workspace）、execute（僅 multi_workspace）、admin（僅 multi_workspace） | `direct` | — | — |
| [list_external_deliveries](list_external_deliveries.md) | 長尾（搜尋 + invoker） | `report` | `none` | — | observe、draft、execute、admin | `invoke_read_capability`、`invoke_read_capability`（`--in`） | 否 | — |
| [list_gui_reviews](list_gui_reviews.md) | 長尾（搜尋 + invoker） | `governance` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 是 | — |
| [list_project_files](list_project_files.md) | 核心（精簡目錄直接呼叫） | `project` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct`、`invoke_read_capability`（`--in`） | 否 | — |
| [list_projects](list_projects.md) | 核心（精簡目錄直接呼叫） | `project` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct`、`invoke_read_capability`（`--in`） | 否 | — |
| [list_query_steps](list_query_steps.md) | 長尾（搜尋 + invoker） | `query` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [list_skills](list_skills.md) | 長尾（搜尋 + invoker） | `skill` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 是 | — |
| [list_sql_tab](list_sql_tab.md) | 長尾（搜尋 + invoker） | `query` | `none` | — | observe、draft、execute、admin | `invoke_read_capability`、`invoke_read_capability`（`--in`） | 否 | — |
| [list_workspace_projects](list_workspace_projects.md) | 綁定／探索（僅可直接呼叫） | `workspace` | `none` | observe、draft、execute、admin | observe（僅 multi_workspace）、execute（僅 multi_workspace）、admin（僅 multi_workspace） | `direct` | — | — |
| [load_skill](load_skill.md) | 核心（精簡目錄直接呼叫） | `skill` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct` | 是 | — |
| [mcp_cancel_operation](mcp_cancel_operation.md) | 長尾（搜尋 + invoker） | `mcp_source` | `admin` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [mcp_connect_source](mcp_connect_source.md) | 長尾（搜尋 + invoker） | `mcp_source` | `admin` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [mcp_disconnect_source](mcp_disconnect_source.md) | 長尾（搜尋 + invoker） | `mcp_source` | `admin` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [mcp_explore](mcp_explore.md) | 長尾（搜尋 + invoker） | `mcp_source` | `none` | — | execute、admin | `invoke_read_capability` | 否 | 有 |
| [mcp_get_normalizer_context](mcp_get_normalizer_context.md) | 長尾（搜尋 + invoker） | `mcp_source` | `none` | — | execute、admin | `invoke_read_capability` | 否 | — |
| [mcp_list_global_sources](mcp_list_global_sources.md) | 長尾（搜尋 + invoker） | `mcp_source` | `none` | — | admin（僅 multi_workspace） | `invoke_read_capability` | 是 | 有 |
| [mcp_materialization_status](mcp_materialization_status.md) | 長尾（搜尋 + invoker） | `mcp_source` | `none` | — | execute、admin | `invoke_read_capability` | 否 | — |
| [mcp_materialize_download](mcp_materialize_download.md) | 長尾（搜尋 + invoker） | `mcp_source` | `admin` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [mcp_promote_source_to_global](mcp_promote_source_to_global.md) | 長尾（搜尋 + invoker） | `mcp_source` | `admin` | — | admin（僅 multi_workspace） | `invoke_write_capability` | 是 | 有 |
| [mcp_pull_table](mcp_pull_table.md) | 長尾（搜尋 + invoker） | `mcp_source` | `admin` | — | execute、admin | `invoke_write_capability` | 否 | 有 |
| [mcp_remove_source](mcp_remove_source.md) | 長尾（搜尋 + invoker） | `mcp_source` | `admin` | — | admin | `invoke_write_capability` | 否 | — |
| [mcp_table_info](mcp_table_info.md) | 長尾（搜尋 + invoker） | `mcp_source` | `none` | — | execute、admin | `invoke_read_capability` | 否 | 有 |
| [mcp_test_source](mcp_test_source.md) | 長尾（搜尋 + invoker） | `mcp_source` | `none` | — | execute、admin | `invoke_read_capability` | 否 | — |
| [mcp_test_source_draft](mcp_test_source_draft.md) | 長尾（搜尋 + invoker） | `mcp_source` | `none` | — | admin | `invoke_read_capability` | 否 | — |
| [mcp_upsert_source](mcp_upsert_source.md) | 長尾（搜尋 + invoker） | `mcp_source` | `admin` | — | admin | `invoke_write_capability` | 否 | — |
| [mcp_validate_download_normalizer](mcp_validate_download_normalizer.md) | 長尾（搜尋 + invoker） | `mcp_source` | `none` | — | execute、admin | `invoke_read_capability` | 否 | 有 |
| [open_artifact](open_artifact.md) | 核心（精簡目錄直接呼叫） | `artifact` | `external_write` | observe、draft、execute、admin | observe、draft、execute、admin | `direct` | 否 | — |
| [open_plan](open_plan.md) | 長尾（搜尋 + invoker） | `plan` | `external_write` | — | observe、draft、execute、admin | `invoke_write_capability` | 否 | — |
| [open_report](open_report.md) | 長尾（搜尋 + invoker） | `report` | `external_write` | — | observe、draft、execute、admin | `invoke_write_capability` | 否 | — |
| [open_sql_tab](open_sql_tab.md) | 長尾（搜尋 + invoker） | `query` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [patch_html_chunk_by_id](patch_html_chunk_by_id.md) | 長尾（搜尋 + invoker） | `html` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [patch_html_scripts](patch_html_scripts.md) | 長尾（搜尋 + invoker） | `html` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [patch_html_styles](patch_html_styles.md) | 長尾（搜尋 + invoker） | `html` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [patch_plan](patch_plan.md) | 核心（精簡目錄直接呼叫） | `plan` | `workspace_write` | draft、execute、admin | draft、execute、admin | `direct` | 否 | — |
| [patch_reference](patch_reference.md) | 長尾（搜尋 + invoker） | `reference` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [patch_report](patch_report.md) | 核心（精簡目錄直接呼叫） | `report` | `workspace_write` | draft、execute、admin | draft、execute、admin | `direct` | 否 | — |
| [plan_workspace_import](plan_workspace_import.md) | 長尾（搜尋 + invoker） | `plan` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [prepare_external_ref](prepare_external_ref.md) | 長尾（搜尋 + invoker） | `reference` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [prepare_workspace_export](prepare_workspace_export.md) | 長尾（搜尋 + invoker） | `export` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 是 | 有 |
| [prepare_workspace_import](prepare_workspace_import.md) | 長尾（搜尋 + invoker） | `artifact` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [query_result](query_result.md) | 核心（精簡目錄直接呼叫） | `query` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct` | 否 | 有 |
| [read_analysis_note](read_analysis_note.md) | 長尾（搜尋 + invoker） | `artifact` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [read_applicable_knowledge](read_applicable_knowledge.md) | 核心（精簡目錄直接呼叫） | `artifact` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct` | 是 | — |
| [read_artifact](read_artifact.md) | 核心（精簡目錄直接呼叫） | `artifact` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct`、`invoke_read_capability`（`--in`） | 否 | 有 |
| [read_artifact_evidence_chain](read_artifact_evidence_chain.md) | 核心（精簡目錄直接呼叫） | `governance` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct`、`invoke_read_capability`（`--in`） | 否 | — |
| [read_html_text](read_html_text.md) | 長尾（搜尋 + invoker） | `html` | `none` | — | observe、draft、execute、admin | `invoke_read_capability`、`invoke_read_capability`（`--in`） | 是 | — |
| [read_human_edit_diffs](read_human_edit_diffs.md) | 長尾（搜尋 + invoker） | `artifact` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [read_plan](read_plan.md) | 長尾（搜尋 + invoker） | `plan` | `none` | — | observe、draft、execute、admin | `invoke_read_capability`、`invoke_read_capability`（`--in`） | 否 | — |
| [read_reference](read_reference.md) | 長尾（搜尋 + invoker） | `reference` | `none` | — | observe、draft、execute、admin | `invoke_read_capability`、`invoke_read_capability`（`--in`） | 否 | — |
| [read_reference_source](read_reference_source.md) | 長尾（搜尋 + invoker） | `reference` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [read_report](read_report.md) | 長尾（搜尋 + invoker） | `report` | `none` | — | observe、draft、execute、admin | `invoke_read_capability`、`invoke_read_capability`（`--in`） | 否 | — |
| [read_schema](read_schema.md) | 核心（精簡目錄直接呼叫） | `query` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct` | 否 | — |
| [read_skill_resource](read_skill_resource.md) | 核心（精簡目錄直接呼叫） | `skill` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct` | 是 | — |
| [read_workspace_change](read_workspace_change.md) | 長尾（搜尋 + invoker） | `artifact` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [read_workspace_changes](read_workspace_changes.md) | 長尾（搜尋 + invoker） | `artifact` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [read_workspace_manifest](read_workspace_manifest.md) | 核心（精簡目錄直接呼叫） | `artifact` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct` | 否 | — |
| [record_analysis_note](record_analysis_note.md) | 核心（精簡目錄直接呼叫） | `artifact` | `workspace_write` | execute、admin | execute、admin | `direct` | 否 | — |
| [rename_md_alias](rename_md_alias.md) | 長尾（搜尋 + invoker） | `artifact` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [request_gui_review](request_gui_review.md) | 長尾（搜尋 + invoker） | `governance` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 是 | — |
| [request_html_report_export](request_html_report_export.md) | 長尾（搜尋 + invoker） | `html` | `external_write` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [resolve_annotations](resolve_annotations.md) | 長尾（搜尋 + invoker） | `artifact` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [run_anomaly_detection](run_anomaly_detection.md) | 長尾（搜尋 + invoker） | `statistics` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [run_chi_square](run_chi_square.md) | 長尾（搜尋 + invoker） | `statistics` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [run_clustering](run_clustering.md) | 長尾（搜尋 + invoker） | `statistics` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [run_correlation](run_correlation.md) | 長尾（搜尋 + invoker） | `statistics` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [run_descriptive_stats](run_descriptive_stats.md) | 長尾（搜尋 + invoker） | `statistics` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [run_forecast](run_forecast.md) | 長尾（搜尋 + invoker） | `statistics` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [run_proportion_test](run_proportion_test.md) | 長尾（搜尋 + invoker） | `statistics` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [run_query](run_query.md) | 核心（精簡目錄直接呼叫） | `query` | `workspace_write` | execute、admin | execute、admin | `direct` | 否 | 有 |
| [run_regression](run_regression.md) | 長尾（搜尋 + invoker） | `statistics` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [run_sql_tab](run_sql_tab.md) | 長尾（搜尋 + invoker） | `query` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [run_trend_test](run_trend_test.md) | 長尾（搜尋 + invoker） | `statistics` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [run_ts_decompose](run_ts_decompose.md) | 長尾（搜尋 + invoker） | `statistics` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [run_ttest](run_ttest.md) | 長尾（搜尋 + invoker） | `statistics` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [save_external_ref](save_external_ref.md) | 長尾（搜尋 + invoker） | `reference` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [save_staged_html_export](save_staged_html_export.md) | 長尾（搜尋 + invoker） | `html` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [save_staged_result_export](save_staged_result_export.md) | 長尾（搜尋 + invoker） | `export` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | 有 |
| [save_workspace_export](save_workspace_export.md) | 長尾（搜尋 + invoker） | `export` | `admin` | — | execute、admin | `invoke_write_capability` | 是 | 有 |
| [search_capabilities](search_capabilities.md) | Meta（搜尋與 invoker） | `artifact` | `none` | observe、draft、execute、admin | — | `direct` | — | — |
| [select_workspace](select_workspace.md) | 綁定／探索（僅可直接呼叫） | `workspace` | `external_write` | observe、draft、execute、admin | observe（僅 multi_workspace）、execute（僅 multi_workspace）、admin（僅 multi_workspace） | `direct` | — | — |
| [set_execution_report_contract](set_execution_report_contract.md) | 長尾（搜尋 + invoker） | `report` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [show_tables](show_tables.md) | 核心（精簡目錄直接呼叫） | `query` | `none` | observe、draft、execute、admin | observe、draft、execute、admin | `direct` | 否 | 有 |
| [source_run_sql_tab](source_run_sql_tab.md) | 長尾（搜尋 + invoker） | `query` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
| [sql_tab_result](sql_tab_result.md) | 長尾（搜尋 + invoker） | `query` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [stage_html_report_export](stage_html_report_export.md) | 長尾（搜尋 + invoker） | `html` | `external_write` | — | execute、admin | `invoke_write_capability` | 是 | — |
| [stage_result_export](stage_result_export.md) | 長尾（搜尋 + invoker） | `export` | `external_write` | — | execute、admin | `invoke_write_capability` | 是 | 有 |
| [start_workspace_export](start_workspace_export.md) | 長尾（搜尋 + invoker） | `export` | `external_write` | — | execute、admin | `invoke_write_capability` | 是 | 有 |
| [unlink_external_delivery](unlink_external_delivery.md) | 長尾（搜尋 + invoker） | `report` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [update_external_delivery](update_external_delivery.md) | 長尾（搜尋 + invoker） | `report` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [update_plan](update_plan.md) | 長尾（搜尋 + invoker） | `plan` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [update_report](update_report.md) | 長尾（搜尋 + invoker） | `report` | `workspace_write` | — | draft、execute、admin | `invoke_write_capability` | 否 | — |
| [validate_html_report](validate_html_report.md) | 長尾（搜尋 + invoker） | `html` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 是 | — |
| [validate_query](validate_query.md) | 核心（精簡目錄直接呼叫） | `query` | `none` | draft、execute、admin | draft、execute、admin | `direct` | 否 | — |
| [verify_plan](verify_plan.md) | 長尾（搜尋 + invoker） | `plan` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [verify_report](verify_report.md) | 長尾（搜尋 + invoker） | `report` | `none` | — | observe、draft、execute、admin | `invoke_read_capability` | 否 | — |
| [write_plan_todo](write_plan_todo.md) | 長尾（搜尋 + invoker） | `plan` | `workspace_write` | — | execute、admin | `invoke_write_capability` | 否 | — |
