# Client 安裝方式

這個 repo 發布標準 Agent Skill 目錄 `lantide-data-cli`。不同 client 的 skill 搜尋路徑與重載方式可能不同，請依照所屬 client 規範安裝到其 user 或 project skill 目錄。

## 標準來源與安裝單位

官方來源固定為：

```text
repository: https://github.com/Lantide-Data/lantide-data-cli
path: skills/lantide-data-cli
skill name: lantide-data-cli
ref: main（開始下載前解析為完整 commit SHA）
```

入口連結：

<https://github.com/Lantide-Data/lantide-data-cli/tree/main/skills/lantide-data-cli>

安裝的最小單位是完整的 `skills/lantide-data-cli/`，包含 `SKILL.md`、`lantide.sh`、`cli.mjs`、`state.mjs`、`transport.mjs`、`dependencies.mjs`、`package.json`、`package-lock.json`、`concepts/`、`scenarios/` 與 `tools/`。保留所有相對路徑，安裝結果應為 `<client skill directory>/lantide-data-cli/SKILL.md`，不要多包一層 repo 或 `skills/`，也不要只下載 `SKILL.md`，也不要打包或複製 `node_modules/`。

## 標準拉取方式

1. 若 client 內建支援 GitHub 子目錄安裝，優先使用官方安裝器並指向上述 `repository` 與 `path`。
2. 沒有適用安裝器時，先解析 `main` 的完整 `COMMIT_SHA`，再用 GitHub REST API 或 Git Trees API 遞迴下載該 `COMMIT_SHA` 下 `skills/lantide-data-cli/` 內的所有一般檔案（`100644` / `100755`），確保版本一致且不跟隨 symlink 或越界路徑：

```text
GET https://api.github.com/repos/Lantide-Data/lantide-data-cli/commits/main
GET https://api.github.com/repos/Lantide-Data/lantide-data-cli/git/trees/COMMIT_SHA?recursive=1
```

3. 先下載到暫存目錄並確認關鍵檔案（`SKILL.md`、`lantide.sh`、`cli.mjs`、`tools/manifest.json`、`scenarios/index.md`）齊全後，再原子移入 `<client skill directory>/lantide-data-cli/`；若目標已存在，比對內容或版本，避免在失敗時留下半套目錄。
4. 在 macOS / Linux 下載後確保 `lantide.sh` 具備可執行權限（`chmod +x lantide.sh`）。

## 安裝完成與驗證

1. 啟動本機 **Lantide Data 0.4.2+**（Local CLI 預設開啟）。
2. 在安裝目錄執行：

```bash
bash ./lantide.sh status
```

首次執行會自動將鎖定依賴安裝到使用者私有快取（Windows `%LOCALAPPDATA%\Lantide CLI`、macOS/Linux `~/.lantide-cli`），之後直接複用。

## 安全

- 不把 Lantide bearer credential、`owner_key` 或 `local-cli-connection.json` 寫入 Skill 目錄。
- Skill 更新由 Lantide Data 發版流程自動同步至 `Lantide-Data/lantide-data-cli`。
