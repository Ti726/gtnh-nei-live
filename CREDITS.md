# 署名与第三方说明

## GTNH 与官方资料

- [GT New Horizons](https://www.gtnewhorizons.com/) 及各模组由其各自作者维护。
- [GTNH 官方 Wiki：Not Enough Items](https://wiki.gtnewhorizons.com/wiki/Not_Enough_Items) 是游戏内 NEI 功能与快捷键的优先参考资料。
- 本项目不是 GTNH 官方产品，未获得 Mojang、GTNH 团队或模组作者的背书。

## 数据与二进制读取

- [ShadowTheAge/gtnh](https://github.com/ShadowTheAge/gtnh)：公共 NESQL 数据集、图集和配方计算项目。
- [ShadowTheAge/nesql-exporter](https://github.com/ShadowTheAge/nesql-exporter)：游戏数据导出器。
- `src/lib/gtnh/repository.ts` 基于 ShadowTheAge/gtnh 的 MIT 读取逻辑适配。上游 MIT 许可证完整保留在 `src/lib/gtnh/LICENSE`。
- 默认网页数据从 `https://shadowtheage.github.io/gtnh/data/` 读取。上游不可用时，已缓存数据仍可查询。

## 素材权利

图集中的 Minecraft、GTNH 和各模组物品名称及图标，其著作权、商标和其他权利归对应作者所有。这些素材仅用于非官方社区配方查询，不应被当作本项目原创素材或单独按项目 MIT 许可再分发。

项目应用图标和界面由本项目绘制，不代表任何游戏或模组官方标识。

## 开源组件

本项目使用 React、Vite、TypeScript、Hono、tRPC、Drizzle ORM、Radix UI、shadcn/ui、Lucide、idb-keyval 等开源依赖。各依赖的许可证保留在其 npm 包中。
