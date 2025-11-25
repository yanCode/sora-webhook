# Sora 视频 Webhook 监听服务部署说明

本项目是一个使用 Express 编写的 Webhook 监听应用，用于接收 Sora-2 在视频生成完成或失败时发送的事件。  
在接收到 `video.completed` 事件时，服务会将对应视频的 **完整可下载 URL** 写入日志。

---

## 一、项目结构概览

根目录主要文件：

- `package.json`：项目依赖与脚本。
- `index.js`：本地开发时启动的 Express 服务器入口（方便在本地直接 `node index.js` 调试）。
- `api/sora-webhook.js`：Vercel Serverless Function，真正的 Webhook 处理逻辑。

Webhook 事件示例（来自 Sora）：

```json
{
  "id": "evt_abc123",
  "object": "event",
  "created_at": 1758941485,
  "type": "video.completed",
  "data": {
    "id": "video_abc123"
  }
}
```

---

## 二、核心逻辑说明

**文件：** `api/sora-webhook.js`

- 使用 `express.json()` 解析 JSON 请求体。
- 监听所有指向该函数的 `POST` 请求。
- 从 payload 中读取：
  - `type`：事件类型（`video.completed` 或 `video.failed`）。
  - `data.id`：视频 ID。
- 当 `type === "video.completed"` 时：
  - 根据环境变量 `VIDEO_DOWNLOAD_BASE_URL` 和 `data.id` 生成完整下载链接。
  - 将 `video.completed` 事件与下载链接打印到日志，例如：
    - `[Sora Webhook] video.completed id=video_abc123 download_url=https://your-download-host/videos/video_abc123`
- 当 `type === "video.failed"` 时：
  - 记录失败日志。
- 任何有效请求统一返回 `HTTP 200` 与 JSON：`{ "received": true }`。

**下载链接生成规则：**

```text
VIDEO_DOWNLOAD_BASE_URL（去掉末尾斜杠） + "/" + 视频ID
```

例如：

- `VIDEO_DOWNLOAD_BASE_URL = https://sora.example.com/videos`
- `data.id = video_abc123`
- 拼接结果：`https://sora.example.com/videos/video_abc123`

> 说明：真正的下载地址规则取决于你在 Sora 或你自己的媒资系统中的配置，这里用 `VIDEO_DOWNLOAD_BASE_URL` 让你可以自由控制前缀，而不在代码中写死。

---

## 三、本地运行与验证

### 1. 环境准备

- Node.js（建议 v18 或更高）
- npm

### 2. 安装依赖

在项目根目录运行：

```bash
npm install
```

### 3. 配置环境变量（可选但推荐）

在本地运行时，可以通过设置环境变量 `VIDEO_DOWNLOAD_BASE_URL` 来控制下载链接前缀，例如：

```bash
export VIDEO_DOWNLOAD_BASE_URL="https://sora.example.com/videos"
```

如果未设置，该变量默认值为：

```text
https://example.com/videos
```

### 4. 启动本地服务器

```bash
npm start
```

启动后终端会显示：

```text
Local server running at http://localhost:3000
Sora webhook endpoint: http://localhost:3000/api/sora-webhook
```

### 5. 使用 curl 模拟 Webhook 请求

在另一个终端窗口中执行：

```bash
curl -X POST http://localhost:3000/api/sora-webhook \
  -H "Content-Type: application/json" \
  -d '{
    "id": "evt_abc123",
    "object": "event",
    "created_at": 1758941485,
    "type": "video.completed",
    "data": { "id": "video_abc123" }
  }'
```

预期返回：

```json
{"received":true}
```

在启动服务器的终端中，可以看到类似日志：

```text
[Sora Webhook] video.completed id=video_abc123 download_url=https://sora.example.com/videos/video_abc123
```

如果 `type` 为 `video.failed`，示例：

```bash
curl -X POST http://localhost:3000/api/sora-webhook \
  -H "Content-Type: application/json" \
  -d '{
    "id": "evt_abc456",
    "object": "event",
    "created_at": 1758941485,
    "type": "video.failed",
    "data": { "id": "video_abc456" }
  }'
```

日志类似：

```text
[Sora Webhook] video.failed id=video_abc456
```

---

## 四、推送代码到 GitHub

1. 初始化 Git 仓库（如果还没初始化）：

   ```bash
   git init
   git add .
   git commit -m "Initial commit: Sora webhook listener"
   ```

2. 在 GitHub 上创建一个新的仓库，例如：`sora-webhook-listener`。

3. 将本地仓库与 GitHub 关联并推送：

   ```bash
   git remote add origin git@github.com:<你的 GitHub 用户名>/sora-webhook-listener.git
   git branch -M main
   git push -u origin main
   ```

