/*
 * Capy 中文语言包 —— 翻译引擎
 *
 * 做法：不修改 Capy 的任何代码，只在页面上监听界面文本，把英文整句替换成
 * dictionary.js 里对应的中文。React 重新渲染后会被再次翻译回来。
 * 代码块、输入框、富文本编辑器、Markdown 正文（聊天气泡内容）会被跳过。
 */
(function () {
  'use strict';

  var NS = (globalThis.CapyZh = globalThis.CapyZh || {});
  if (NS.__installed) return;
  NS.__installed = true;

  var DICT = globalThis.CapyZhDictionary || {};

  var SKIP_SELECTOR = [
    'script', 'style', 'noscript', 'template', 'code', 'pre', 'kbd', 'samp', 'var', 'textarea',
    'svg', 'math', '[contenteditable="true"]', '[contenteditable=""]', '[translate="no"]',
    '.capy-zh-skip', '.prose', '.markdown-body', '[data-capy-zh-skip]'
  ].join(',');

  var SKIP_ATTR_SELECTOR = SKIP_SELECTOR.split(',').filter(function (s) {
    return s !== 'textarea' && s !== 'code' && s !== 'pre';
  }).join(',');

  var TEXT_ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var UNIT = { second: '秒', minute: '分钟', hour: '小时', day: '天', week: '周', month: '个月', year: '年' };
  var RE_DURATION = /^(\d+)\s+(second|minute|hour|day|week|month|year)s?$/i;
  var RE_AGO = /^(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/i;
  var RE_IN = /^in\s+(\d+)\s+(second|minute|hour|day|week|month|year)s?$/i;

  var RE_RULES = [
    [/^Model: (.+)$/, '模型：$1'],
    [/^Jump to message: (.+)$/, '跳转到消息：$1'],
    [/^(.+?) of (.+?) token budget used, (.+)$/, '$1 / $2 词元预算已用，$3'],
    [/^Thread usage, (.+) tokens$/, '线程用量，$1 词元'],
    [/^([\d.,]+[KMB]?) tokens$/, '$1 词元'],
    [/^Download (.+)$/, '下载 $1'],
    [/^(\d+) files$/, '$1 个文件'],
    [/^Filter to (.+)$/, '筛选为 $1'],
    [/^(\d+) of (\d+) GB$/, '$1 / $2 GB']
  ];

  function pattern(s) {
    var m = RE_DURATION.exec(s);
    if (m) return m[1] + ' ' + UNIT[m[2].toLowerCase()];
    m = RE_AGO.exec(s);
    if (m) return m[1] + ' ' + UNIT[m[2].toLowerCase()] + '前';
    m = RE_IN.exec(s);
    if (m) return m[1] + ' ' + UNIT[m[2].toLowerCase()] + '后';
    m = /^(\d+)([smhd]) ago$/.exec(s);
    if (m) return m[1] + ({ s: '秒', m: '分钟', h: '小时', d: '天' }[m[2]]) + '前';
    for (var i = 0; i < RE_RULES.length; i++) {
      if (RE_RULES[i][0].test(s)) return s.replace(RE_RULES[i][0], RE_RULES[i][1]);
    }
    return null;
  }

  function translateText(raw) {
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw);
    if (!m || !m[2]) return null;
    var core = m[2];
    var out = Object.prototype.hasOwnProperty.call(DICT, core) ? DICT[core] : pattern(core);
    if (out == null || out === core) return null;
    return m[1] + out + m[3];
  }

  var originals = new WeakMap();
  var touched = new Set();
  var enabled = true;
  var observer = null;
  var scheduled = false;

  function skipped(node) {
    var el = node.nodeType === 1 ? node : node.parentElement;
    if (!el) return true;
    return !!el.closest(SKIP_SELECTOR);
  }

  function translateTextNode(node) {
    if (!node.nodeValue || !/[A-Za-z]/.test(node.nodeValue)) return;
    if (skipped(node)) return;
    var next = translateText(node.nodeValue);
    if (next === null || next === node.nodeValue) return;
    if (!originals.has(node)) originals.set(node, node.nodeValue);
    node.nodeValue = next;
    touched.add(node);
  }

  function translateAttributes(el) {
    var parent = el.parentElement || el;
    if (parent.closest(SKIP_ATTR_SELECTOR)) return;
    for (var i = 0; i < TEXT_ATTRS.length; i++) {
      var attr = TEXT_ATTRS[i];
      var value = el.getAttribute && el.getAttribute(attr);
      if (!value || !/[A-Za-z]/.test(value)) continue;
      var next = translateText(value);
      if (next === null || next === value) continue;
      var key = 'attr:' + attr;
      if (!originals.has(el)) originals.set(el, {});
      var saved = originals.get(el);
      if (saved && typeof saved === 'object' && !(key in saved)) saved[key] = value;
      el.setAttribute(attr, next);
      touched.add(el);
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      translateTextNode(root);
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && skipped(root)) return;

    if (root.nodeType === 1) translateAttributes(root);

    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) {
        if (n.nodeType === 1) return skipped(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === 3) translateTextNode(n);
    }
    if (root.querySelectorAll) {
      var els = root.querySelectorAll('*');
      for (var i = 0; i < els.length; i++) translateAttributes(els[i]);
    }
  }

  var pending = [];

  function flush() {
    scheduled = false;
    if (!enabled) {
      pending = [];
      return;
    }
    var mutations = pending;
    pending = [];
    for (var i = 0; i < mutations.length; i++) {
      var m = mutations[i];
      if (m.type === 'childList') {
        for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      } else if (m.type === 'characterData') {
        translateTextNode(m.target);
      } else if (m.type === 'attributes') {
        translateAttributes(m.target);
      }
    }
  }

  function observe() {
    if (observer || !document.documentElement) return;
    observer = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) pending.push(mutations[i]);
      if (scheduled) return;
      scheduled = true;
      globalThis.setTimeout(flush, 0);
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: TEXT_ATTRS
    });
  }

  function start() {
    if (!enabled) return;
    if (document.body) walk(document.body);
    observe();
  }

  function restore() {
    touched.forEach(function (node) {
      var saved = originals.get(node);
      if (!saved) return;
      if (node.nodeType === 3) {
        node.nodeValue = saved;
      } else {
        for (var attr in saved) {
          if (Object.prototype.hasOwnProperty.call(saved, attr)) node.setAttribute(attr, saved[attr]);
        }
      }
      originals.delete(node);
    });
    touched.clear();
  }

  function stop() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    restore();
  }

  function setEnabled(next) {
    enabled = !!next;
    if (enabled) {
      pending = [];
      scheduled = false;
      start();
    } else {
      stop();
    }
  }

  NS.start = start;
  NS.stop = stop;
  NS.setEnabled = setEnabled;
  NS.isEnabled = function () { return enabled; };
  NS.translateText = translateText;
  NS.dictionarySize = Object.keys(DICT).length;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
