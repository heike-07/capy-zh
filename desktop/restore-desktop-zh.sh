#!/usr/bin/env bash
#
# Capy 桌面版中文语言包 —— 还原脚本
#
# 把 _shell.html 还原成安装前的原始版本，删掉复制进去的翻译脚本，并重新做本机签名。

set -euo pipefail

APP="${CAPY_APP:-/Applications/Capy.app}"
RENDERER="$APP/Contents/Resources/renderer"
SHELL_HTML="$RENDERER/_shell.html"
BACKUP="$RENDERER/_shell.html.capy-zh-original"

if [ ! -d "$APP" ]; then
  echo "✗ 没有找到 $APP"
  exit 1
fi

if pgrep -f "$APP/Contents/MacOS/Capy" >/dev/null 2>&1; then
  echo "✗ Capy 还开着。请先按 ⌘Q 完全退出 Capy，再重新运行本脚本。"
  exit 1
fi

if [ -f "$BACKUP" ]; then
  cp "$BACKUP" "$SHELL_HTML"
  echo "· 已还原原始 _shell.html"
else
  echo "! 没有找到备份 $BACKUP，跳过 _shell.html 还原"
fi

rm -rf "$RENDERER/capy-zh"
echo "· 已删除翻译脚本目录"

codesign --force --deep --sign - "$APP" >/dev/null 2>&1 || echo "! 还原后签名失败，可从官网重新安装 Capy"

echo "✓ 已还原。重新打开 Capy 即回到英文界面。"
