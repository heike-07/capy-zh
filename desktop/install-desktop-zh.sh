#!/usr/bin/env bash
#
# Capy 桌面版中文语言包 —— 安装脚本
#
# 做三件事：
#   1. 把翻译脚本复制到 /Applications/Capy.app 的界面资源目录；
#   2. 在界面入口 _shell.html 里挂上这几条脚本；
#   3. 给改过的 Capy.app 重新做一次本机签名（ad-hoc），让它还能正常打开。
#
# 改动之前会备份原始 _shell.html，想还原请运行 restore-desktop-zh.sh。
# 注意：Capy 自动更新后补丁会被覆盖，届时重新运行本脚本即可。

set -euo pipefail

APP="${CAPY_APP:-/Applications/Capy.app}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$(cd "$HERE/.." && pwd)"
RENDERER="$APP/Contents/Resources/renderer"
SHELL_HTML="$RENDERER/_shell.html"
BACKUP_REL="_shell.html.capy-zh-original"
ASSET_DIR="$RENDERER/capy-zh"
MARK="#capy-zh"
OLD_MARK="#capy-zh-langpack"

if [ ! -d "$APP" ]; then
  echo "✗ 没有找到 $APP。如果 Capy 装在别的位置，请用 CAPY_APP=/路径/Capy.app 指定。"
  exit 1
fi

if pgrep -f "$APP/Contents/MacOS/Capy" >/dev/null 2>&1; then
  echo "✗ Capy 还开着。请先按 ⌘Q 完全退出 Capy，再重新运行本脚本。"
  exit 1
fi

if [ ! -f "$SHELL_HTML" ]; then
  echo "✗ 没有找到 $SHELL_HTML，这个 Capy 版本的目录结构可能不一样，脚本没有改动任何文件。"
  exit 1
fi

# 1. 备份原始界面入口（只备份一次，之后一直保留最初的那份）
if [ ! -f "$RENDERER/$BACKUP_REL" ]; then
  cp "$SHELL_HTML" "$RENDERER/$BACKUP_REL"
  echo "· 已备份原始界面入口 -> $RENDERER/$BACKUP_REL"
fi

# 2. 复制翻译脚本
mkdir -p "$ASSET_DIR"
cp "$SRC/dictionary.js" "$ASSET_DIR/dictionary.js"
cp "$SRC/translator.js" "$ASSET_DIR/translator.js"
cp "$SRC/extension/toggle.js" "$ASSET_DIR/toggle.js"
echo "· 已复制翻译脚本 -> $ASSET_DIR"

# 3. 在 _shell.html 里挂载脚本（重复运行不会重复插入）
if grep -q "$MARK" "$SHELL_HTML" || grep -q "$OLD_MARK" "$SHELL_HTML"; then
  echo "· 界面入口里已经有语言包挂载，跳过插入"
else
  python3 - "$SHELL_HTML" "$MARK" <<'PY'
import sys
path, mark = sys.argv[1], sys.argv[2]
html = open(path, encoding="utf-8").read()
inject = (
    '<script src="/capy-zh/dictionary.js"></script>'
    '<script src="/capy-zh/translator.js"></script>'
    '<script src="/capy-zh/toggle.js"></script>'
    f'<!--{mark}-->'
)
if "</body>" in html:
    html = html.replace("</body>", inject + "</body>", 1)
else:
    html = html + inject
open(path, "w", encoding="utf-8").write(html)
print("· 已把语言包脚本挂到 _shell.html")
PY
fi

# 4. 重新签名（不沿用原 entitlements，否则 ad-hoc 签名会失效），并去掉下载隔离标记
xattr -dr com.apple.quarantine "$APP" >/dev/null 2>&1 || true
if codesign --force --deep --sign - "$APP" >/dev/null 2>&1; then
  echo "· 已重新签名（ad-hoc）"
else
  echo "✗ 签名失败：Capy.app 可能无法打开。请运行 restore-desktop-zh.sh 还原，或从官网重新安装 Capy。"
  exit 1
fi

echo
echo "✓ 完成。现在打开 Capy，界面会被翻译成中文；左下角的小圆角按钮可以在 中文 / EN 之间切换。"
echo "  想补词条：编辑 $ASSET_DIR/dictionary.js，然后重启 Capy。"
