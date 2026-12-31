// เวทมนตร์: ละอองทองหมุนวนเข้าหาโบ้ -> ระเบิดเป็นประกายดาวตอนภาพเสร็จ
window.Magic = (() => {
  const cv = document.getElementById('fx'), g = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const COLORS = ['#FFD23F', '#FFC21A', '#FFA51F', '#FFE066'];
  let W, H, P = [], mode = 'idle', target = null, last = 0, acc = 0, raf = 0;

  const sprites = COLORS.flatMap(c => [star(c), dot(c)]);
  function base(s) { const k = document.createElement('canvas'); k.width = k.height = s; return k; }
  function glow(x, c, s) {
    const r = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, c); r.addColorStop(.25, c + '66'); r.addColorStop(1, c + '00');
    x.fillStyle = r; x.fillRect(0, 0, s, s);
  }
  function star(c) {
    const k = base(64), x = k.getContext('2d'); glow(x, c, 64);
    x.translate(32, 32); const f = x.createRadialGradient(0, 0, 0, 0, 0, 26); f.addColorStop(0, '#FFF3C4'); f.addColorStop(.35, '#FFD23F'); f.addColorStop(1, '#FF9F1C'); x.fillStyle = f; x.beginPath();
    for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.moveTo(0, -30); x.quadraticCurveTo(3, -3, 30, 0); x.lineTo(0, 0); x.quadraticCurveTo(-3, -3, 0, -30); }
    x.fill(); return k;
  }
  function dot(c) { const k = base(32); glow(k.getContext('2d'), c, 32); return k; }

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', size); size();

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = isStar => sprites[Math.floor(Math.random() * COLORS.length) * 2 + (isStar ? 0 : 1)];

  function spawn() {
    if (mode === 'idle') {
      P.push({ k: 'rise', x: rnd(0, W), y: H + 10, vx: rnd(-8, 8), vy: rnd(-45, -15), s: rnd(5, 15), t: 0, life: rnd(5, 9), img: pick(Math.random() < .35), ph: rnd(0, 6) });
    } else if (mode === 'gather') {
      P.push({ k: 'orbit', a: rnd(0, 6.283), r: rnd(.55, 1) * Math.max(W, H) * .62, w: rnd(1.3, 2.7), s: rnd(7, 27), t: 0, life: rnd(1.7, 3), img: pick(Math.random() < .5), ph: rnd(0, 6) });
    }
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, .05); last = now;
    acc += dt * (mode === 'gather' ? 95 : 6);
    while (acc > 1) { acc--; if (P.length < 420) spawn(); }
    const c = target && target.getBoundingClientRect();
    const cx = c ? c.left + c.width / 2 : W / 2, cy = c ? c.top + c.height / 2 : H / 2;
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = document.body.classList.contains('night') ? 'lighter' : 'source-over'; // พื้นสว่างใช้ lighter แล้วดาวจะหาย
    P = P.filter(p => (p.t += dt) < p.life);
    for (const p of P) {
      const u = p.t / p.life; let x, y, al = Math.sin(Math.PI * u), s = p.s;
      if (p.k === 'orbit') {
        const r = p.r * Math.pow(1 - u, 1.5), a = p.a + p.w * u * 3.2;
        x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r * .82; s *= 1 - u * .5; al = Math.min(1, u * 5) * (1 - u * u);
      } else {
        if (p.k === 'burst') { p.vx *= 1 - 1.5 * dt; p.vy = p.vy * (1 - 1.5 * dt) + 150 * dt; al = 1 - u * u; }
        x = p.x += p.vx * dt; y = p.y += p.vy * dt;
      }
      g.globalAlpha = Math.max(0, al * (.65 + .35 * Math.sin(p.t * 9 + p.ph)));
      g.drawImage(p.img, x - s, y - s, s * 2, s * 2);
    }
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && !calm) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
  start();

  return {
    idle() { mode = 'idle'; target = null; P = P.filter(p => p.k !== 'orbit'); },
    gather(el) { mode = 'gather'; target = el; },
    burst() {
      const c = target && target.getBoundingClientRect();
      const x = c ? c.left + c.width / 2 : W / 2, y = c ? c.top + c.height / 2 : H / 2;
      this.idle(); if (calm) return;
      for (let i = 0; i < 190; i++) {
        const a = rnd(0, 6.283), v = rnd(120, 950);
        P.push({ k: 'burst', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, s: rnd(8, 34), t: 0, life: rnd(1.3, 3.2), img: pick(Math.random() < .7), ph: rnd(0, 6) });
      }
      const f = document.getElementById('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    }
  };
})();
