# 海克斯工坊 · 使用与开发

## 手机预览

1. 让电脑和手机连上同一个可信 Wi‑Fi，保持电脑唤醒。在 `web` 目录运行 `npm run preview`。macOS 也可双击「启动手机预览.command」。
2. 用手机相机扫描 `phone-qr.png`，在系统浏览器打开。电脑可访问 [本机首页](http://127.0.0.1:4173/) 后点「分享」。
3. 确认整页加载完成，断网后可继续选择。保留标签页，刷新会重新请求页面并清空修改。换 Wi‑Fi 后需重启服务并使用新的二维码。
4. 结束后在启动窗口按 Control+C，或双击「停止手机预览.command」。该脚本只处理本项目目录中从默认命令启动的预览。

服务绑定本机回环地址和检测到的一个私有 IPv4 地址，端口 4173。该网络内能访问此端口的人可以打开页面和下载整个文件。服务不记录访问日志，链接不包含用户的英雄、符文、阵容或已购信息。只分享有分发权限的内容。请勿进行公网端口映射。

若手机连不上，请确认终端输出的地址与二维码一致，检查访客 Wi‑Fi 隔离和本机对 Node 的入站许可。单个 HTML 文件可以由电脑浏览器直接打开。部分手机文件预览器或聊天应用无法执行本地脚本，这种情况下优先使用同一网络的扫码入口。

## 体验路径

- 打开布兰德示例，第三轮选「侵蚀」，第四轮选「尤里卡」。点击「规则推演」并选第四轮，对照去掉尤里卡前后有什么变化。
- 在「调整特征」手动增加一名坦克。人数允许重叠。完成一次敌方英雄选择后恢复头像推算。
- 点击「锁定已购」，按购买顺序选择装备。确认后只重排未买的部分。切换流派或分段保留锁定，切换英雄、带入图鉴和重置会清空锁定。
- 点「对比」查看三条路线和各自独有的装备。点装备可查看对应记录与选择理由。统计来自不同表格，详见[推荐依据](../docs/推荐依据.md)。
- 打开「海克斯排行」，选择一名英雄。可以看标准选取率或按分段切换综合、第 1 到第 4 轮的评级和样本量。从详情页可填入对应轮次。
- 从「玩法图鉴」带入英雄和三张符文，会根据当前阵容重新计算装备。图鉴的示例装备只作参考。

## 构建

使用 Node.js 22.12+、npm 及本目录的锁文件。安装依赖时需要连接 npm，网页运行时无外部依赖。

```sh
npm ci
npm run demo
npm run test:demo
npm run preview:demo
```

公开演示数据与占位图由 `scripts/demo.mjs` 生成，放在独立的 `build/demo` 下。演示统计和价格全部虚构。`npm run build`、`npm test` 在没有本地输入时自动使用演示版。`npm run preview` 优先使用已生成的完整版。若明确要预览演示版，请用 `npm run preview:demo`。

## 使用本地数据

适配器只读静态 JSON 和已授权的 WebP 图标。需要 Python 3.9+。环境变量 `HEX_SOURCE` 指向已有的 `app` 目录，默认在 `../HEX_PICK_4.2.0/app`。可在构建前用 `export HEX_SOURCE=/path/to/app` 指定其他位置。

- `cache/version.txt` 指向标准包子目录，需含 manifest、英雄、符文、装备和逐英雄详情。
- `cache/aramkit` 下需要补丁一致的 manifest、两组分段详情和中文资源。构建器挑选同补丁中日期最新的一组，不混合不同补丁。
- `assets/img` 需含 champions、augments、items 下对应 ID 的 WebP。英雄横幅优先使用 `build/small` 或 `build/splash` 的本地素材，缺失时用头像替补。

```sh
npm run data
npm run verify:data
npm test
npm run build
npm run preview
```

可选的 `python3 scripts/splash.py` 会按本地英雄列表从 Riot Data Dragon 获取横幅，须在数据生成后单独运行。常规构建、预览和运行页面均不会自动获取新数据。更新需提供同版本输入，重跑数据生成、校验、测试和构建。新英雄、装备、互斥关系及符文效果需复核规则。

完整离线文件为 `offline/hex-workshop.html`。生成脚本会先写完新文件再替换旧页面。Vite 对普通 `art.js` 脚本和大型内联数据块的提示源于单文件打包，`scripts/single.mjs` 会检查并内联资源。只在可信网络分享具有分发权限的文件，无需对外提供项目目录。

## 验证

```sh
npm run test:stress
npx playwright install chromium webkit
npm run test:browser
npm run test:browser -- --webkit
npm run test:layout
npm run test:layout -- --webkit --short
```

- `npm test` 运行类型检查、样本校验和出装回归。`test:stress` 还会遍历全部符文与英雄，验证两组分段的规则约束。`verify:data` 对照本地聚合源文件核对生成数据，只适用于完整版。
- 预览时可在 `npm run test:browser --` 之后加终端显示的局域网首页完整地址，核对二维码、下载内容和访问边界。桌面和手机尺寸都会在页面加载后禁用网络并验证交互。
- 布局截图、测试脚本的临时构建、完整数据、照片、二维码和成品均在 Git 忽略范围内。`npm run format` 只格式化源码。

## 结构

| 文件 | 职责 |
| --- | --- |
| `scripts/data.py`、`scripts/snapshot.py` | 清洗目录和静态统计，检查版本与交叉引用 |
| `src/evidence.ts` | 分段、样本来源、匹配和格式 |
| `src/rules.ts`、`src/signals.ts` | 互斥、任务、符文联动、敌方应对 |
| `src/engine.ts` | 筛选参考顺序，保留已购，安排后续装备，生成理由 |
| `src/state.ts`、`src/*.vue` | 内存状态、模拟器、对照、排行和图鉴 |
| `scripts/serve.mjs` | 提供单页、二维码和下载，不接受任何选项上报 |
