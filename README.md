# GTNH NEI Live

一个非官方的 GT New Horizons 网页配方浏览器：按物品或流体查询“如何制作”（R）与“用在哪里”（U），继续点击原料和产物追踪完整配方链。

基于 React、TypeScript、Hono 与 Web Worker，使用真实 NESQL 导出数据，而不是演示配方。桌面端使用索引／详情分栏，手机端使用列表／详情切换。

> 本项目不是 GTNH 官方服务。“实时更新”当前指网页每 60 秒检查公共镜像的数据版本，不是游戏存档或游戏内 NEI 的实时推送。

## 已实现

- 物品、流体名称、Tooltip、注册名搜索，以及 `@模组` 过滤。
- 配方／用途双向查询，机器分类、配方分页和原料／产物连续跳转。
- GregTech 电压、电流、EU/t、时长、总 EU、概率和可用 metadata 展示。
- 不消耗材料标记，与 GTNH NEI 中的 NC 含义一致。
- 收藏、最近查看、返回导航和带物品 ID 的分享链接。
- 公共数据集 ETag 检查、IndexedDB 完整缓存、PWA 应用壳与断网查询。
- 导入自己的 `data.bin` 和可选 `atlas.webp`；文件只在当前浏览器处理，不会上传到服务器。
- NEI 颜色 span、HTML 实体的纯文本清理；大配方集每页仅渲染 20 条，降低 DOM 压力。
- 375／390px 手机布局、44px 以上触控目标及桌面独立滚动区域。

## 数据来源与边界

默认公共镜像来自 [ShadowTheAge/gtnh](https://github.com/ShadowTheAge/gtnh) 的 GitHub Pages：

- `data.bin`：gzip 压缩的 NESQL 配方数据。
- `atlas.webp`：256 列物品与流体图集。
- 当前读取器支持 `DATA_VERSION = 7`。
- 数据源和显示版本在 [`contracts/types.ts`](contracts/types.ts) 中配置，版本号不是对 GTNH 官方最新版本的承诺。

首次载入约需下载 44 MB。下载完成后，配方数据和图集会写入 IndexedDB；之后即使上游不可达或浏览器完全断网，也可以使用已缓存版本。存储配额不足时仍可在联网状态下使用，但无法保证离线可用。

收藏、最近查看、当前数据源和缓存均只保存在当前浏览器，不跨设备同步。清除网站数据会删除这些内容。

GTNH 游戏内 NEI 的完整操作说明请优先查阅 [GTNH 官方 Wiki：Not Enough Items](https://wiki.gtnewhorizons.com/wiki/Not_Enough_Items)。网页版目前不覆盖游戏内的正则搜索、矿物词典专用搜索、书签分组、脉矿／蜂业等全部专用 Handler，也不提供物品生成或作弊功能。

## 使用自己的 NESQL 导出

上游项目使用 NESQL Exporter 模组和 C# 处理器生成网页数据。请以 [上游导出说明](https://github.com/ShadowTheAge/gtnh/blob/main/export/README.md) 为准，流程概要如下：

1. 按 [ShadowTheAge/nesql-exporter](https://github.com/ShadowTheAge/nesql-exporter) 的说明导出游戏数据，默认输出到 `.minecraft/nesql`。
2. 使用上游 `export` 处理器生成 `data.bin` 与 `atlas.webp`。
3. 打开网页的“数据”面板，在“导入自己的 NESQL 导出”中选择文件。
4. `data.bin` 必需；`atlas.webp` 可留空，此时使用文字回退图标。
5. 自己的导出不会自动同步；重新导出后需要再次手动导入。也可随时切回公共数据。

导入过程只在浏览器内读取 ArrayBuffer、写 IndexedDB 并启动 Worker，没有存档或导出文件上传接口。

## 本地开发

要求：Node.js 20+、MySQL，以及支持 `DecompressionStream("gzip")` 的现代浏览器。

```bash
git clone https://github.com/Ti726/gtnh-nei-live.git
cd gtnh-nei-live
npm install
cp .env.example .env
```

编辑 `.env`，设置本地 `APP_ID`、随机的 `APP_SECRET` 和 MySQL `DATABASE_URL`，然后执行：

```bash
npm run db:push
npm run dev
```

打开 `http://localhost:3000`。`.env` 已被 `.gitignore` 排除，不要提交真实凭据。首次 `npm install` 会生成本地锁文件；`npm run dev` 和 `npm run build` 会自动从文本数据还原两张 PWA PNG 图标，无需单独下载素材。

### 常用命令

```bash
npm run dev       # Vite + Hono 开发服务，端口 3000
npm run check     # TypeScript 项目检查
npm run lint      # ESLint
npm run test      # Vitest 单元测试
npm run build     # 前端与生产服务器打包
npm start         # 运行生产包，NODE_ENV=production
npm run db:push   # 开发环境同步数据库表结构
```

生产构建输出到 `dist/`：前端位于 `dist/public/`，服务器入口为 `dist/boot.js`。生产运行同样需要 `.env` 中的数据库配置。服务器必须将 API 和前端托管在同一端口，并允许浏览器跨域读取所配置的上游数据。

## 实现结构

```text
api/datasetRouter.ts          数据源 manifest、HEAD 版本检查
contracts/types.ts            公共数据源配置与共享类型
db/schema.ts                  数据源元数据表
src/workers/gtnh.worker.ts    解压、索引、搜索、配方／用途查询
src/lib/gtnh/repository.ts    NESQL 二进制读取（含上游 MIT 许可）
src/lib/gtnh-client.ts        Worker 请求封装
src/hooks/use-gtnh-dataset.ts 下载、缓存、导入与数据源切换
src/components/nei/           索引、图标、配方、详情和数据面板
public/sw.js                  离线应用壳
scripts/build-server.mjs      生产服务器 bundle
```

数据文件和图集不进入 Git 仓库，也不由生产服务器代理；浏览器直接从公共镜像读取，或从本机 IndexedDB 读取。MySQL 只保存数据源元数据，不保存用户收藏、存档或导入文件。

## 当前验证范围

已使用真实公共数据完成浏览器验收：完整下载和 Worker 解析、钢锭与钢粒配方、R／U、机器筛选、分页、连续跳链、搜索、收藏持久化、分享冷启动、本地导入、公共数据切换，以及完全断网后的缓存重开。桌面 1440／1024px 和手机 390／375px 已检查横向溢出与触控尺寸。

后续方向：游戏内自动推送、增量同步、更多专用 Recipe Handler、完整中文本地化、配方树与用料计算。这些方向不代表当前已经完成。

## 许可与署名

项目代码采用 [MIT License](LICENSE)。二进制读取逻辑基于 ShadowTheAge 的 MIT 代码适配，原许可证保留在 [`src/lib/gtnh/LICENSE`](src/lib/gtnh/LICENSE)。

Minecraft、GTNH 和各模组名称、图标及数据权利归各自作者。本项目是非官方社区工具。详见 [CREDITS.md](CREDITS.md)。
