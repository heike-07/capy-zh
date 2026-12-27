/*
 * 左下角的小开关：点一下切回英文，再点一下切回中文。
 * 不想要这个按钮，把本文件从 manifest.json 的 js 列表里删掉即可。
 */
(function () {
  'use strict';
  if (globalThis.__capyZhToggle) return;
  globalThis.__capyZhToggle = true;

  var STORAGE_KEY = 'capy-zh-enabled';

  function mount() {
    var ns = globalThis.CapyZh;
    if (!ns || !document.body) return;

    var saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) {}
    if (saved === '0') ns.setEnabled(false);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'capy-zh-skip';
    btn.setAttribute('aria-label', '切换 Capy 中文界面');
    btn.style.cssText = [
      'position:fixed', 'right:12px', 'bottom:12px', 'z-index:2147483647',
      'padding:2px 8px', 'border-radius:999px', 'border:1px solid rgba(127,127,127,.35)',
      'background:rgba(127,127,127,.16)', 'color:inherit', 'font:600 11px/1.6 ui-sans-serif,system-ui,sans-serif',
      'cursor:pointer', 'opacity:.45', 'transition:opacity .15s', 'user-select:none'
    ].join(';');
    btn.addEventListener('mouseenter', function () { btn.style.opacity = '1'; });
    btn.addEventListener('mouseleave', function () { btn.style.opacity = '.45'; });

    function render() {
      btn.textContent = (ns.isEnabled() ? '中文' : 'EN') + ' · heike07';
      btn.title = ns.isEnabled() ? '点击切回英文界面' : '点击切换为中文界面';
    }

    btn.addEventListener('click', function () {
      var next = !ns.isEnabled();
      ns.setEnabled(next);
      try {
        localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch (e) {}
      render();
    });

    render();
    document.body.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();
