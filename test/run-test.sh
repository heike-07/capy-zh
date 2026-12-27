#!/usr/bin/env bash
# 用无头 Chrome 跑一遍测试页，检查静态文本、属性（placeholder/title/aria-label）、
# 动态插入的文本有没有被翻译，以及代码块 / Markdown 正文有没有被误翻。
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"

if [ ! -x "$CHROME" ]; then
  echo "✗ 没有找到 Chrome：$CHROME（可用 CHROME=/path/to/chrome 指定）"
  exit 1
fi

DOM="$("$CHROME" --headless=new --disable-gpu --no-first-run \
  --user-data-dir=/tmp/capy-zh-test-profile --virtual-time-budget=3000 \
  --dump-dom "file://$HERE/demo.html" 2>/dev/null)"

fail=0
expect() {
  if printf '%s' "$DOM" | grep -q -- "$2"; then
    echo "✓ $1"
  else
    echo "✗ $1（没找到：$2）"
    fail=1
  fi
}

expect "静态文本：新建线程" '>新建线程<'
expect "静态文本：设置" '>设置<'
expect "title 属性：复制链接" 'title="复制链接"'
expect "placeholder：搜索项目" 'placeholder="搜索项目"'
expect "placeholder：发表评论" 'placeholder="发表评论"'
expect "动态插入的文本：已合并" '>已合并<'
expect "代码块保持英文" '<code>Save Cancel Retry New thread</code>'
expect "Markdown 正文保持英文" 'Yes, I saved the file and retried the task.'

if [ "$fail" -eq 0 ]; then
  echo "全部通过"
else
  echo "有失败项"
  exit 1
fi
