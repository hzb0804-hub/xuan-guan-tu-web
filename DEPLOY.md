# 部署说明 — 把选官图联网版放到免费托管，拿到手机可直接打开的网址

本项目零依赖、单进程，`node server.js` 即可运行，端口读 `process.env.PORT`
（托管平台会自动注入）。两种部署法任选其一，都需要**先把本项目推到一个
GitHub 仓库**（Render 和 Railway 都从 GitHub 拉代码部署）。

## 准备：推上 GitHub

1. 在 github.com 注册/登录，新建一个空仓库（如 `xuan-guan-tu`，不要勾选 README）。
2. 在本项目目录执行：
   ```bash
   cd xuan-guan-tu-web
   git init && git add . && git commit -m "选官图联网版"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/xuan-guan-tu.git
   git push -u origin main
   ```

---

## 方法 A：Render（免费档 Web Service）

1. 打开 https://render.com ，用 GitHub 账号登录。
2. Dashboard → **New +** → **Web Service** → 选刚才的 GitHub 仓库。
3. 设置：
   - **Runtime**：Node
   - **Build Command**：留空（零依赖，无需构建；若必填就填 `echo ok`）
   - **Start Command**：`node server.js`
   - **Instance Type**：Free
4. 点 **Create Web Service**，等部署完成，页面顶部会给出形如
   `https://xuan-guan-tu.onrender.com` 的网址——这就是手机可直接打开的网址。
5. 打开网址确认能玩，再把网址填进推广文案。

**免费档限制（务必知道）：**
- 无访问约 15 分钟后服务**休眠**，下一次打开要等约 30–60 秒唤醒，属正常现象。
- 本游戏房间存在内存里：服务休眠/重启后**所有房间消失**，玩家需重新建房。
  推广时如有人反馈「房号不存在」，多半是这个原因，重新建房即可。
- 免费档每月有运行时长上限，用完当月停服，次月恢复。

## 方法 B：Railway

1. 打开 https://railway.app ，用 GitHub 账号登录。
2. **New Project** → **Deploy from GitHub repo** → 选仓库。
3. Railway 会读 `package.json` 的 start 脚本自动部署（即 `node server.js`）；
   如未自动识别，在服务的 **Settings → Deploy** 里把 Start Command 设为 `node server.js`。
4. 在服务的 **Settings → Networking** 里点 **Generate Domain**，
   得到形如 `https://xuan-guan-tu-production-xxxx.up.railway.app` 的网址。
5. 打开确认能玩。

**注意：**
- Railway 现在以试用额度/付费套餐为主，免费试用额度用完会停服或要求绑卡升级，
  注册时留意控制台的额度提示；长期免费跑更推荐方法 A（Render）。
- 同样地，重新部署/重启后内存中的房间会消失。

---

## 部署后检查清单

- [ ] 手机浏览器（不登录任何账号）打开网址，能看到盘面和陀螺
- [ ] 单人模式转一次陀螺，落点与判词一致
- [ ] 两台手机：一台建房，另一台输房号加入，能开局并轮流转
- [ ] 把最终网址替换进小红书文案

## 本地自测（部署前可跑）

```bash
node test/test-online.js   # 自动拉起临时服务器跑联机全流程，见 TEST.md
```
