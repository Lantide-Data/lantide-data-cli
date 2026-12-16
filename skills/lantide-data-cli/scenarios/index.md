# 場景索引

每一頁都是一份可執行的場景說明：**目標、前置條件、流程、分支、GUI 地標、完成與未完成**。先選頁，再照頁執行；工具參數以即時 `describe` 與伺服器回執為準。

## 怎麼選

| 使用者說的話 | 先看 |
| --- | --- |
| 「幫我接上 Lantide」「這條連線能幹嘛」 | [A01](A01-setup.md)、[A02](A02-capability-discovery.md) |
| 「去哪個工作區」「換到另一個工作區」 | [A03](A03-locate-and-switch-workspace.md) |
| 「我從 GUI 拖了一個東西給你」 | [A04](A04-dropped-object.md) |
| 「接著上次繼續」「重連了」「交給另一個 Agent」 | [A05](A05-resume-work.md) |
| 「讀另一個工作區的報告，但不要切過去」 | [A06](A06-cross-workspace-snapshot-read.md) |
| 「失敗了」「為什麼不能用」 | [A07](A07-troubleshooting.md) |
| 「匯出診斷包」「給我 Report issue 的 zip」「桌面壞了，幫我打包 log」 | [A07](A07-troubleshooting.md) |
| 「這張表有哪些欄位」「有哪些表」 | [B01](B01-schema.md) |
| 「把這個資料夾接進來」「雲端 bucket」 | [B02](B02-data-folders.md) |
| 「連 SQL Server／Postgres」 | [B03](B03-database-connections.md) |
| 「設定 MCP 資料來源」「設成全域」 | [B04](B04-mcp-source-configuration.md) |
| 「把遠端那張表拉下來／刷新」 | [B05](B05-remote-refresh.md) |
| 「先看一下數字」「跑個 SQL 試試」 | [B06](B06-exploration.md) |
| 「把這段 SQL 存起來」「跑這個分頁」 | [B07](B07-sql-tabs.md) |
| 「這份快取怎麼來的」「重跑上游」 | [B08](B08-cache-and-recompute.md) |
| 「做個 t-test／回歸／預測」 | [B09](B09-statistics.md) |
| 「把結果存成 CSV」 | [B10](B10-result-export.md) |
| 「這批埋點資料對不對」「事件有沒有漏」 | [B11](B11-instrumentation-validation.md) |
| 「寫一份分析計畫」 | [C01](C01-plan-authoring.md) |
| 「核准」「可以開始了」 | [C02](C02-plan-approval.md) |
| 「照計畫跑正式 SQL」 | [C03](C03-formal-sql.md) |
| 「計畫要改」「停下來」 | [C04](C04-revise-or-stop-plan.md) |
| 「收尾寫報告」 | [C05](C05-closeout-report.md) |
| 「這個數字哪來的」「怎麼重現」 | [C06](C06-evidence-lineage.md) |
| 「改一下報告」「改四種情況」 | [C07](C07-report-revisions.md) |
| 「處理批註」 | [C08](C08-annotations.md) |
| 「做成 HTML」「改樣式」 | [C09](C09-html-report.md) |
| 「交付給同事」「存到 P4／KM」 | [C10](C10-delivery.md) |
| 「這個指標的定義是什麼」「我的偏好」 | [D01](D01-knowledge.md) |
| 「把這份文件當參考」「寫一份 Reference」 | [D02](D02-references.md) |
| 「記一下進度」「有沒有可用的方法論」 | [D03](D03-work-notes-and-skills.md) |
| 「整理工作區／專案」「改名」 | [D04](D04-organize.md) |
| 「整包帶走」「匯入別人的工作區」 | [D05](D05-portability.md) |
| 「Agent 到底做了什麼」「審批在哪」 | [D06](D06-reviews-and-activity.md) |

## 場景清單

