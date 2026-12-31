# diary.rfcode.top Linux 部署

## 当前目录

- 源码：`/var/www/diary.rfcode.top/source`，由 `hostxit` 账号管理。
- 独立运行包：`/var/www/diary.rfcode.top/app`，由系统用户 `rfcode-diary` 运行。
- 环境配置：`/etc/rfcode/diary/app.env`，root 所有、权限 0600，不进入 Git。
- 上传文件：`/var/lib/rfcode/diary/uploads`，通过运行包内 `public/uploads` 符号链接访问。
- 运行缓存：`/var/cache/rfcode-diary`。
- 原数据库备份：`/var/backups/rfcode/diary/diary_db_backup_20261225.sql`。
- Nginx：`/etc/nginx/conf.d/diary.rfcode.top.conf`。
- HTTPS：`/etc/letsencrypt/live/diary.rfcode.top/`。

## 自有资源存储与 Find 预览

网页和小程序统一向 `POST /api/upload` 提交 multipart 文件，字段为 `file` 和 `subDir`（`photos` 或 `avatars`）。登录身份由 Cookie 或 Bearer token 提供，存储路径由后端生成。返回 `{ key, url }`；客户端必须使用返回的完整 URL，不拼接存储服务地址。

服务运行时需要配置：

```ini
MEDIA_ROOT=/var/www/cdn.rfcode.top
MEDIA_PUBLIC_URL=https://cdn.rfcode.top
```

资源目录独立于应用发布目录。更换存储时保留域名和对象 key，即可维持旧图片 URL。上传只接收最长 10 MB 的 JPEG、PNG、GIF、WebP、AVIF，文件扩展名按文件签名确定。照片上传必须登录；注册前头像可以使用 `subDir=avatars` 和 `purpose=temporary-avatar`，只写入随机命名的临时头像目录。

`GET /api/upload-token` 仅在显式设置 `LEGACY_QINIU_UPLOADS=1` 时提供旧客户端的七牛凭证，默认返回 410。切换时先部署兼容后端并配置资源域名，再发布新版小程序；旧版小程序退出使用前，不应直接禁用其上传接口。正式切换前核对七牛所有对象完整性并再次同步增量，不删除七牛原文件。

本轮先发布到 `https://find.rfcode.top/diary/`：

- 构建设置 `NEXT_PUBLIC_BASE_PATH=/diary` 和 `DIARY_STANDALONE=1`。
- 运行包：`/var/www/diary.rfcode.top/preview`；服务：`rfcode-diary-preview`，只监听 `127.0.0.1:3003`。
- 配置：`/etc/rfcode/diary-preview/app.env`，独立数据库 `diary_preview`、独立 JWT 密钥。
- 测试上传：`/var/lib/rfcode/diary-preview/media`，访问入口为 `https://find.rfcode.top/diary/media/`。
- 预览仅新增 Find 的 `/diary` 路由，正式 Diary 运行包、生产数据库和 CDN DNS 保持不变。
- 正式部署必须不带预览 base path 重新构建。小程序正常发布地址仍为 `https://diary.rfcode.top`，真机预览可暂时把 `app.js` 的 `apiBaseUrl` 指向 `https://find.rfcode.top/diary`，不要将预览地址作为正式发布配置推送。

定向测试：

```sh
node --experimental-strip-types --test tests/media-storage.test.mjs
```

应用使用已有 systemd 管理，无需 PM2。应用监听 `127.0.0.1:3001`，MySQL 8 监听 `127.0.0.1:3306`，Cloudflare 橙云代理域名。

## 构建和更新

由管理员从受保护配置注入环境变量后，以 `hostxit` 账号在源码目录执行：

```sh
npm ci --no-audit --no-fund
npx prisma generate
DIARY_STANDALONE=1 npm run build
```

`DIARY_STANDALONE=1` 生成 `.next/standalone`，只包含运行所需依赖。未设置时保留已有 `next start` 部署方式。

运行包包含 `.next/standalone`、`.next/static` 和 `public`；`public/uploads` 和 `.next/cache` 分别链接到上述持久数据、缓存目录。更新时保留这些链接和数据。构建验证完成后可以清理源码目录的 `node_modules`、`.next` 和下载缓存，运行包不依赖它们。

本次直接导入旧库备份，数据结构已用 Prisma diff 验证一致。仓库最初的迁移文件早于当前模型，不要在已导入的数据库上盲目运行旧迁移或重置数据库。

## 运维

```sh
systemctl status rfcode-diary
systemctl restart rfcode-diary
journalctl -u rfcode-diary -n 50 --no-pager
nginx -t
systemctl list-timers certbot.timer
```

证书使用 `/etc/rfcode/tls/cloudflare.ini` 做 DNS 验证，由已有 `certbot.timer` 自动续期；已有 deploy hook 会检查并重载 Nginx。续期模拟测试已通过。

导入备份包含 21 个用户、26 条日记、2 个圈子、6 条成员关系、5 条编辑申请和 30 条协作关系。旧库数据和七牛图片地址保持不变。微信小程序登录仍需使用真实微信临时登录 code 在设备端验收。