---

## 五、在 Vercel 上部署

### 1. 前置条件

- Vercel 账号（可使用 GitHub 登录）。
- 上一步已经将代码推送到 GitHub 仓库。

### 2. 创建 Vercel 项目

1. 打开 Vercel 控制台：  
   https://vercel.com/dashboard
2. 点击 **“New Project”**。
3. 选择 **“Import Git Repository”**，在列表中找到刚刚创建的 GitHub 仓库（例如 `sora-webhook-listener`）。
4. 点击 **“Import”**。

### 3. 配置项目参数

在导入向导中：

- **Framework Preset**：选择 “Other” 或让 Vercel 自动识别（Node + Express）。
- **Root Directory**：保持默认（仓库根目录）。
- **Build & Output Settings**：
  - Build Command：留空（Vercel 默认执行 `npm install` 即可）。
  - Output Directory：留空。

随后点击 **“Deploy”** 开始部署。

### 4. 配置环境变量

部署完成后，建议配置 `VIDEO_DOWNLOAD_BASE_URL`，以控制生成的下载链接前缀：

1. 在 Vercel 控制台，打开你的项目。
2. 进入 **“Settings” → “Environment Variables”**。
3. 添加一条环境变量：
   - Name：`VIDEO_DOWNLOAD_BASE_URL`
   - Value：例如 `https://sora.example.com/videos`
   - Environment：选择 `Production`（如需在 Preview / Development 环境也生效，可勾选对应选项）。
4. 修改后点击 **“Save”** 并触发一次重新部署（例如重新推送代码或在 Vercel 中手动 Redeploy）。

---

## 六、获取生产环境 Webhook URL

部署成功后，Vercel 会为项目分配一个生产域名，例如：

- `https://sora-webhook-listener.vercel.app`

Webhook 在该域名下的路径为：

- `https://sora-webhook-listener.vercel.app/api/sora-webhook`

这是你需要在 Sora 后台或 API 中配置的 Webhook 回调地址。

---

## 七、在 Sora 中配置 Webhook

> 以下为通用步骤示例，具体操作请以 Sora 官方文档为准。

1. 登录 Sora 控制台或使用其 API。
2. 找到 **Webhook / 回调 URL** 配置入口。
3. 将回调 URL 设置为 Vercel 生产环境的 Webhook 地址，例如：

   ```text
   https://sora-webhook-listener.vercel.app/api/sora-webhook
   ```

4. 在可选项中选择或填写需要推送的事件类型：
   - `video.completed`
   - `video.failed`
5. 如果 Sora 支持 Webhook 签名校验（例如通过 header 附带签名），建议在后续版本中对签名进行验证，避免被恶意伪造请求。

---

## 八、生产环境验证

### 1. 使用 curl 直接请求线上地址

将下面示例中的域名替换为你的实际 Vercel 域名：

```bash
curl -X POST https://sora-webhook-listener.vercel.app/api/sora-webhook \
  -H "Content-Type: application/json" \
  -d '{
    "id": "evt_abc123",
    "object": "event",
    "created_at": 1758941485,
    "type": "video.completed",
    "data": { "id": "video_abc123" }
  }'
```

预期返回：

```json
{"received":true}
```

### 2. 查看 Vercel 日志

1. 打开 Vercel 控制台，进入你的项目。
2. 点击 **“Logs”**。
3. 在日志中应能看到类似输出：

```text
[Sora Webhook] video.completed id=video_abc123 download_url=https://sora.example.com/videos/video_abc123
```

当事件为 `video.failed` 时，日志类似：

```text
[Sora Webhook] video.failed id=video_abc456
```

如果 payload 不符合预期结构（缺少 `type` 或 `data.id`），日志中会出现：

```text
[Sora Webhook] Invalid payload received: {...}
```

---

## 九、后续扩展建议

- **持久化数据**：将视频 ID、下载链接和状态保存到数据库（如 Supabase、PlanetScale、MongoDB 等）。
- **通知系统**：在 `video.completed` 时发送邮件、企业微信、Slack 等通知。
- **安全强化**：
  - 根据 Sora 提供的签名机制校验请求来源。
  - 对 IP 段做白名单限制（视实际部署环境而定）。
- **重试机制**：如果你的业务处理失败，可以按需实现队列和重试逻辑。

以上步骤完成后，你将拥有一个可在 Vercel 上稳定运行的 Sora 视频 Webhook 监听服务，并在每次视频生成完成时，将对应视频的可下载完整链接输出到日志中。祝使用顺利！

