# A01｜連上本機 Lantide

## 前置條件

同一台機器上開啟 Lantide Data 0.4.2+，Agent 已同步 Skill。Local CLI 預設啟用，固定 All workspaces · Admin。

## 流程

```bash
bash ./lantide.sh status
bash ./lantide.sh guide read lantide://external_agent_playbook
```

CLI 自動讀桌面配好的連線。`status` 不開新工作；定位目標後再走 [A03](A03-locate-and-switch-workspace.md) 或 [A05](A05-resume-work.md)。首次需要連線時會自動安裝鎖定的依賴。

## GUI 地標

**Agent Integration → Persistent connections → Local CLI**。已停用時在這裡重新開啟；不需要複製 Connection Kit。

## 完成

`status` 回成功且為 `multi_workspace`／`admin` 即已連線；新狀態可仍未綁定工作區。`version_status: "app_outdated"` 不阻擋已支援的命令，只在目前工作所需能力缺失時提示升級。

## 未完成

`CLI_LOCAL_CONNECTION_MISSING`：開啟同機的 Lantide 0.4.2+。`CLI_LOCAL_CONNECTION_DISABLED`：在桌面開啟 Local CLI。`CLI_LOCAL_CONNECTION_NOT_READY`：等桌面就緒再試。`CLI_LOCAL_CONNECTION_VERSION`：本機連線版本或格式不受支援，請使用支援的桌面版本（至少 0.4.2）。`version_status: "skill_outdated"`：從 `https://github.com/Lantide-Data/lantide-data-cli`（`skills/lantide-data-cli/`）拉取最新版覆蓋目前 Skill 目錄（或請使用者透過團隊分發管道同步），完成後重跑 `status` 確認為 `match`。
