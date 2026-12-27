# Capy 中文语言包

把 Capy 的英文界面翻成中文。纯本地运行，不联网、不上传数据、不改 Capy 的源码逻辑，只在界面上把英文文本换成中文。

## 里面有什么

| 文件 | 作用 |
| --- | --- |
| `dictionary.js` | 词条表：英文原文 → 中文。想加词条就改这里 |
| `translator.js` | 翻译引擎：监听界面变化，把英文整句替换成中文 |
| `extension/` | Chrome / Edge 浏览器扩展，管 `https://capy.ai` 网页版 |
| `desktop/` | 桌面版 Capy.app 的安装 / 还原脚本 |
| `test/demo.html` | 不联网也能看的测试页 |

## 方式一：浏览器扩展（推荐，安全、随时可关）

适用于在 Chrome / Edge 里用 `https://capy.ai` 的情况。

1. 打开 Chrome，地址栏输入 `chrome://extensions`。
2. 打开右上角的「开发者模式」。
3. 点「加载已解压的扩展程序」，选中本项目里的 `extension` 文件夹。
4. 回到 Capy 网页刷新一下，界面就是中文了。右下角出现一个小圆角按钮：点一下切回英文，再点一下切回中文。

卸载：在 `chrome://extensions` 里把它删掉，再刷新 Capy 即可，不留痕迹。

## 方式二：桌面版 Capy.app 补丁

适用于你现在正在用的桌面版（安装位置 `/Applications/Capy.app`）。

```bash
# 1. 先按 ⌘Q 完全退出 Capy
# 2. 在终端里运行：
bash capy-zh/desktop/install-desktop-zh.sh
# 3. 重新打开 Capy
```

脚本做的事只有三件：

- 把 `dictionary.js` / `translator.js` / `toggle.js` 复制到 `Capy.app/Contents/Resources/renderer/capy-zh/`；
- 在界面入口 `_shell.html` 末尾挂上这三条脚本（原始文件备份为 `_shell.html.capy-zh-original`）；
- 因为改了签名过的 App，会做一次本机重签名（ad-hoc，不沿用原来的 entitlements，否则 macOS 会判定应用不可用）。

需要知道的几点：

- **Capy 自动更新后补丁会被覆盖**，重新运行一次安装脚本即可。
- 第一次打开重签名后的 Capy，macOS 可能会重新询问通知、录屏等权限；重新允许一次即可。
- 改词条：编辑 `Capy.app/Contents/Resources/renderer/capy-zh/dictionary.js`，重启 Capy。
- 如果 macOS 提示「应用不可用 / 已损坏」：这是因为 App 的官方签名被改写了。用最初的安装包（`~/Downloads/Capy-0.14.0-arm64.dmg`）把 Capy 重新拖进「应用程序」，再运行一次安装脚本即可（脚本已修正重签名方式，不会再触发这个问题）。

还原（回到英文、删掉注入的脚本）：

```bash
bash capy-zh/desktop/restore-desktop-zh.sh
```

## 翻译范围

- 会翻译：导航、按钮、菜单、标签、状态、占位提示、提示/报错、时间（如 `5 minutes` → `5 分钟`、`3 minutes ago` → `3 分钟前`）等界面文本。
- 不会翻译：聊天气泡里的正文和代码块（那是内容，不是界面）、编辑器与输入框里的内容、图表里的图例。

## 局限

- 词条是按当前版本（Capy 0.14.0 桌面版）的界面文本整理的，常见的界面词汇都覆盖到了；Capy 新版本新增的英文字句会继续显示英文，把原文加到 `dictionary.js` 就能补上（左边英文原文，右边中文，加一行即可）。
- 以整句匹配为主；`Model: …`、`… tokens`、`152.1K of 400K token budget used, 38%` 这类动态句子有专门的规则，其余带变量的句子会保持英文。

## 测试

`test/demo.html` 模拟了一个 Capy 界面，直接双击打开即可看到效果。命令行验证：

```bash
bash test/run-test.sh
```
