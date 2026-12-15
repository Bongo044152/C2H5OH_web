# 部署

> github repo: https://github.com/Bongo044152/C2H5OH_web

push `main` → CI 通過後建 image 推到 GHCR（tag = commit SHA）→ 在 GitHub Actions 手動執行 **Deploy** → `server` 每分鐘檢查 `prod`，有新版就換，失敗退回上一版。

網站是純靜態前端（nginx-unprivileged，容器內 8080），沒有後端和資料庫。使用者資料存在各自瀏覽器的 LocalStorage，換版不影響。回退：Deploy 時填舊的 commit SHA。

網址：https://cleveros.bongo.men

## server 上的配置

| 路徑 | 內容 |
| --- | --- |
| `~/src/C2H5OH_web/deploy/` | 本資料夾（server 上只有這個，沒有原始碼，不是 git repo） |
| `~/.config/cleveros/env` | 設定值 |
| `~/.config/cleveros/docker/` | GHCR 登入（image 是 public 時用不到） |
| `~/.local/state/cleveros/` | 部署失敗與 pull 失敗紀錄 |
| `127.0.0.1:18120` | 網站（只綁本機，由 Caddy 反向代理） |
| `~/.config/systemd/user/` | `custom-cleveros-update.{service,timer}`，symbolic link 指向本資料夾 |
| `/etc/caddy/Caddyfile` | `cleveros.bongo.men` → `127.0.0.1:18120` |

## 一次性設定

1. 建立上表路徑，放入部署檔。
2. 建立 `~/.config/cleveros/env`。port 預設 18120，可用 `CLEVEROS_PORT` 改。Docker 是 rootless，要加 `DOCKER_HOST=unix:///run/user/<uid>/docker.sock`，因為獨立的 `DOCKER_CONFIG` 讀不到原本的 context。
3. GHCR 的 package 設成 public 就不用登入。維持 private 的話：`docker --config ~/.config/cleveros/docker login ghcr.io`，密碼用只有 `read:packages` 的 personal access token (classic)。
4. 在 GitHub 跑一次 Deploy（產生 `prod` tag），再手動跑 `update.sh`。
5. unit 連到 systemd 並啟用：
   ```bash
   ln -s ~/src/C2H5OH_web/deploy/custom-cleveros-update.{service,timer} ~/.config/systemd/user/
   systemctl --user daemon-reload && systemctl --user enable --now custom-cleveros-update.timer
   ```
6. DNS 把 `cleveros.bongo.men` 指到伺服器 IP，Caddy 加上指向 `127.0.0.1:18120` 的區塊後 reload（需要 root）。

`prod` tag 出現之前不要啟用 timer，否則每分鐘 pull 失敗，第 5 次會觸發失敗通知。

## 日常

- 查看紀錄：`journalctl --user -u custom-cleveros-update`
- 容器狀態：`docker compose ps`（在本資料夾，需要 `DOCKER_HOST`）
- 部署失敗，或 pull 連續 5 次失敗時，透過主機上的 `custom-failure-notify` 通知。
- 新版啟動失敗（首頁沒回應）會退回上一版 image，並記下失敗的版本，不再重試；要重試就 Deploy 另一個 commit。
- `server` 上的部署檔改版時要手動更新（沒有 git）。unit 檔是 symbolic link，更新後 `systemctl --user daemon-reload`。
