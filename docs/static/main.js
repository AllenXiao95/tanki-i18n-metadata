// Both Windows packages are direct links even without JavaScript.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const nav = $('#nav');
  const toggle = $('.nav-toggle');
  const tools = $('.tools');
  const notice = $('#toast');
  const banner = $('#cookie-banner');
  let noticeTimer;
  function notify(text) {
    const current = document.querySelector('dialog[open] .feedback') || notice;
    clearTimeout(noticeTimer);
    notice.textContent = '';
    if (current) {
      current.textContent = text;
      noticeTimer = setTimeout(() => { current.textContent = ''; }, 3200);
    }
  }
  window.tankiNotice = notify;

  function expanded() { return toggle.getAttribute('aria-expanded') === 'true'; }
  function collapse() {
    toggle.setAttribute('aria-expanded', 'false');
    tools.open = false;
  }
  toggle.addEventListener('click', () => {
    if (expanded()) collapse();
    else toggle.setAttribute('aria-expanded', 'true');
  });
  document.addEventListener('click', event => {
    if (toggle.contains(event.target)) return;
    if (!tools.contains(event.target)) tools.open = false;
    if (!nav.contains(event.target) || event.target.closest('a')) collapse();
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) collapse();
    if (!tools.contains(event.target)) tools.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (tools.open) {
      tools.open = false;
      tools.querySelector('summary').focus();
    } else if (expanded()) {
      collapse();
      toggle.focus();
    }
  });
  window.matchMedia('(max-width:900px)').addEventListener?.('change', collapse);
  function markSection() {
    if (!document.body.classList.contains('index')) return;
    for (const link of nav.querySelectorAll('.tools-list a[href^="/#"]')) {
      if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('hashchange', markSection);
  markSection();

  // Keep the existing consent choice and track only accepted visits.
  function choice() {
    try { return localStorage.getItem('cookieAccepted'); } catch { return null; }
  }
  function track(name, props) {
    if (choice() !== 'true' || ['localhost','127.0.0.1'].includes(location.hostname)) return;
    const body = JSON.stringify({name, props, ts: Date.now(), path: location.pathname});
    try {
      if (navigator.sendBeacon?.('/track', new Blob([body], {type:'application/json'}))) return;
      fetch('/track', {method:'POST', headers:{'Content-Type':'application/json'}, body, keepalive:true}).catch(() => {});
    } catch { /* Metrics never interrupt navigation. */ }
  }
  if (banner) {
    banner.hidden = ['true','essential'].includes(choice());
    banner.addEventListener('click', event => {
      const opt = event.target.closest('[data-consent]');
      if (!opt) return;
      const accept = opt.dataset.consent === 'accept';
      try { localStorage.setItem('cookieAccepted', accept ? 'true' : 'essential'); } catch { /* per page */ }
      banner.hidden = true;
      if (accept) track('cookieAccepted', {action:'accept'});
    });
  }
  $('[data-settings]')?.addEventListener('click', () => {
    if (!banner) { location.href = '/#settings'; return; }
    banner.hidden = false;
    banner.scrollIntoView({block:'center'});
    banner.querySelector('button').focus({preventScroll:true});
  });
  if (location.hash === '#settings') $('[data-settings]')?.click();
  $('#ad-banner')?.addEventListener('click', () => track('adClick',{source:'ad_banner'}));

  const downloads = [...document.querySelectorAll('.downloads a')];
  async function viaMirror(link) {
    const target = 'https://cos.goover.cn/tankBox_ru/plugin/hanhuaClient/' + new URL(link.href).pathname.split('/').pop();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(target, {method:'HEAD', credentials:'omit', cache:'no-store', signal:controller.signal, redirect:'error'});
      if (response.status === 200 && response.headers.get('Content-Length') === link.dataset.bytes) {
        link.href = target;
      }
    } catch { /* The default R2 URL remains usable. */ }
    finally { clearTimeout(timer); }
  }
  async function matchRegion() {
    if (!downloads.length || !window.AbortController) return;
    try {
      const response = await fetch('/cdn-cgi/trace', {cache:'no-store'});
      if (response.ok && /^loc=CN\s*$/m.test(await response.text())) downloads.forEach(viaMirror);
    } catch { /* No region response is required to download. */ }
  }
  matchRegion();
  for (const link of downloads) {
    link.addEventListener('click', () => notify('已请求下载，请在浏览器的下载列表中查看进度。'));
  }
  // Shared panels are created on first use. The calculator and QR images load on demand.
  function initializePanels() {
    if ($('#community')) return;
    document.body.insertAdjacentHTML('beforeend', `
<dialog id="community" aria-labelledby="community-title">
      <div class="modal-head"><h2 id="community-title">玩家交流群</h2><button class="icon-btn" type="button" data-close aria-label="关闭"><svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#close"></use></svg></button></div>
      <p class="info">复制 QQ 群号搜索加入，或点击二维码放大查看。</p>
      <ul class="groups">
        <li><div><h3>主群 · 交流讨论</h3>
          <button type="button" data-copy="879991141" aria-label="复制群号 879991141">879991141<svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#copy"></use></svg></button></div>
          <button type="button" data-image="/static/qrcode_1.webp" aria-label="查看主群 · 交流讨论二维码"><img loading="lazy" width="62" height="62" src="/static/qrcode_1.webp" alt="主群 · 交流讨论"></button>
        </li>
        <li><div><h3>二群 · 资源分发（已满）</h3>
          <button type="button" data-copy="868321488" aria-label="复制群号 868321488">868321488<svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#copy"></use></svg></button></div>
          <button type="button" data-image="/static/qrcode_2.webp" aria-label="查看二群 · 资源分发（已满）二维码"><img loading="lazy" width="62" height="62" src="/static/qrcode_2.webp" alt="二群 · 资源分发（已满）"></button>
        </li>
        <li><div><h3>三群 · 资源分发</h3>
          <button type="button" data-copy="1030926260" aria-label="复制群号 1030926260">1030926260<svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#copy"></use></svg></button></div>
          <button type="button" data-image="/static/qrcode_3.webp" aria-label="查看三群 · 资源分发二维码"><img loading="lazy" width="62" height="62" src="/static/qrcode_3.webp" alt="三群 · 资源分发"></button>
        </li>
      </ul>
    </dialog>
    <dialog id="calculator" aria-labelledby="calculator-title">
      <div class="modal-head"><h2 id="calculator-title">重置经验计算器</h2><button class="icon-btn" type="button" data-close aria-label="关闭"><svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#close"></use></svg></button></div>
      <reset-calc data-url="/static/components/resetexp.json" no-toggle auto-filter panel-height="54vh"></reset-calc>
    </dialog>
    <dialog id="support" aria-labelledby="support-title-dialog">
      <div class="modal-head"><h2 id="support-title-dialog">支持作者</h2><button class="icon-btn" type="button" data-close aria-label="关闭"><svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#close"></use></svg></button></div>
      <p class="info">感谢你的支持。点击二维码可放大查看。</p>
      <div class="pay">
        <button type="button" data-image="/static/wechat_qr.webp"><img loading="lazy" width="170" height="170" src="/static/wechat_qr.webp" alt="微信支付二维码">微信</button>
        <button type="button" data-image="/static/alipay_qr.webp"><img loading="lazy" width="170" height="170" src="/static/alipay_qr.webp" alt="支付宝二维码">支付宝</button>
      </div>
      <a class="text-action" href="https://tanki.su/referral/e4b86462996c4a1d9ba9c8dfd02bfe79" target="_blank" rel="noopener">加入游戏招募 <svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#external"></use></svg></a>
      <p class="info">通过此链接注册后，你的游戏内消费会给作者带来游戏内返金。</p>
    </dialog>
    <dialog id="share" aria-labelledby="share-title">
      <div class="modal-head"><h2 id="share-title">复制下载链接</h2><button class="icon-btn" type="button" data-close aria-label="关闭"><svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#close"></use></svg></button></div>
      <p class="info">将链接发送到 Windows 电脑，在浏览器中打开即可下载。</p>
      <div class="share-links">
        <button data-link="btn-win10" type="button"><span>常规版<small>Windows 8 / 10 / 11</small></span><span><svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#copy"></use></svg>复制</span></button>
        <button data-link="btn-win7" type="button"><span>Win7 版<small>Windows 7</small></span><span><svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#copy"></use></svg>复制</span></button>
      </div>
    </dialog>
    <dialog id="signature" aria-labelledby="signature-title">
      <div class="modal-head"><h2 id="signature-title">核对数字签名</h2><button class="icon-btn" type="button" data-close aria-label="关闭"><svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#close"></use></svg></button></div>
      <p class="info">在 Windows 中右键点击下载的文件，选择「属性」→「数字签名」，核对签名者名称为 <strong>ACINC</strong>。若签名异常，请先暂停运行并联系玩家交流群。</p>
      <h3>v2.7 安装包 SHA-256</h3>
      <dl>
        <dt>常规版</dt><dd><code>D8AF626A5E864C512B41FEE113F2E9DDE56B8ECA40CD69A6F07D31F32FA2C047</code></dd>
        <dt>Win7 版</dt><dd><code>B095DFE2BE9FAC7D5C342362AC8791E6EBC1CACD770A70C71B6D133F75618BF5</code></dd>
      </dl>
    </dialog>
    <dialog id="viewer" aria-label="查看大图">
      <div class="image-bar">
        <span class="image-label">安装选项</span>
        <button type="button" class="image-scale" aria-controls="image-scroll">查看原图</button>
        <button class="icon-btn" type="button" data-close aria-label="关闭大图"><svg class="icon" aria-hidden="true" focusable="false"><use href="/static/tanki-icons.svg#close"></use></svg></button>
      </div>
      <div id="image-scroll"><img alt="预览"></div>
    </dialog>
    `);
    const viewer = $('#viewer');
    const scroll = $('#image-scroll');
    const photo = scroll.querySelector('img');
    const zoom = viewer.querySelector('.image-scale');
    const setZoom = (full, x=0, y=0) => {
      viewer.classList.toggle('full-size', full);
      zoom.textContent = full ? '适应窗口' : '查看原图';
      if (full) scroll.tabIndex = 0;
      else scroll.removeAttribute('tabindex');
      if (full) {
        scroll.setAttribute('role', 'region');
        scroll.setAttribute('aria-label', '安装选项原图，可滑动查看');
      } else {
        scroll.removeAttribute('role');
        scroll.removeAttribute('aria-label');
      }
      scroll.scrollLeft = full ? x * photo.clientWidth - scroll.clientWidth / 2 : 0;
      scroll.scrollTop = full ? y * photo.clientHeight - scroll.clientHeight / 2 : 0;
    };
    viewer.querySelector('[data-close]').autofocus = true;
    zoom.addEventListener('click', () => setZoom(!viewer.classList.contains('full-size')));
    photo.addEventListener('click', event => {
      if (!viewer.classList.contains('software')) return;
      setZoom(!viewer.classList.contains('full-size'), event.offsetX / photo.clientWidth, event.offsetY / photo.clientHeight);
    });
    viewer.addEventListener('close', () => setZoom(false));
    for (const panel of document.querySelectorAll('dialog')) {
      if (['share','community'].includes(panel.id)) {
        panel.insertAdjacentHTML('beforeend', '<p class="feedback" role="status"></p>');
      }
      panel.addEventListener('click', event => {
        if (event.target !== panel) return;
        const r = panel.getBoundingClientRect();
        if (event.clientX < r.left || event.clientY < r.top || event.clientX > r.right || event.clientY > r.bottom) panel.close();
      });
      panel.addEventListener('close', () => {
        if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('locked');
        const feedback = panel.querySelector('.feedback');
        if (feedback) feedback.textContent = '';
        if (panel.id === 'viewer') panel.querySelector('img').removeAttribute('src');
      });
    }
  }
  function showPanel(id, trigger) {
    initializePanels();
    const panel = document.getElementById(id);
    if (!panel || panel.open) return;
    if (id === 'viewer') {
      const image = panel.querySelector('img');
      panel.classList.toggle('software', trigger.matches('.app-preview,.screen'));
      image.src = trigger.dataset.image;
      image.alt = trigger.querySelector('img')?.alt || '图片预览';
    }
    if (id === 'calculator' && !customElements.get('reset-calc') && !$('#reset-loader')) {
      const script = document.createElement('script');
      script.id = 'reset-loader';
      script.src = '/static/components/reset-calc.js?v=2.7-light';
      script.onerror = () => {
        notify('计算器加载失败，请稍后再试。');
        panel.close();
        script.remove();
      };
      document.head.append(script);
    }
    if (nav.contains(trigger) && (expanded() || tools.contains(trigger))) {
      const dest = expanded() ? toggle : tools.querySelector('summary');
      collapse();
      dest.focus();
    }
    document.documentElement.classList.add('locked');
    panel.showModal();
  }
  async function copy(text, btn) {
    const panel = btn.closest('dialog');
    const prev = panel.querySelector('.manual');
    if (prev) prev.remove();
    let done = false;
    try {
      await navigator.clipboard.writeText(text);
      done = true;
    } catch {
      const input = document.createElement('input');
      input.className = 'manual';
      input.readOnly = true;
      input.setAttribute('aria-label','手动复制');
      input.value = text;
      panel.append(input);
      input.select();
      try { done = document.execCommand('copy'); } catch { /* keep selectable */ }
      if (done) { input.remove(); btn.focus(); }
    }
    notify(done ? (btn.dataset.link ? '已复制下载链接' : '已复制 QQ 群号') : '请手动复制下方选中的内容。');
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-close')) button.closest('dialog')?.close();
    else if (button.dataset.open) showPanel(button.dataset.open, button);
    else if (button.dataset.image) showPanel('viewer', button);
    else if (button.dataset.copy) copy(button.dataset.copy, button);
    else if (button.dataset.link) copy(document.getElementById(button.dataset.link).href, button);
  });
})();
