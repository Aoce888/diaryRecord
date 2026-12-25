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
