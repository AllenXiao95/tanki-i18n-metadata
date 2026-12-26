// The resource feed is independent of installer releases and the download buttons.
(() => {
  const box = document.querySelector('[data-versions]');
  if (!box) return;
  const refresh = box.querySelector('.refresh');
  const rows = [...box.querySelectorAll('[data-channel]')];
  const key = 'tanki.resources.v1';

  function parse(tag) {
    const parts = /^(ru|pt)-v(\d+(?:\.\d+){1,5})$/i.exec(tag);
    if (parts) return { env: parts[1].toLowerCase(), numbers: parts[2].split('.').map(Number) };
  }
  function newer(a, b) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const delta = (a[i] || 0) - (b[i] || 0);
      if (delta) return delta > 0;
    }
    return false;
  }
  function versions(list) {
    const latest = {};
    if (!Array.isArray(list)) return latest;
    for (const item of list) {
      const ver = parse(item?.tag_name);
      if (!ver || item.draft) continue;
      const old = latest[ver.env];
      if (old && !newer(ver.numbers, old.numbers)) continue;
      latest[ver.env] = {
        ...ver, tag: item.tag_name,
        date: /^\d{4}-\d{2}-\d{2}$/.test(item.updateDate) ? item.updateDate : ''
      };
    }
    return latest;
  }
  function readCache() {
    try { return versions(JSON.parse(localStorage.getItem(key))); }
    catch { return {}; }
  }
  function render(data, state) {
    for (const el of rows) {
      const item = data[el.dataset.channel];
      const time = el.querySelector('time');
      const isCached = state === 'cached';
      const label = item ? 'v' + item.numbers.join('.') : state === 'loading' ? '获取中…' : '暂未获取';
      el.dataset.state = item ? state : 'empty';
      el.querySelector('strong').textContent = label;
      time.textContent = item ? (isCached ? '缓存' : item.date.replace(/-/g, '.')) : '';
      if (item?.date) time.dateTime = item.date;
      else time.removeAttribute('datetime');
      time.title = item?.date ? '资源更新于 ' + item.date : '';
    }
  }
  async function update(manual = false) {
    if (refresh.getAttribute('aria-busy') === 'true') return;
    refresh.setAttribute('aria-busy', 'true');
    const signal = new AbortController();
    const timeout = setTimeout(() => signal.abort(), 6500);
    try {
      const response = await fetch('https://get-release.onlyax.com/', { signal: signal.signal, cache: 'no-store', credentials: 'omit' });
      if (!response.ok) throw Error('Unavailable');
      const latest = versions(await response.json());
      if (!Object.keys(latest).length) throw Error('No versions');
      render(latest, 'online');
      try {
        localStorage.setItem(key, JSON.stringify(Object.values(latest).map(x => ({ tag_name: x.tag, updateDate: x.date }))));
      } catch { /* The live version remains readable without storage. */ }
      if (manual) window.tankiNotice?.('已刷新汉化资源版本');
    } catch {
      render(readCache(), 'cached');
      if (manual) window.tankiNotice?.('暂时无法获取版本，请稍后重试。仍可下载安装器。');
    } finally {
      clearTimeout(timeout);
      refresh.removeAttribute('aria-busy');
    }
  }
  if (!window.fetch || !window.AbortController) {
    render(readCache(), 'cached');
    return;
  }
  refresh.hidden = false;
  refresh.addEventListener('click', () => update(true));
  const saved = readCache();
  if (Object.keys(saved).length) render(saved, 'cached');
  update();
})();
