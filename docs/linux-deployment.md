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

## 自有资源存储

网页和小程序统一向 `POST /api/upload` 提交 multipart 文件，字段为 `file` 和 `subDir`（`photos` 或 `avatars`）。登录身份由 Cookie 或 Bearer token 提供，存储路径由后端生成。返回 `{ key, url }`；客户端必须使用返回的完整 URL，不拼接存储服务地址。

服务运行时需要配置：

```ini
MEDIA_ROOT=/var/www/cdn.rfcode.top
MEDIA_PUBLIC_URL=https://cdn.rfcode.top
```

资源目录独立于应用发布目录。更换存储时保留域名和对象 key，即可维持旧图片 URL。上传只接收最长 10 MB 的 JPEG、PNG、GIF、WebP、AVIF，文件扩展名按文件签名确定。照片上传必须登录；注册前头像可以使用 `subDir=avatars` 和 `purpose=temporary-avatar`，只写入随机命名的临时头像目录。

`GET /api/upload-token` 仅在显式设置 `LEGACY_QINIU_UPLOADS=1` 时提供旧客户端的七牛凭证，默认返回 410。正式版本已停止签发七牛上传凭证，旧版直传客户端需要更新。七牛原文件保留，资源文件路径与旧图片链接保持一致。

新版已正式部署到 `https://diary.rfcode.top/`，不设置预览 base path。Find 的 `/diary` 预览入口和 `rfcode-diary-preview` 服务已退役，生产继续使用 `diary_db`，不导入预览数据。

生产配置使用 `MEDIA_ROOT=/var/www/cdn.rfcode.top`、`MEDIA_PUBLIC_URL=https://cdn.rfcode.top` 和 `LEGACY_QINIU_UPLOADS=0`。systemd 仅额外开放 `public/diaryRecord` 子目录的写权限。CDN 域名已通过 Cloudflare 橙云提供本机静态文件。

小程序源码：`/var/www/diary.rfcode.top/diaryRecord-wx/`。生产 API 地址仍为 `https://diary.rfcode.top`，需要将仓库中的新版小程序上传并发布，源码推送不等于微信版本发布。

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

电脑网页在宽度至少 1200px 的窗口中使用一屏三行三列，每页 9 条，底部提供页码、上一页/下一页及直接跳页；各端搜索均在服务端匹配全部记录。600–1199px 为平板（两列），600px 以下为手机（一列），均每批加载 9 条，接近列表底部时自动追加；失败时暂停自动请求，支持点击重试。调整窗口或切换筛选时重置分页，旧请求不会覆盖新列表。

列表 API 默认页容量仍为 20，兼容现有小程序；网页各尺寸均显式传 `limit=9`，可选 `q` 用于搜索。分页参数限制为有效正整数，容量最大 100，排序增加 ID 作为同日期记录的稳定排序依据。

分页定向测试：`node --experimental-strip-types --test tests/pagination.test.mjs`。发布前还需验证电脑视口高度、跳页、空搜索以及手机/平板触底追加、失败重试行为。

```sh
systemctl status rfcode-diary
systemctl restart rfcode-diary
journalctl -u rfcode-diary -n 50 --no-pager
nginx -t
systemctl list-timers certbot.timer
```

证书使用 `/etc/rfcode/tls/cloudflare.ini` 做 DNS 验证，由已有 `certbot.timer` 自动续期；已有 deploy hook 会检查并重载 Nginx。续期模拟测试已通过。

导入备份包含 21 个用户、26 条日记、2 个圈子、6 条成员关系、5 条编辑申请和 30 条协作关系。旧库数据和七牛图片地址保持不变。微信小程序登录仍需使用真实微信临时登录 code 在设备端验收。
