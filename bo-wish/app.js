(() => {
  const CFG = window.BO_CONFIG || {}, $ = id => document.getElementById(id);
  const DEMO = !CFG.GAS_URL;
  const params = new URLSearchParams(location.search);
  const inLine = /\bLine\//i.test(navigator.userAgent);
  const me = { userId: '', displayName: '' };
  let busy = false, result = null, statusTimer = 0;

  $('demoTag').hidden = !DEMO;

  // ---------- LINE (ไม่บังคับ: เพื่อนที่เปิดจากลิงก์แชร์ไม่ต้องล็อกอิน) ----------
  if (CFG.LIFF_ID) {
    const s = document.createElement('script');
    s.src = 'https://static.line-scdn.net/liff/edge/2/sdk.js';
    s.onload = async () => {
      try {
        await liff.init({ liffId: CFG.LIFF_ID });
        if (liff.isLoggedIn()) { const p = await liff.getProfile(); me.userId = p.userId; me.displayName = p.displayName; }
      } catch (e) { console.error('LIFF', e); }
    };
    document.head.append(s);
  }
  const deviceId = (() => {
    try {
      let v = localStorage.getItem('bo_device');
      if (!v) localStorage.setItem('bo_device', v = crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2));
      return v;
    } catch (e) { return ''; }
  })();

  function show(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + name));
    document.body.classList.toggle('night', name === 'magic');
    scrollTo(0, 0);
    const h = document.querySelector('#s-' + name + ' h1, #s-' + name + ' h2'); if (h) h.focus({ preventScroll: true });
  }
  let toastT;
  function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); }

  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = src; });

  // ---------- ส่งพร ----------
  $('wish').oninput = () => { $('cnt').textContent = $('wish').value.length + '/120'; $('err').textContent = ''; };
  $('name').oninput = () => { $('err').textContent = ''; };
  $('form').onsubmit = e => {
    e.preventDefault(); if (busy) return;
    const name = $('name').value.trim(), wish = $('wish').value.trim();
    if (!name) { $('err').textContent = 'บอกชื่อให้โบ้รู้จักก่อนนะ'; $('name').focus(); return; }
    if (!wish) { $('err').textContent = 'พิมพ์พรที่อยากได้ก่อนนะ'; $('wish').focus(); return; }
    cast(name, wish);
  };

  const LINES = ['เทพเจ้าโบ้ได้ยินพรของคุณแล้ว', 'กำลังรวบรวมประกายดาว', 'กำลังวาดวอลเปเปอร์นำโชค', 'กำลังระบายสีเทียนให้ภาพของคุณ', 'อีกนิดเดียว ภาพใกล้เสร็จแล้ว'];
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function cast(name, wish) {
    busy = true; document.activeElement.blur(); show('magic');
    let i = 0; $('status').textContent = LINES[0];
    statusTimer = setInterval(() => { i = Math.min(i + 1, LINES.length - 1); $('status').textContent = LINES[i]; }, 6000);
    flyText(wish); Magic.gather($('magicBo'));
    try {
      const [r] = await Promise.all([request(name, wish), sleep(4500)]);
      if (!r.ok) return fail(r.code);
      const card = await compose(r.image, name, r.blessing);
      result = { id: r.id, blessing: r.blessing, url: card };
      result.file = new File([await (await fetch(card)).blob()], 'bo-lucky-wallpaper-2570.jpg', { type: 'image/jpeg' });
      $('card').src = card; $('card').alt = 'วอลเปเปอร์นำโชคของคุณ คำอวยพร: ' + r.blessing;
      await $('card').decode().catch(() => {});
      Magic.burst(); await sleep(130); show('result');
    } catch (e) { console.error(e); fail(e.name === 'AbortError' ? 'timeout' : 'error'); }
    finally { busy = false; clearInterval(statusTimer); }
  }

  function flyText(wish) {
    const box = $('fly'); box.textContent = '';
    const words = window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('th', { granularity: 'word' }).segment(wish)].map(s => s.segment) : wish.split(/(?= )/);
    const spans = words.map(w => { const s = document.createElement('span'); s.textContent = w; box.append(s); return s; });
    const b = $('magicBo').getBoundingClientRect();
    spans.map(s => s.getBoundingClientRect()).forEach((r, n) => {
      spans[n].style.setProperty('--dx', b.left + b.width / 2 - r.left - r.width / 2 + 'px');
      spans[n].style.setProperty('--dy', b.top + b.height / 2 - r.top - r.height / 2 + 'px');
      spans[n].style.animationDelay = .9 + n * .12 + 's';
    });
  }

  async function post(data, signal) {
    // text/plain = ไม่ต้อง preflight ซึ่ง Apps Script ไม่รองรับ
    const r = await fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(data), signal });
    return r.json();
  }
  async function request(name, wish) {
    if (DEMO) return { ok: true, id: '', image: 'assets/sample.jpg', blessing: 'ขอให้พรข้อนี้เป็นจริงในแบบที่คุณภูมิใจ' };
    const ab = new AbortController(), t = setTimeout(() => ab.abort(), 170000);
    try {
      return await post({
        action: 'wish', name, wish, marketing: $('mkt').checked,
        userId: me.userId, displayName: me.displayName, deviceId, source: params.get('utm_source') || (inLine ? 'line' : 'direct'), ref: params.get('ref') || ''
      }, ab.signal);
    } finally { clearTimeout(t); }
  }
  const track = type => { if (!DEMO && result) post({ action: 'event', type, id: result.id }).catch(() => {}); };

  const ERR = {
    bad_wish: ['พรข้อนี้โบ้ให้ไม่ได้', 'ลองขอพรดีๆ ให้ตัวเองหรือคนที่คุณรัก และใช้ชื่อที่สุภาพ', 'แก้คำขอพร', () => show('home')],
    user_limit: ['วันนี้ขอพรครบแล้ว', 'เทพเจ้าโบ้ขอพักก่อน พรุ่งนี้กลับมาขอใหม่ได้', 'กลับหน้าแรก', () => show('home')],
    daily_limit: ['วันนี้คนมาขอพรเยอะมาก', 'คิววันนี้เต็มแล้ว พรุ่งนี้กลับมาขอใหม่ได้', 'กลับหน้าแรก', () => show('home')],
    timeout: ['ภาพใช้เวลานานกว่าปกติ', 'ชื่อและพรของคุณยังอยู่ ลองส่งอีกครั้งได้', 'กลับไปส่งพร', () => show('home')],
    error: ['ภาพยังวาดไม่สำเร็จ', 'ชื่อและพรของคุณยังอยู่ ลองส่งอีกครั้งได้', 'กลับไปส่งพร', () => show('home')]
  };
  function fail(code) {
    const [t, d, b, fn] = ERR[code] || ERR.error;
    Magic.idle(); $('errTitle').textContent = t; $('errText').textContent = d; $('errBtn').textContent = b; $('errBtn').onclick = fn; show('error');
  }

  // ---------- วอลเปเปอร์ขนาดเท่าจอเครื่องนั้นๆ ----------
  function wallSize() {
    const d = devicePixelRatio || 1, a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height);
    if (a > 600 || b / a < 1.6) return [1170, 2532]; // คอมหรือแท็บเล็ต: ใช้ขนาดมือถือมาตรฐาน
    const w = Math.round(Math.min(1440, Math.max(1080, a * d)));
    return [w, Math.round(w * Math.min(b / a, 2.35))];
  }
  async function compose(src, name, blessing) {
    const fam = 'Mali';
    await Promise.all([document.fonts.load('700 50px ' + fam, 'กA'), document.fonts.load('500 30px ' + fam, 'กA')]).catch(() => {});
    const [img, logo] = await Promise.all([loadImg(src), loadImg('assets/gmlab-logo-dark.png')]);
    const [W, H] = wallSize(), k = document.createElement('canvas'); k.width = W; k.height = H; const x = k.getContext('2d');
    const z = Math.max(W / img.naturalWidth, H / img.naturalHeight), iw = img.naturalWidth * z, ih = img.naturalHeight * z;
    x.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
    // เว้นบน 1/3 ให้นาฬิกา และวางข้อความเหนือปุ่มไฟฉาย/กล้องของจอล็อก
    const u = W / 1080; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#3b354a';
    x.font = `500 ${34 * u}px ${fam}`; x.fillText('ถึง ' + name, W / 2, H * .775, W * .8);
    let fs = 50, lines;
    do { x.font = `700 ${fs * u}px ${fam}`; lines = wrap(x, blessing, W * .8); fs -= 2; } while (lines.length > 2 && fs > 28);
    const lh = (fs + 2) * 1.5 * u; lines.forEach((t, i) => x.fillText(t, W / 2, H * .828 + (i - (lines.length - 1) / 2) * lh));
    const lw = 170 * u; x.drawImage(logo, (W - lw) / 2, H * .885, lw, lw * logo.naturalHeight / logo.naturalWidth);
    return k.toDataURL('image/jpeg', .93);
  }
  function wrap(x, text, max) {
    if (x.measureText(text).width <= max) return [text];
    const w = window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('th', { granularity: 'word' }).segment(text)].map(s => s.segment) : text.split(/(?= )/);
    // สองบรรทัดที่ยาวใกล้กันอ่านสบายกว่าบรรทัดท้ายสั้นๆ
    let best = null;
    for (let i = 1; i < w.length; i++) {
      const a = w.slice(0, i).join('').trim(), b = w.slice(i).join('').trim(), m = Math.max(x.measureText(a).width, x.measureText(b).width);
      if (m <= max && (!best || m < best.m)) best = { m, l: [a, b] };
    }
    return best ? best.l : [text, '', ''];
  }

  // ---------- บันทึก / แชร์ ----------
  const link = () => { const u = new URL(location.pathname, location.origin); u.searchParams.set('utm_source', 'share'); if (result && result.id) u.searchParams.set('ref', result.id); return u.href; };
  async function copyLink() {
    try { await navigator.clipboard.writeText(link()); toast('คัดลอกลิงก์แล้ว'); return true; }
    catch (e) { prompt('คัดลอกลิงก์นี้', link()); return false; }
  }
  $('share').onclick = async () => {
    const data = { files: [result.file], text: 'ขอพรปีใหม่กับเทพเจ้าโบ้ แล้วได้วอลเปเปอร์นำโชคนี้มา มาขอพรของคุณบ้าง ' + link() };
    if (navigator.canShare && navigator.canShare(data)) {
      try { await navigator.share(data); track('share'); } catch (e) { if (e.name !== 'AbortError') toast('แชร์ไม่ได้ กดค้างที่ภาพเพื่อบันทึกแทน'); }
    } else { track('share'); if (await copyLink()) toast('คัดลอกลิงก์แล้ว กดค้างที่ภาพเพื่อบันทึก แล้วโพสต์ได้เลย'); }
  };
  $('save').onclick = () => {
    track('save');
    if (inLine) return toast('กดค้างที่ภาพ แล้วเลือกบันทึกรูป');
    const a = document.createElement('a'); a.href = URL.createObjectURL(result.file); a.download = result.file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 9000);
  };
  $('copy').onclick = copyLink;
})();
