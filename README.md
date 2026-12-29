# GTNH NEI Live

一个非官方的 GT New Horizons 网页配方浏览器，使用真实 NESQL 导出数据查询物品与流体的制作配方（R）和用途（U）。

## 功能

- 物品、流体、Tooltip、注册名与 `@模组` 搜索。
- 配方／用途双向查询、机器分类、分页和原料／产物连续跳转。
- GregTech 电压、电流、EU/t、时长、概率与不消耗材料展示。
- 收藏、最近查看、分享链接、完整数据缓存和断网查询。
- 在浏览器内导入自己的 `data.bin` 与可选 `atlas.webp`，不上传存档或导出文件。
- 桌面分栏与手机列表／详情布局。

## 数据与“实时”的边界

默认公共镜像来自 [ShadowTheAge/gtnh](https://github.com/ShadowTheAge/gtnh)，网页每 60 秒通过 ETag 检查数据版本。这里的“实时”不是游戏内 NEI 或存档的实时推送；自己的 NESQL 导出需要手动重新导入。游戏内自动推送属于后续方向。

游戏内 NEI 操作请优先参考 [GTNH 官方 Wiki：Not Enough Items](https://wiki.gtnewhorizons.com/wiki/Not_Enough_Items)。NESQL 数据的生成方式见[上游导出说明](https://github.com/ShadowTheAge/gtnh/blob/main/export/README.md)。

## 许可

项目代码采用 [MIT License](LICENSE)。二进制读取逻辑基于 ShadowTheAge 的 MIT 项目适配；Minecraft、GTNH 与各模组名称、图标和数据权利归各自作者。详见 [CREDITS.md](CREDITS.md)。