| ID | 頁面 | 需要的連線 | 主要工具 |
| --- | --- | --- | --- |
| A01 | [設定連線](A01-setup.md) | 任意 | `status`、`guide` |
| A02 | [探索能力](A02-capability-discovery.md) | 任意 | `describe`、`search_capabilities`、`get_analysis_context` |
| A03 | [定位與切換工作區](A03-locate-and-switch-workspace.md) | All workspaces | `list_available_workspaces`、`get_workspace_overview`、`list_workspace_projects`、`bind`、`switch`、`create_workspace_and_select` |
| A04 | [解讀拖入的物件](A04-dropped-object.md) | 依物件 | `read_artifact`、`show_tables`、`read_schema`、`open_sql_tab`、`get_cache_source`、`query_result`、`get_html_report_metadata` |
| A05 | [接續工作](A05-resume-work.md) | 任意 | `resume`、`status`、`read_workspace_manifest`、`read_workspace_changes` |
| A06 | [跨工作區快照讀取](A06-cross-workspace-snapshot-read.md) | All workspaces | `call … --in --snapshot`、`invoke_read_capability` |
| A07 | [排查](A07-troubleshooting.md) | 任意（診斷包匯出：All workspaces · Admin） | `status`、`resume`、`describe`、`export_issue_diagnostics` |
| B01 | [讀 schema](B01-schema.md) | Observe+ | `show_tables`、`read_schema` |
| B02 | [資料夾](B02-data-folders.md) | Execute／Admin | `admin_preview_*`、`admin_bind_workspace_directory`、`admin_add_*`、`admin_rebind_*`、`admin_list_*` |
| B03 | [資料庫連線](B03-database-connections.md) | Execute／Admin | `admin_list_connections`、`admin_preview_sqlserver_connection`、`admin_create_sqlserver_connection`、`admin_test_connection`、`admin_attach_connection`、`admin_read_connection_schema`、`admin_refresh_connection_schema` |
| B04 | [MCP 來源設定](B04-mcp-source-configuration.md) | Admin | `admin_read_mcp_server_config`、`mcp_upsert_source`、`mcp_test_source_draft`、`mcp_test_source`、`mcp_connect_source`、`mcp_disconnect_source`、`mcp_remove_source`、`mcp_list_global_sources`、`mcp_promote_source_to_global` |
| B05 | [遠端探索與刷新](B05-remote-refresh.md) | Execute／Admin | `mcp_explore`、`mcp_table_info`、`mcp_pull_table`、`mcp_get_normalizer_context`、`mcp_validate_download_normalizer`、`mcp_materialization_status`、`mcp_cancel_operation` |
| B06 | [探索查詢](B06-exploration.md) | Execute／Admin | `validate_query`、`run_query`、`query_result`、`list_query_steps` |
| B07 | [SQL 分頁](B07-sql-tabs.md) | Execute／Admin（讀：Observe） | `list_sql_tab`、`create_sql_tab`、`edit_sql_tab`、`open_sql_tab`、`run_sql_tab`、`sql_tab_result` |
| B08 | [快取與重算](B08-cache-and-recompute.md) | Execute／Admin（讀：Observe） | `get_cache_source`、`source_run_sql_tab`、`run_sql_tab`、`query_result` |
| B09 | [統計分析](B09-statistics.md) | Execute／Admin | `run_descriptive_stats`、`run_ttest`、`run_chi_square`、`run_proportion_test`、`run_correlation`、`run_regression`、`run_ts_decompose`、`run_forecast`、`run_trend_test`、`run_clustering`、`run_anomaly_detection` |
| B10 | [結果匯出](B10-result-export.md) | Execute／Admin | `stage_result_export`、`get_staged_result_export`、`save_staged_result_export` |
| B11 | [埋點資料校驗](B11-instrumentation-validation.md) | Execute／Admin | `read_schema`、`run_query`、`run_descriptive_stats`、`run_anomaly_detection`、`record_analysis_note` |
| C01 | [撰寫 Plan](C01-plan-authoring.md) | Execute／Admin | `add_plan`、`verify_plan`、`read_artifact`、`patch_plan`、`update_plan`、`open_artifact` |
| C02 | [Plan 核准](C02-plan-approval.md) | Execute／Admin | `request_gui_review`、`get_gui_review`、`list_gui_reviews`、`claim_plan_approved`、`read_plan` |
| C03 | [正式 SQL 與證據](C03-formal-sql.md) | Execute／Admin | `read_plan`、`write_plan_todo`、`run_query`、`run_sql_tab`、`source_run_sql_tab`、`list_query_steps` |
| C04 | [修訂或停止 Plan](C04-revise-or-stop-plan.md) | Execute／Admin | `patch_plan`、`update_plan`、`deprecate_plan`、`read_artifact`、`add_plan` |
| C05 | [結案 Report](C05-closeout-report.md) | Execute／Admin | `set_execution_report_contract`、`verify_report`、`add_report`、`read_plan` |
| C06 | [證據鏈](C06-evidence-lineage.md) | Observe+ | `read_artifact_evidence_chain`、`list_query_steps`、`query_result`、`open_sql_tab` |
| C07 | [Report 的四種修訂](C07-report-revisions.md) | Execute／Admin | `patch_report`、`update_report`、`resolve_annotations`、`add_plan` |
| C08 | [批註](C08-annotations.md) | Execute／Admin | `read_artifact`、`resolve_annotations` |
| C09 | [HTML Report](C09-html-report.md) | Execute／Admin（讀：Observe） | `get_html_profile_contract`、`get_html_report_metadata`、`create_html_report`、`begin_html_report_draft`、`commit_html_report_draft`、`read_html_text`、`patch_html_chunk_by_id`、`patch_html_styles`、`validate_html_report`、`announce_html_report_ready` |
| C10 | [交付](C10-delivery.md) | Execute／Admin | `stage_result_export`、`save_staged_result_export`、`stage_html_report_export`、`save_staged_html_export`、`link_external_delivery`、`list_external_deliveries`、`open_artifact` |
| D01 | [知識](D01-knowledge.md) | Observe+（寫：Execute／Admin） | `read_applicable_knowledge`、`admin_read_knowledge`、`admin_patch_knowledge` |
| D02 | [Reference](D02-references.md) | Observe+（寫：Execute／Admin） | `read_reference`、`read_reference_source`、`add_reference`、`patch_reference`、`prepare_external_ref`、`get_external_ref_import`、`save_external_ref` |
| D03 | [工作筆記與 Skill](D03-work-notes-and-skills.md) | Execute／Admin（讀：Observe） | `record_analysis_note`、`list_analysis_notes`、`read_analysis_note`、`list_skills`、`load_skill`、`read_skill_resource` |
| D04 | [整理](D04-organize.md) | Execute／Admin | `list_projects`、`create_project`、`focus_project`、`list_project_files`、`rename_md_alias`、`admin_list_workspaces`、`admin_create_workspace`、`admin_rename_workspace`、`admin_rename_project` |
| D05 | [可攜性](D05-portability.md) | Execute／Admin | `prepare_workspace_export`、`start_workspace_export`、`get_workspace_export`、`save_workspace_export`、`cancel_workspace_export`、`archive_workspace_export`、`prepare_workspace_import`、`plan_workspace_import`、`get_workspace_import`、`apply_workspace_import`、`cancel_workspace_import` |
| D06 | [審閱與活動](D06-reviews-and-activity.md) | Observe+ | `list_gui_reviews`、`get_gui_review`、`read_workspace_changes`、`read_workspace_change`、`read_human_edit_diffs` |

「Observe+」表示 Observe 連線可讀，寫入或執行需要 Execute／Admin。

## 跨頁共通

- 範例值：`--work review`、工作區 `sales`、另一工作區 `finance`、專案 `sales-analysis`、Plan `01_plan.md`、Report `01_report.md`。換成真實值再執行。
- 命令一律從 Skill 目錄執行：`bash ./lantide.sh …`。
- 退出碼：`0` 正常回執、`2` 等核准、`3` 綁定或身分問題、`4` 能力或範圍不可用、`1` 其他。
- 沒有已保存的 work 時，`status` 與探索讀取可用；工作工具要先 `bind`。
- 讀了指南或 Skill 不等於取得核准；完成以 Lantide 內的 artifact、Steps、Save History、External MCP Activity 為準。
- 工具頁在 [`../tools/`](../tools/)，概念頁在 [`../concepts/`](../concepts/)，命令介面見 [SKILL.md](../SKILL.md)。
