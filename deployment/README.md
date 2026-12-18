# 本机与容器部署

## 原生方式

项目根目录执行 `npm ci`、`npm run build` 和 `npm start`。客户端构建到 dist/web，服务端入口为 dist/server.mjs。默认 127.0.0.1:4173，不向公网开放。终端中用 Ctrl+C 停服。若端口冲突，在 PowerShell 中分行执行以下命令。

```powershell
$env:HOST = "127.0.0.1"
$env:PORT = "4180"
$env:DATA_DIR = "data-local"
npm start
```

访问 http://127.0.0.1:4180/health 两次，tick 应增加。浏览器使用 http://127.0.0.1:4180/。HTML、字体、贴图和 WebSocket 均使用同一来源。变更端口后浏览器会使用另一组本地通行证。需要局域网多机测试时可将 HOST 设为受信网络中本机网卡地址，其他设备用该地址访问同一端口。不要将开发服务器直接暴露给公众。

## Docker Compose

根目录已提供 Dockerfile、compose.yaml 和 deployment/nginx.conf。镜像构建先锁定依赖并编译，再裁去开发依赖。world 以非 root 身份运行，SQLite 目录使用 starport 卷，gate 在回环地址 8080 提供同源 HTTP 和 /city 的 WebSocket 反代。当前主机未安装 Docker，以下为待验证步骤。

```sh
docker compose config
docker compose up --build -d
docker compose ps
docker compose logs --tail 60 world
```

在 http://127.0.0.1:8080/health 核对模拟刻增长，然后打开 http://127.0.0.1:8080/。用两份独立浏览器资料完成约战，重启 world 验证存档。执行 `docker compose down` 可停服，保留命名卷。备份时先停 world，然后复制完整数据库目录，确认备份可在隔离实例恢复后再升级。

## 验收与回退

1. 记录来源版本，备份数据和 dist。使用相同依赖锁运行类型检查、单元测试和构建。
2. 执行 npm run smoke、npm run drive、npm run load，在受信环境重复弱网与真实多人测试。自动化脚本使用独立数据目录，不复用正式账号。
3. 验证 /fonts/fusion.woff2、/tide.png、/NOTICES.txt、/city、/health，将前端资源与同版服务一起替换。监听逻辑刻、消息间隔、单端流量、帧耗时和数据库体积。
4. 回退时停服，恢复匹配的前后端与存档备份。使用单个 world 进程写入同一份 SQLite。没有跨进程世界复制。

公网、第三方支付与账户体系均不在本地交付范围内。正式上线前仍需 TLS、凭证管理、连接准入、反滥用、日志脱敏、用户隐私与数据迁移审查。
