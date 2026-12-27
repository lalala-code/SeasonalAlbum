# Seasonal Album · 四季相册

[MITNC-1.0 · No Claude](LICENSE) · [许可范围](#贡献与许可)

把按日期整理的照片放进一座会换季的花园。沿花径走过木桥，点开一朵花，或从树下相册进入螺旋星河。每张照片都有背面，可以写下拍摄地点、一段短注或当天的见闻。

![四季花园，春日的树、溪流、木桥与提灯旅人](docs/garden.jpg)

| 树下相册 | 回忆星河 |
| :---: | :---: |
| ![按年份翻阅照片](docs/album.jpg) | ![按空间位置查看相片](docs/spiral.jpg) |

以上画面均来自随项目提供的演示模式。36 张湖畔风景由浏览器即时绘制，演示过程中不请求外部图片、字体、地图或云服务。

[快速运行](#快速运行) · [制作自己的相册](#制作自己的相册) · [操作指南](#操作指南) · [部署](#部署) · [阿里云 OSS 加速](#阿里云-oss-加速) · [数据与隐私](#数据与隐私) · [测试与发布](#测试与发布) · [常见问题](#常见问题)

## 快速运行

准备 **Node.js 24 或更高版本**，在解压后的项目根目录执行以下命令。

```sh
node --version
node server.mjs
```

打开 [http://127.0.0.1:3000](http://127.0.0.1:3000)。第一次进入后，点击右上角的「树下相册」，用滚轮切换照片，点击中间的相纸翻面。按 `Ctrl+C` 停止服务。

- `npm start` 与 `node server.mjs` 等效。运行服务无需执行 `npm install`。
- 首次启动无需 Python、数据库安装程序或账号。前端使用本地 Three.js，服务端使用 Node 内置 HTTP、加密和 SQLite 模块。
- 通过运行中的服务打开页面。直接双击 `web/index.html` 无法注入相册数据。
- 推荐启用硬件加速的新版 Chrome、Edge、Firefox 或 Safari。浏览器和设备对 WebGL、音频、全屏功能的支持各有差异。

| 功能 | 本地演示 | 自建加密相册 |
| --- | --- | --- |
| 启动条件 | 默认目录没有 `album.enc` | 数据目录有 `album.enc` |
| 内容 | 36 幅程序绘制的插画 | 自行导入的照片、题注、序言 |
| 访问 | 仅本机演示，无密码 | 先输入相册密码 |
| 留言 | 仅保留到当前页面关闭或刷新 | 加密写入 SQLite |
| 图片来源 | 浏览器本地绘制 | 默认本站，可选阿里云私有 OSS 加速 |
| 访客管理 | 关闭 | 默认关闭，站点管理员可按需开启 |
| 适用场景 | 试用、调整界面、前端开发 | 本地收藏、通过 HTTPS 分享给受邀读者 |

## 制作自己的相册

仅制作或更新加密包时需要 **Python 3.10+、Pillow 和 cryptography**。可以在电脑完成图片处理，再将加密包交给只安装了 Node.js 的服务器。

### 1. 创建工作目录

以下命令均从项目根目录执行。虚拟环境仅供本机使用。

**Windows PowerShell**

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe tools/pack.py --init
```

**macOS / Linux**

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python tools/pack.py --init
```

后续命令中的 `python` 指已安装依赖的解释器。Windows 未激活虚拟环境时可直接使用 `.\.venv\Scripts\python.exe`。

`--init` 创建以下结构。已有的配置文件会保留。

```text
content/
├── album.json
└── photos/
```

### 2. 放入照片

把 JPEG、PNG 或 WebP 文件放在 `content/photos/` 顶层。支持 1 至 240 张，不递归子目录。动态图只使用首帧，带透明通道的图片合成白色背景。HEIC 或 RAW 照片请先导出为支持的格式。

日期依次取自手工指定的 `date`、纯数字文件名、EXIF 拍摄或创建时间。没有可靠日期时，工具会指出文件并停止。采用数字日期命名时请确保日期真实有效。

| 文件名 | 展示日期 | 同日顺序 |
| --- | --- | --- |
| `20240601.jpg` | 2024-06-01 | 第一张 |
| `202406011.jpg` | 2024-06-01 | 第二张 |
| `202406012.jpg` | 2024-06-01 | 第三张 |
| `2024060110.jpg` | 2024-06-01 | 后缀 10，排在后缀 2 之后 |
| `lighthouse.webp` | 从配置或 EXIF 读取 | 同日期和序号时按文件名排列 |

纯数字文件名的前 8 位为 `YYYYMMDD`，后续数字为序号。相册按自然年分组，支持跨年和同日多张。

### 3. 编辑标题、序言和照片背面

用 UTF-8 文本编辑器修改 `content/album.json`。最简单的做法是只改标题和序言，保留 `"photos": {}`。所有符合条件的文件都会进入相册。

下面的完整示例假定目录中有 `20240601.jpg` 和 `lighthouse.webp`，使用时把文件名换成实际名称。

```json
{
  "title": "沿海散步",
  "intro": "沿海岸线走过的几个下午。\n\n晴天能望见远处的岛。",
  "photos": {
    "20240601.jpg": {
      "note": "退潮后露出的礁石。"
    },
    "lighthouse.webp": {
      "date": "2024-09-16",
      "note": "最后一班渡船离开了码头。"
    }
  }
}
```

| 字段 | 用途 |
| --- | --- |
| `title` | 相册标题，1 至 32 个字符。短标题更适合手机 |
| `intro` | 序言，最多 20000 个字符。用 `\n\n` 分段，留空时显示标题 |
| `photos` | 以带扩展名的完整文件名为键，仅填写需要设置的照片 |
| `date` | 可选的 `YYYY-MM-DD` 日期，优先级最高 |
| `note` | 可选的照片背面文字，最多 1000 个字符。留空时显示相册标题 |

配置中的文件名须与实际文件完全一致，包括大小写。文字按纯文本显示。JSON 不支持注释或末尾多余的逗号。

### 4. 检查并打包

```sh
python tools/pack.py --check
python tools/pack.py
node server.mjs
```

`--check` 校验配置、文件列表和日期，完整的图片解码在打包阶段执行。打包时终端会要求输入两次密码，输入不回显。建议使用密码管理器生成的独立长口令，至少 12 个字符，最多 128 个 UTF-16 单元。

成功后得到 `data/album.enc`。如果演示服务还在运行，请先停止再启动。重新打开首页即可看到密码页。先试着解锁一次，再复制或部署加密包。

**妥善保存原图、配置和密码。** 加密包中的图片已缩放并重新编码。忘记密码时，需从原图和配置重新打包。

### 5. 增删照片或修改密码

1. 停止服务，备份 `content/` 和整个 `data/`。
2. 在 `content/photos/` 增删照片，调整 `content/album.json`，移除已删除照片的配置。仅改密码时可跳过此步。
3. 运行 `python tools/pack.py --check`，再运行 `python tools/pack.py --replace` 并输入新包的密码。
4. 启动服务，检查照片顺序、题注与已有留言。

工具在临时目录完成写入，成功后一次性替换目标文件。未指定 `--replace` 时拒绝覆盖。更新时只替换 `album.enc`，保留 `state/`。

照片留言按文件名生成的标识关联。插入更早的照片不会使原留言错位。重命名或移除照片后，失去关联的留言仍能在全部留言中看到。避免用旧文件名存放内容完全不同的新照片。重新打包会重置浏览器中本册的花朵已读状态。

### 可选的独立目录

```sh
python tools/pack.py --content ./content --data ./data --check
python tools/pack.py --content ./content --data ./data
```

`--content` 是包含 `album.json` 和 `photos/` 的目录。`--data` 是保存 `album.enc` 的目录。自定义目录时，请自行将真实数据放在仓库之外，并让服务端 `ALBUM_DATA` 指向正确位置。

## 操作指南

| 场景 | 桌面 | 手机 |
| --- | --- | --- |
| 花径 | 点击地面移动、WASD 行走，滚轮缩放 | 点按地面，双指缩放，可切换全景 |
| 四季 | 点当前季节切换，在设置中调节自动轮换和过渡时间 | 点季节按钮或打开设置 |
| 年份 | 点左上角年份，滚轮或选择年份 | 拖动年份转盘并选择 |
| 树下相册 | 滚轮、方向键、底部时间轴切换，点击相纸翻面 | 滑动切换、轻点翻面、双指缩放 |
| 回忆星河 | 选择照片聚焦，再点一次回到相册，Esc 返回 | 点按聚焦或返回，双指调整视野 |
| 相册序言 | 从右上角打开，底部进入「满树星光」 | 滚动阅读，点树冠上的照片打开大图 |
| 留言 | 可写全册留言、序言留言或某张照片的留言 | 同样支持按照片查看和回复 |
| 锁定 | 私密模式中通过设置退出 | 退出后需重新输入密码 |

花径每年最多选取三个不同日期作为入口。树下相册、星河和满树星光包含整册照片。花朵的已读标记与场景换季互相独立。声音需手动开启，浏览器不支持原生全屏时会尝试简洁视图。

## 部署

### 环境变量

服务监听 `127.0.0.1`，适合与同机的 HTTPS 反向代理配合使用。项目读取进程环境变量，不自动加载 `.env`。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 本机监听端口 |
| `ALBUM_DATA` | 项目下的 `data` | 加密包及运行状态所在目录，部署时建议使用仓库外的绝对路径 |
| `SITE_ORIGIN` | `http://127.0.0.1:端口` | 公网访问必须填写完整 HTTPS 源，不带路径、查询参数或末尾斜线 |
| `REQUIRE_ALBUM` | `0` | 设为 `1` 时，没有加密包就拒绝启动 |
| `VISIT_LOG` | `0` | 设为 `1` 时启用访客记录及独立管理页，仅私密模式有效 |
| `OSS_ENABLED` | `0` | 设为 `1` 启用阿里云 OSS，另需下节所列参数和带 OSS 资源的加密包 |

设置了 `SITE_ORIGIN` 为公网源、显式指定 `ALBUM_DATA` 或启用 OSS 后，缺少加密包也会拒绝启动。

### 服务器目录

服务器运行需要 `server.mjs`、`package.json`、`lib/` 和 `web/`，并请保留许可证文件。数据单独放在服务账号可读写的非公开目录。示例部署结构如下。

```text
/opt/seasonal-album/       程序文件
/var/lib/seasonal-album/
├── album.enc              本地制作后上传
└── state/                 首次启动自动创建
    ├── messages.db        留言数据库
    ├── messages.key       数据加密主密钥
    ├── visits.db          可选的访客数据库
    └── visits-admin.txt   可选的管理密码文件
```

请用普通服务账号运行 Node。程序目录仅需读取，数据目录需要写入权限。不要将项目目录、原图目录或数据目录设成静态网站根目录。将 `album.example.org` 换成自己已配置证书和 DNS 的域名。

```sh
cd /opt/seasonal-album
SITE_ORIGIN=https://album.example.org \
ALBUM_DATA=/var/lib/seasonal-album \
REQUIRE_ALBUM=1 PORT=3000 node server.mjs
```

使用进程管理器时，设置相同的工作目录和环境变量，启动命令为 `node server.mjs`。使用同机 Node 运行环境即可，推荐单进程部署。应用的登录会话保存在内存中，多进程轮询会导致登录状态不一致。

### Nginx / OpenResty

在已配置 HTTPS 的 `server` 块中设置以下反代。若已存在 `location /`，合并到原块，避免重复声明。

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header Connection "";
    proxy_cache off;
    access_log off;
}
```

- HTTP 跳转到 HTTPS。在代理上覆盖转发头，限制外部直接访问 Node 端口。
- 以独立域名根路径部署。若代理运行在另一个容器中，该容器内的 `127.0.0.1` 指向容器自身，需要按网络拓扑安排同机反代。
- 相册路径含随机会话标识，请避免在上层代理、监控工具和日志服务里保存完整 URL。分享首页地址即可。
- 不要让公共 CDN 缓存登录后的页面、图片、缩略图、签名链接或接口。默认所有照片从本站受保护的接口加载。跨区域访问较慢时可选用下面的 OSS 加速。
- 上线后用无痕窗口检查首页、错误密码、正常解锁、锁定退出。未登录直接访问 `/photo/0` 和 `/thumb/0` 应得到 404。

## 阿里云 OSS 加速

仅在需要时启用。普通相册和本地演示保持原有启动方式。使用 OSS 会产生存储、请求和流量费用。

登录后，浏览器向本站申请短时签名链接，直接从私有 Bucket 下载加密大图、缩略图和场景贴图，再使用 Web Crypto 解密。本站仍负责密码页、相册数据、签名、留言及可选的访客记录。浏览器会合并重复请求，最多同时加载 6 个对象，页面内保留约 20 MiB 的图片缓存。当 OSS 超时、拒绝访问或对象校验失败时，自动改从本站加载。

### 1. 在本机导出

先按上文准备 `content/`，然后在本机执行下面的命令。

```sh
python tools/pack.py --check
python tools/pack.py --oss
```

已有加密包时先备份，更新命令为 `python tools/pack.py --oss --replace`。打包工具只在本机生成文件，不会连接云服务。已有的普通包仍可使用本地模式，要加速请从原图重新打包。

| 生成内容 | 放在哪里 |
| --- | --- |
| `data/album.enc` | 仅放在运行 Node 的服务器数据目录，作为登录验证和图片回退来源 |
| `data/oss-upload/<版本号>/` | 只把这个版本目录及其内部的 `.bin` 对象上传到私有 Bucket |
| `data/state/` | 留在服务器，原有留言和管理数据保持不动，禁止上传到 Bucket |

版本号由工具随机生成，每次重新打包都会变化。每册包含 3 个场景对象，另加每张照片的 2 个对象。每个对象用独立随机 IV 和本册的 AES-256-GCM 媒体密钥加密，认证数据绑定版本和对象编号。媒体密钥封装在 `album.enc` 的加密清单里，上传目录没有密钥、原始文件名、日期或题注。

### 2. 准备私有 Bucket

1. 选择距离读者较近的 OSS 地域，创建 **私有读写** 的 Bucket，启用阻止公共访问。不要给对象单独设置公共读权限。
2. 在 OSS 控制台进入 Bucket 的「文件管理」，创建 `albums/` 目录。将打包器输出的整个版本目录上传到里面，保留版本号。最终对象路径应为 `albums/<版本号>/0.bin`、`albums/<版本号>/1.bin` 等。勿上传整个 `data/`、`oss-upload/` 外层目录、`album.enc`、`content/`、环境文件或数据库。
3. 为服务器单独创建只读 RAM 身份。仅允许 `oss:GetObject`，资源限定为 `acs:oss:*:*:你的Bucket名/albums/*`。无需列举 Bucket、写入或删除权限。上传时使用另一套凭据。自定义前缀时同步调整 RAM 策略和对象路径。
4. 在 Bucket 的「跨域设置 CORS」中新增规则。来源填相册的完整源，例如 `https://album.example.org`。允许方法填 `GET`，允许 Headers 可填 `*`，无需暴露额外响应头或允许携带凭据。若需本地联调，另加实际的本地源，例如 `http://127.0.0.1:3000`。CORS 只约束浏览器读取，Bucket 仍需私有权限和签名。
5. 如使用自定义域名，请先在 OSS 绑定域名、配置 DNS 和 HTTPS 证书。防盗链规则需允许空 Referer，程序不会向 OSS 发送相册页面地址。请确保域名保留签名查询参数，且下载时不跳转到其他主机。

### 3. 配置 Node 服务

将仓库中的 [空白配置模板](.env.example) 复制到仓库外的非公开文件，例如 `/etc/seasonal-album/album.env`。实际凭据只填在该文件或进程管理器的环境变量中。请限制文件权限，例如仅允许服务账号读取。下表中的名称均为示例。

| 变量 | 示例或填写方法 |
| --- | --- |
| `OSS_ENABLED` | `1` 启用，`0` 关闭。关闭后不读取云凭据，也不发起 OSS 请求 |
| `OSS_REGION` | 地域 ID，例如 `cn-hangzhou`，省略 `oss-` 前缀 |
| `OSS_BUCKET` | 自己的 Bucket 名，例如 `sample-photos` |
| `OSS_PREFIX` | 默认 `albums`。也可用 `gallery/photos`，每段仅含英文字母、数字、下划线和短横线，不带首尾斜杠 |
| `OSS_ORIGIN` | 默认留空，自动使用标准公网域名。若绑定了自定义域名，填 `https://media.example.org`，不带路径和末尾斜线 |
| `OSS_ACCESS_KEY_ID` | 服务器只读身份的 AccessKey ID |
| `OSS_ACCESS_KEY_SECRET` | 对应的 AccessKey Secret，保密，仅在服务器使用 |
| `OSS_SECURITY_TOKEN` | 固定 RAM 密钥留空。使用 STS 临时密钥时填入配套的令牌，过期前更新整组变量并重启 |

同一个配置文件中也要按上文部署要求填写 `SITE_ORIGIN`、`ALBUM_DATA`、`PORT`，生产环境建议 `REQUIRE_ALBUM=1`。启动时显式加载。

```sh
cd /opt/seasonal-album
node --env-file=/etc/seasonal-album/album.env server.mjs
```

也可直接在面板的 Node 运行环境里设置这些变量，启动命令仍是 `node server.mjs`。进程环境中已有的值优先于 `--env-file`。启用 OSS 但缺少必填项或域名格式不正确时，服务会报配置错误。若当前加密包没有 OSS 清单，登录后仍使用本站图片。

### 4. 验证、更新和关闭

- 在无痕窗口访问相册并登录。打开浏览器开发者工具的「网络」，筛选 `.bin`。首次打开树下相册，应看到从 OSS 域名返回的 `200` 响应。解密后图片元素使用 `blob:` 地址，这是正常现象。
- 若只看到本站 `/photo/` 或 `/thumb/`，检查是否用 `--oss` 打包、Node 环境变量是否生效、版本目录是否多了一层。`403` 时检查服务器时间、地域、RAM 权限、STS 有效期、防盗链和 CORS。若反向代理额外设置 CSP，其 `connect-src` 也要允许所用的 OSS 域名。
- 签名采用 OSS V4，有效期 5 分钟。客户端会按需提前刷新链接。锁定后本站停止签发，已发出的链接在过期前仍可能下载密文。登录用户的浏览器会获得本册的媒体解密密钥。签名 URL 中含 AccessKey ID，使用 STS 时还含临时令牌。请勿分享链接、包含请求参数的截图或网络日志。本站不会把 AccessKey Secret 发给浏览器。
- 更新时，先上传新版本的密文目录，再替换服务器上的 `album.enc` 并重启。确认可用前保留旧版本及其配套的加密包。回滚时恢复匹配的加密包，切勿混用版本。清理旧对象由部署者自行决定。
- 设置 `OSS_ENABLED=0` 并重启即可恢复本地模式，原有的加密包继续有效。关闭 OSS 不会删除云端对象。

## 数据与隐私

### 访问范围

一册使用一个共享密码。持有密码的人可以浏览整册照片、阅读并发送留言。留言署名由访问者填写，不能作为身份认证。照片一旦展示，已授权的浏览者就能截图或保存。

- 相册会话固定 30 分钟，最多同时保留 8 个。旧链接失效后返回密码页。切回前台时会检查登录状态。
- 浏览器本地保存季节偏好和花朵已读标记。共用设备时建议主动锁定，必要时清理站点数据。
- 服务端验证密码并解密内容，部署者需要信任服务器和反向代理。HTTPS 保护传输过程。
- 打包器按照片方向修正画面，大图最长边 2400 像素，缩略图最长边 288 像素，重新编码为 JPEG，不复制 EXIF 或 GPS。照片画面本身仍可能包含敏感信息。

### 加密与备份

`tools/pack.py` 与 `lib/archive.mjs` 共享同一文件格式。每次打包生成新的随机盐，用 PBKDF2-HMAC-SHA256 派生密钥，采用 AES-256-GCM 分块认证加密。解锁后仅在需要时读取对应图片。请保留两端兼容性测试。

留言内容和可选访客数据使用服务器生成的密钥保护。时间、顺序及分组索引仍可能以明文存在数据库里。密钥与数据库保存在同一服务器，取得两者的人可能读取内容。

备份时停止服务，完整复制数据目录，包括 SQLite 附属文件和 `messages.key`。原图与配置另行备份。恢复时先还原整套数据，再启动程序。若要部署另一本完全独立的相册，应为它分配新的数据目录。

### 可选的访客管理

默认不采集服务端浏览明细。确有需要时，在了解当地隐私要求并告知访问者后设置 `VISIT_LOG=1` 并重启。开启后登录页会显示记录范围。

- 用 `state/visits-admin.txt` 中自动生成的独立管理密码访问 `/visits`。管理会话有效期 15 分钟。不要把该文件发布或发给访客。
- 按登录 IP 和时间归组，记录打开的栏目、前台停留约 1 秒的照片编号、日期及翻面。快速掠过和缩略图预加载不计作逐张观看。断网可能导致记录不完整。
- 管理员可逐次确认删除。数据保留到手动删除，关闭功能不会清除已有数据库或备份。IP 不能证明访问者身份。
- 修改管理密码时停止服务，编辑 `state/visits-admin.txt`，使用 16 至 128 字节的独立随机口令，保存后重启。相册密码仅通过重新打包修改。

## 项目结构

```text
SeasonalAlbum/
├── server.mjs                HTTP 服务、会话、资源白名单、留言
├── lib/
│   ├── archive.mjs           解锁及流式读取
│   ├── oss.mjs               可选的 OSS V4 短时签名
│   ├── login.html            密码页
│   ├── visits.mjs            可选访客存储与管理鉴权
│   ├── visit-client.js       前台浏览事件
│   └── visit-page.mjs        管理页面
├── web/
│   ├── index.html            页面骨架、资源顺序
│   ├── bootstrap.js          演示与私密模式共用入口
│   ├── demo.js               本地生成的示例风景
│   ├── oss-client.js         加密对象下载、解密、复用及本站回退
│   ├── garden.js             地形、河道、相机、旅人寻路
│   ├── traveler-model.js     角色模型和动作
│   ├── album.js              花径、换季、照片和序言
│   ├── moon.js               树下相册及日期时间轴
│   ├── sky.js                星空、星河布局和图片切换
│   ├── light-tree.js         满树星光及大图浏览
│   └── messages.js           留言交互
├── examples/album.json       空白内容模板
├── .env.example              空白服务端配置，实际配置请另存
├── tools/pack.py             本地加密打包
├── tools/release.py          源码发布打包
├── tests/                    演示、私密模式和浏览器测试
└── docs/                     演示截图
```

## 测试与发布

**演示和签名测试**只需要 Node.js，测试使用临时副本及虚构凭据，包含与阿里云官方 SDK 输出比对的签名用例。

```sh
npm test
```

**私密模式测试**需要上文的 Python 依赖，自动生成测试图片和临时密码。覆盖日期排序、EXIF 移除、加密读写、留言持久化及过期链接。

```sh
python -B tests/integration.py
```

**浏览器测试**可选，使用 Python Playwright。第一次安装 Chromium 需要下载浏览器。已安装 Chrome 时也可将环境变量 `CHROME_CHANNEL` 设为 `chrome`，跳过第二条命令。

```sh
python -m pip install playwright
python -m playwright install chromium
python -B tests/browser.py
python -B tests/oss_browser.py
```

OSS 测试使用临时相册和浏览器拦截的模拟对象，验证加密加载、缓存、拒绝访问、对象错位、自动回退和退出。测试不会连接真实 Bucket。实际的 DNS、证书、CORS 和 RAM 配置需在自行部署时验证。

**发布源码**时运行下面的命令，生成 `dist/SeasonalAlbum.zip`。只需 Python 标准库。

```sh
python tools/release.py
```

发布工具仅打包明确列出的源码与已核对的示例资产，拒绝指向外部的符号链接，并检查部分常见的敏感数据格式。空白 `.env.example` 模板、截图、场景图和 Three.js 均固定了 SHA-256。修改后请检查内容、元数据和授权，确认模板没有真实配置，再更新 `REVIEWED`。新增源码需加入 `SOURCES`。

`package.json` 中的 `"private": true` 用于防止误发到 npm。公开托管源代码、分发源码压缩包或自行部署均无需改动此字段。

`.gitignore` 忽略默认输入目录、数据目录、密码文件、数据库、虚拟环境和打包产物。发布前仍需人工检查 `git status --short`、`git diff --cached` 和历史提交，确认没有把私人素材嵌入代码或文档。忽略规则不会移除已经提交过的文件。

## 常见问题

| 现象 | 检查方法 |
| --- | --- |
| 首页显示 403 | 本地使用 `127.0.0.1` 和终端显示的端口。公网检查 `SITE_ORIGIN`、Host 和转发协议 |
| 生成加密包后还是演示 | 重启服务，确认 `ALBUM_DATA` 与打包目标一致，文件名为 `album.enc` |
| 提示无法找到 `node:sqlite` | 确认实际启动服务的 Node.js 版本为 24 或更高 |
| 无法判断照片日期 | 使用数字日期文件名，或在 `album.json` 中为该文件设置 `date` |
| 星河或花园运行缓慢 | 检查硬件加速，减少单册张数，开启系统的减少动态效果选项，关闭多余的 3D 标签页 |
| 代理返回 502 | 检查 Node 是否在监听、反向代理与服务是否共用同一个本机网络 |
| 忘记相册密码 | 用原图和配置重新打包。保留运行状态目录以继续使用留言 |
| 管理页返回 404 | 仅在加密模式启用 `VISIT_LOG=1` 后可访问。修改环境变量后需重启 |

## 贡献与许可

欢迎提交可复现的问题和改进。建议提供浏览器版本、设备类型、视口尺寸、操作步骤与预期结果。请使用演示模式或自行生成的测试图片复现，勿附真实相册、访问凭据、数据库、访客记录或登录后的链接。

本项目的原创代码和文档采用 [MIT + NO CLAUDE（MITNC-1.0）](LICENSE)，标识为 `LicenseRef-MITNC-1.0`。我们反对 Anthropic 将这些作品用于模型训练、评估或其他用途。许可第 2 条明确排除 Anthropic, PBC、其关联方及条款中列明的相关代理和系统。该限制也适用于再分发和衍生作品。

其他使用者可按许可条款使用、修改、分发和商用。请保留版权声明、许可和排除条款。独立使用者出于自身目的使用工具的规定见第 2(c) 条。由于许可限制了特定使用者，本项目公开提供源码，属于源码可用许可（source-available），不符合 OSI 的开源定义。完整条款以 [LICENSE](LICENSE) 为准，取自 [MITNC-1.0 原文](https://github.com/the-shop/mitnc/blob/v1.1/versions/MITNC-1.0/LICENSE)。

第三方组件沿用各自的许可证。随包提供的 Three.js r160 保留其[原始 MIT 声明](THIRD-PARTY-NOTICES.txt)。制作私密相册时使用的 [Pillow](https://python-pillow.org/) 和 [cryptography](https://cryptography.io/) 分别遵循各自的许可条款。

演示插画由 `web/demo.js` 通过 Canvas 绘制。`docs/` 的三张截图取自本项目的演示模式。`web/meadow.png` 是使用 OpenAI ImageGen 生成的植物图集，`web/blossom.png` 与 `web/traveler-flat.png` 是花树和旅人的场景素材。若要单独再分发场景素材，请先确认拥有相应权利。自行导入的照片与文字归各自的权利人所有。
