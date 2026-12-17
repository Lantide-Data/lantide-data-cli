# Lantide Data CLI Skill

An official Agent Skill that lets external coding agents (Claude Code, Codex, Cursor, etc.) operate your local **Lantide Data** workspace directly through `bash ./lantide.sh …`.

Current synced release: `v0.4.4` (requires Lantide Data **0.4.2+**).

---

# Lantide Data CLI Skill

官方 Agent Skill，讓外部 Agent（Claude Code、Codex、Cursor 等）透過 `bash ./lantide.sh …` 直接操作本機 **Lantide Data** 工作區。

## Repo 結構

```text
skills/lantide-data-cli/
├── SKILL.md               # Skill 入口與核心規則
├── lantide.sh             # Bash 啟動器（自動初始化依賴與轉傳參數）
├── cli.mjs                # CLI 主程式（連線發現、work 狀態、長尾路由）
├── concepts/              # 核心概念文件
├── scenarios/             # A01–D06 場景操作手冊
├── tools/                 # 由桌面版外部 MCP 投影自動生成的工具參考
├── package.json
└── package-lock.json
```

## 安裝與前置條件

- 本機安裝並啟動 **Lantide Data 0.4.2+**（**Agent Integration → Local CLI** 預設啟用，固定 `All workspaces · Admin`）。
- 執行環境具備 `bash`、`Node.js 24+` 與 `npm`（首次執行會自動下載鎖定依賴至使用者本機私有快取，不修改 Skill 目錄）。
- 一般安裝只拉取 `skills/lantide-data-cli/` 子目錄到你的 Agent Skill 目錄，不需要 clone 整個 repo，也不要包含 `node_modules/`。完整拉取規範見 [`docs/client-installation.md`](docs/client-installation.md)。

## 快速驗證

安裝完成並啟動 Lantide Data 後，在已安裝的 `lantide-data-cli/` 目錄執行：

```bash
bash ./lantide.sh status
```

## 安全邊界

- 本 Skill 不包含任何連線憑證、`owner_key` 或本機連線檔。
- 本機連線憑證僅由同機器的 Lantide Data 桌面端供應於使用者專屬權限檔案中。
- CLI 不會繞過 Lantide Data 的權限與 Plan 核准機制。

## License

MIT — see [LICENSE](LICENSE).
