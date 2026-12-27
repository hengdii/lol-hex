# 海克斯工坊

英雄联盟海克斯大乱斗的离线查询与出装模拟器。手动选择英雄、四轮符文和敌方英雄，也可以直接设置坦克、法伤、物伤、回复、长手、控制和突进人数。网页在浏览器内计算，适合手机和电脑。

## 试用

安装 Node.js 22.12 或更高版本，在仓库根目录执行以下命令。

```sh
cd web
npm ci
npm run demo
npm run preview:demo
```

桌面打开 [本机首页](http://127.0.0.1:4173/)。手机连接电脑所在的可信 Wi‑Fi，扫描 `web/phone-qr.png`。若检测不到局域网地址，请看[手机预览说明](web/README.md)。要独立使用，可以在桌面浏览器打开生成的 `web/build/demo/offline/hex-workshop.html`。

**公开演示版使用 7 位英雄、自制占位图和虚构的统计、评级与价格。** 它可以演练四轮选择、出装、对照和数据说明。真实数据快照、游戏素材、安装程序及包含它们的离线页面均未随源码分发。已有匹配格式且具备使用权限的本地文件时，按[本地构建说明](web/README.md#使用本地数据)生成完整版。

## v1.2

- **查询** 支持按英雄、分段、轮次和稀有度查看符文，区分标准选取率、来源评级和样本量。手写图鉴可带入模拟器。
- **搭配** 提供均衡、保护和施压三套方案。手动锁定流派，或按顺序锁定最多四件已购装备，查看下一件和剩余标价。
- **核对** 点三件顺序可查看统计依据。点搭配思路可去掉对手或单张符文做对照。三件装、鞋子、后续单件、双符文和三符文均有独立的样本范围。
- **隐私** 不接入游戏客户端，无需登录，不读屏。页面不上传或持久保存选择。预览只提供首页和下载，分享地址不含本局输入。

### 读懂结果

蓝绿色表示来源统计，金色表示本地规则，蓝色表示已购。演示版的所有数据都标为演示。使用真实快照时，来源未提供同时限定英雄、多轮符文、购买顺序及对手的完整样本。三件套的记录数仅适用于对应口径。四轮只检查已收录的子组合。本项目不计算或展示胜率。

详见[数据和规则](docs/推荐依据.md)及[构建和测试](web/README.md)。

---

海克斯工坊 is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
