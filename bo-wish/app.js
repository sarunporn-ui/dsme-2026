(() => {
  const CFG = window.BO_CONFIG || {}, $ = id => document.getElementById(id);
  const DEMO = !CFG.GAS_URL;
  const params = new URLSearchParams(location.search);
  const inLine = /\bLine\//i.test(navigator.userAgent);
  const me = { userId: '', displayName: '' };
  let photo = '', stream = null, busy = false, result = null, statusTimer = 0;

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
    if (name !== 'photo') stopCam();
    scrollTo(0, 0);
    const h = document.querySelector('#s-' + name + ' h1, #s-' + name + ' h2'); if (h) h.focus({ preventScroll: true });
  }
  let toastT;
  function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); }

  // ---------- กล้อง ----------
  async function openCam() {
    show('photo'); setShot('');
    $('snap').disabled = true; $('camMsg').textContent = 'กำลังเปิดกล้อง';
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } } });
      if (!$('s-photo').classList.contains('on')) { s.getTracks().forEach(t => t.stop()); return; }
      stream = s; $('video').srcObject = s; await $('video').play();
      $('camMsg').textContent = ''; $('snap').disabled = false;
    } catch (e) {
      $('oval').hidden = true;
      $('camMsg').textContent = 'เปิดกล้องไม่ได้ กด "เลือกจากเครื่อง" เพื่อถ่ายหรือเลือกรูปแทนได้เลย';
    }
  }
  function stopCam() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; $('video').srcObject = null; }
  function setShot(url) {
    photo = url; $('shot').hidden = !url; $('video').hidden = !!url; $('oval').hidden = !!url;
    if (url) { $('shot').src = $('mini').src = url; $('camMsg').textContent = ''; }
    $('camBtns').hidden = !!url; $('shotBtns').hidden = !url;
  }
  function crop(src, w, h) {
    const n = Math.min(w, h), k = document.createElement('canvas'); k.width = k.height = Math.min(n, 1024);
    k.getContext('2d').drawImage(src, (w - n) / 2, (h - n) / 2, n, n, 0, 0, k.width, k.height);
    return k.toDataURL('image/jpeg', .88);
  }
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = src; });

  $('go').onclick = openCam;
  $('retake').onclick = openCam;
  $('snap').onclick = () => { const v = $('video'); setShot(crop(v, v.videoWidth, v.videoHeight)); stopCam(); };
  $('file').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const u = URL.createObjectURL(f);
    try { const i = await loadImg(u); setShot(crop(i, i.naturalWidth, i.naturalHeight)); stopCam(); }
    catch (x) { toast('เปิดรูปนี้ไม่ได้ ลองรูปอื่นดูนะ'); }
    URL.revokeObjectURL(u);
  };
  $('usePhoto').onclick = () => show('wish');

  // ---------- ส่งพร ----------
  $('wish').oninput = () => { $('cnt').textContent = $('wish').value.length + '/120'; $('err').textContent = ''; };
  $('consent').onchange = () => { $('err').textContent = ''; };
  $('form').onsubmit = e => {
    e.preventDefault(); if (busy) return;
    const wish = $('wish').value.trim();
    if (!wish) { $('err').textContent = 'พิมพ์พรที่อยากได้ก่อนนะ'; $('wish').focus(); return; }
    if (!$('consent').checked) { $('err').textContent = 'ติ๊กยินยอมก่อน โบ้ถึงจะวาดภาพให้ได้'; $('consent').focus(); return; }
    cast(wish);
  };

  const LINES = ['เทพเจ้าโบ้ได้ยินพรของคุณแล้ว', 'กำลังรวบรวมประกายดาว', 'กำลังวาดวันที่พรเป็นจริง', 'กำลังแต้มสีให้ภาพของคุณ', 'อีกนิดเดียว ภาพใกล้เสร็จแล้ว'];
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function cast(wish) {
    busy = true; document.activeElement.blur(); show('magic');
    let i = 0; $('status').textContent = LINES[0];
    statusTimer = setInterval(() => { i = Math.min(i + 1, LINES.length - 1); $('status').textContent = LINES[i]; }, 6000);
    flyText(wish); Magic.gather($('magicBo'));
    try {
      const [r] = await Promise.all([request(wish), sleep(4500)]);
      if (!r.ok) return fail(r.code);
      const card = await compose(r.image, r.blessing);
      result = { id: r.id, blessing: r.blessing, url: card };
      result.file = new File([await (await fetch(card)).blob()], 'bo-wish-2570.jpg', { type: 'image/jpeg' });
      $('card').src = card; $('card').alt = 'ภาพพรของคุณ คำอวยพร: ' + r.blessing;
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
  async function request(wish) {
    if (DEMO) return { ok: true, id: '', image: photo, blessing: 'ขอให้พรข้อนี้เป็นจริงในแบบที่คุณภูมิใจ' };
    const ab = new AbortController(), t = setTimeout(() => ab.abort(), 170000);
    try {
      return await post({
        action: 'wish', wish, photo: photo.split(',')[1], consent: $('consent').checked, marketing: $('mkt').checked,
        userId: me.userId, displayName: me.displayName, deviceId, source: params.get('utm_source') || (inLine ? 'line' : 'direct'), ref: params.get('ref') || ''
      }, ab.signal);
    } finally { clearTimeout(t); }
  }
  const track = type => { if (!DEMO && result) post({ action: 'event', type, id: result.id }).catch(() => {}); };

  const ERR = {
    bad_photo: ['โบ้มองหน้าคุณไม่ชัด', 'ขอรูปหน้าตรง แสงสว่าง และมีคุณคนเดียวในภาพ', 'ถ่ายรูปใหม่', openCam],
    minor: ['กิจกรรมนี้สำหรับอายุ 18 ปีขึ้นไป', 'ถ้าคุณอายุถึงแล้ว ลองถ่ายใหม่ให้เห็นหน้าชัดขึ้น', 'ถ่ายรูปใหม่', openCam],
    bad_wish: ['พรข้อนี้โบ้ให้ไม่ได้', 'ลองขอพรดีๆ ให้ตัวเองหรือคนที่คุณรัก', 'แก้คำขอพร', () => show('wish')],
    user_limit: ['วันนี้ขอพรครบแล้ว', 'เทพเจ้าโบ้ขอพักก่อน พรุ่งนี้กลับมาขอใหม่ได้', 'กลับหน้าแรก', () => show('home')],
    daily_limit: ['วันนี้คนมาขอพรเยอะมาก', 'คิววันนี้เต็มแล้ว พรุ่งนี้กลับมาขอใหม่ได้', 'กลับหน้าแรก', () => show('home')],
    timeout: ['ภาพใช้เวลานานกว่าปกติ', 'พรและรูปของคุณยังอยู่ ลองส่งอีกครั้งได้', 'กลับไปส่งพร', () => show('wish')],
    error: ['ภาพยังวาดไม่สำเร็จ', 'พรและรูปของคุณยังอยู่ ลองส่งอีกครั้งได้', 'กลับไปส่งพร', () => show('wish')]
  };
  function fail(code) {
    const [t, d, b, fn] = ERR[code] || ERR.error;
    Magic.idle(); $('errTitle').textContent = t; $('errText').textContent = d; $('errBtn').textContent = b; $('errBtn').onclick = fn; show('error');
  }

  // ---------- การ์ดกรอบ GM Lab 1080x1350 ----------
  async function compose(src, blessing) {
    const fam = '"LINE Seed Sans TH"';
    await Promise.all([document.fonts.load('900 58px ' + fam, 'ก'), document.fonts.load('700 30px ' + fam, 'ก')]).catch(() => {});
    const [img, logo] = await Promise.all([loadImg(src), loadImg('assets/gmlab-logo.png')]);
    const k = document.createElement('canvas'); k.width = 1080; k.height = 1350; const x = k.getContext('2d');
    x.fillStyle = '#130B08'; x.fillRect(0, 0, 1080, 1350);
    const r = x.createRadialGradient(540, 1480, 0, 540, 1480, 760); r.addColorStop(0, '#F47721'); r.addColorStop(.45, '#7C2D12'); r.addColorStop(1, '#130B0800');
    x.fillStyle = r; x.fillRect(0, 700, 1080, 650);
    const box = (a, b, w, h, q) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, q) : x.rect(a, b, w, h); };
    x.save(); box(44, 44, 992, 992, 30); x.clip();
    const n = Math.min(img.naturalWidth, img.naturalHeight);
    x.drawImage(img, (img.naturalWidth - n) / 2, (img.naturalHeight - n) / 2, n, n, 44, 44, 992, 992); x.restore();
    x.lineWidth = 7; const lg = x.createLinearGradient(44, 1036, 1036, 44); lg.addColorStop(0, '#F47721'); lg.addColorStop(1, '#FFBA85');
    x.strokeStyle = lg; box(44, 44, 992, 992, 30); x.stroke();
    [[1012, 66, 52], [946, 40, 24], [66, 1010, 40]].forEach(([a, b, s]) => {
      x.fillStyle = '#FFD469'; x.beginPath(); x.moveTo(a, b - s); x.quadraticCurveTo(a, b, a + s, b); x.quadraticCurveTo(a, b, a, b + s); x.quadraticCurveTo(a, b, a - s, b); x.quadraticCurveTo(a, b, a, b - s); x.fill();
    });
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    let fs = 54, lines;
    do { x.font = `900 ${fs}px ${fam}`; lines = wrap(x, blessing, 970); fs -= 2; } while (lines.length > 2 && fs > 34);
    const lh = (fs + 2) * 1.42; lines.forEach((t, i) => x.fillText(t, 540, 1142 + (i - (lines.length - 1) / 2) * lh));
    const lh2 = 96; x.drawImage(logo, 44, 1240, lh2 * logo.naturalWidth / logo.naturalHeight, lh2);
    x.font = `700 32px ${fam}`; x.textAlign = 'right'; x.fillStyle = '#FFF2E8'; x.fillText('สวัสดีปีใหม่ 2570 จากเทพเจ้าโบ้', 1036, 1288);
    return k.toDataURL('image/jpeg', .92);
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
    const data = { files: [result.file], text: 'ขอพรปีใหม่กับเทพเจ้าโบ้ แล้วได้ภาพนี้มา มาขอพรของคุณบ้าง ' + link() };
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
