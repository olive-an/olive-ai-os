/* 見やすさメニュー（文字サイズ・白黒反転・読み上げ・一覧に戻る） 全ページ共通 */
(function () {
  if (window.top !== window.self || window.__a11y) return;
  window.__a11y = true;
  var KEY = 'aiosA11y', root = document.documentElement;
  var SIZE = { s: 0.9, m: 1, l: 1.25 };
  var st = { size: 'm', invert: false };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  var home = new URL('ai-os.html', document.currentScript.src).href;

  var css = document.createElement('style');
  css.textContent =
    'html.a11y-inv{filter:invert(1) hue-rotate(180deg);background:#fff}' +
    'html.a11y-inv img,html.a11y-inv video{filter:invert(1) hue-rotate(180deg)}' +
    '#a11yBox{position:relative;display:inline-block;z-index:2147483000;font:16px/1.4 sans-serif;text-align:right;white-space:nowrap}' +
    '#a11yBox.a11y-float{position:absolute;top:4px;right:8px}' +
    '#a11yBox.a11y-inhead #a11yHome{display:none}' +
    '@media (max-width:480px){#a11yBox.a11y-inhead #a11yOpen{font-size:0;min-width:44px;padding:4px 6px;margin:0}#a11yBox.a11y-inhead #a11yOpen::after{content:"Aあ";font-size:17px}#a11yBox button{padding:6px 10px}}' +
    '#a11yBox button{font:700 16px sans-serif;min-height:48px;min-width:48px;padding:8px 14px;margin:3px;border:2px solid #05595e;border-radius:10px;background:#fff;color:#05595e;cursor:pointer}' +
    '#a11yBox button[aria-pressed="true"]{background:#05595e;color:#fff}' +
    '#a11yMenu{background:#fff;border:2px solid #05595e;border-radius:12px;padding:8px;position:absolute;top:100%;right:0;width:max-content;max-width:min(330px,92vw);white-space:normal;box-shadow:0 4px 16px rgba(0,0,0,.25);color:#111;text-align:left}' +
    '#a11yMenu[hidden]{display:none}' +
    '@media print{#a11yBox{display:none}}';
  document.head.appendChild(css);

  var box = document.createElement('div');
  box.id = 'a11yBox';
  box.innerHTML =
    '<div id="a11yMenu" hidden><div>文字の大きさ</div>' +
    '<button type="button" data-size="s">小</button><button type="button" data-size="m">中</button><button type="button" data-size="l">大</button><br>' +
    '<button type="button" id="a11yInv">白黒反転</button><button type="button" id="a11yRead">🔊 読み上げ</button></div>' +
    '<button type="button" id="a11yHome">🏠 一覧に戻る</button>' +
    '<button type="button" id="a11yOpen" aria-expanded="false">見やすさ</button>';
  document.body.appendChild(box);
  var $ = function (id) { return box.querySelector('#' + id); };

  function apply() {
    document.body.style.zoom = SIZE[st.size] || 1;
    box.style.zoom = 1 / (SIZE[st.size] || 1);
    root.classList.toggle('a11y-inv', !!st.invert);
    box.querySelectorAll('[data-size]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.size === st.size); });
    $('a11yInv').setAttribute('aria-pressed', !!st.invert);
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  }

  var reading = false;
  function stop() { reading = false; if (window.speechSynthesis) speechSynthesis.cancel(); $('a11yRead').textContent = '🔊 読み上げ'; }
  function read() {
    if (reading) return stop();
    if (!window.speechSynthesis) return alert('この端末は読み上げに対応していません。');
    /* 個人情報を外に送らないよう、端末内の音声だけを使う */
    var voice = speechSynthesis.getVoices().filter(function (v) { return v.localService && /^ja/i.test(v.lang); })[0];
    if (!voice) return alert('この端末に日本語の読み上げ音声がまだありません。もう一度押すか、端末の音声設定をご確認ください。');
    var open = Array.prototype.filter.call(document.querySelectorAll('.modal'), function (m) { return !m.hidden && m.getClientRects().length; }).pop();
    var text = String(window.getSelection()) || (open || document.body).innerText.replace(box.innerText, '');
    var lines = text.slice(0, 3000).split(/\n+/).filter(function (t) { return t.trim(); });
    if (!lines.length) return;
    reading = true; $('a11yRead').textContent = '■ 止める';
    lines.forEach(function (t, i) {
      var u = new SpeechSynthesisUtterance(t); u.voice = voice; u.lang = 'ja-JP';
      if (i === lines.length - 1) u.onend = stop;
      speechSynthesis.speak(u);
    });
  }

  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    e.stopPropagation();
    if (b.dataset.size) { st.size = b.dataset.size; apply(); }
    else if (b.id === 'a11yInv') { st.invert = !st.invert; apply(); }
    else if (b.id === 'a11yRead') read();
    else if (b.id === 'a11yOpen') { var m = $('a11yMenu'); m.hidden = !m.hidden; b.setAttribute('aria-expanded', !m.hidden); }
    else if (b.id === 'a11yHome') {
      stop();
      /* AI-OSの中では画面を閉じるだけ（入力は消えない）。ほかのアプリでは一覧へ移動 */
      if (location.href.split(/[?#]/)[0] === home) document.querySelectorAll('.modal').forEach(function (m) { m.hidden = true; });
      else location.href = home;
    }
  });
  apply();

  /* ボタンは右上に置く。AI-OSでは見出し（画面を開いている時はその題の行）に入れ、ほかのアプリではページのいちばん上に置く */
  var basePad = null, timer = 0;
  function shown(m) { return !m.hidden && m.getClientRects().length; }
  function setClass(inhead) {
    if (box.classList.contains('a11y-inhead') !== inhead) box.classList.toggle('a11y-inhead', inhead);
    if (box.classList.contains('a11y-float') === inhead) box.classList.toggle('a11y-float', !inhead);
  }
  function place() {
    var open = Array.prototype.filter.call(document.querySelectorAll('.modal'), shown).pop();
    var head = open ? open.querySelector('.sheetHead') : document.querySelector('header .tiles');
    if (head) {
      if (box.parentNode !== head) head.insertBefore(box, open ? head.lastElementChild : head.firstElementChild);
      setClass(true);
      if (basePad !== null) { document.body.style.paddingTop = ''; basePad = null; }
      return;
    }
    if (box.parentNode !== document.body) document.body.appendChild(box);
    setClass(false);
    if (open) return;
    if (basePad === null) basePad = parseFloat(getComputedStyle(document.body).paddingTop) || 0;
    var pad = Math.round(basePad + 62 / (SIZE[st.size] || 1)) + 'px';
    if (document.body.style.paddingTop !== pad) document.body.style.paddingTop = pad;
  }
  /* せまい画面でメニューが左にはみ出すときは、右へずらします */
  box.querySelector('#a11yOpen').setAttribute('aria-label', '見やすさ');
  box.querySelector('#a11yOpen').addEventListener('click', function () {
    setTimeout(function () {
      var m = box.querySelector('#a11yMenu'); if (m.hidden) return;
      m.style.right = '0px';
      var left = m.getBoundingClientRect().left;
      if (left < 6) m.style.right = (left - 6) + 'px';
    }, 0);
  });
  function later() { clearTimeout(timer); timer = setTimeout(place, 60); }
  box.addEventListener('click', later);
  window.addEventListener('resize', later);
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
  place();
})();
