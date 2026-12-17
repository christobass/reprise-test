/* Reprise · animation de livraison vue du ciel : l'océan, des nuages qui passent,
   un avion de ligne vu de dessus (avec son ombre sur la mer) qui part de la Chine
   et rejoint le Burkina Faso. Canvas 2D, sans bibliothèque ni image à télécharger.
   L'animation ne tourne que lorsqu'elle est visible à l'écran. */

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIME = '#c8f03a';

/* ---------- Petits dessins préparés une seule fois ---------- */

function star(g, cx, cy, r, rot = -Math.PI / 2) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * .382 : r;
    const a = rot + i * Math.PI / 5;
    g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  g.closePath();
  g.fill();
}

// Drapeaux aux proportions officielles (3:2)
function flag(kind, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const u = h / 20;
  if (kind === 'cn') {
    g.fillStyle = '#de2910'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffde00';
    star(g, 5 * u, 5 * u, 3 * u);
    for (const [x, y] of [[10, 2], [12, 4], [12, 7], [10, 9]]) star(g, x * u, y * u, u, Math.atan2(5 - y, 5 - x));
  } else {
    g.fillStyle = '#ef2b2d'; g.fillRect(0, 0, w, h / 2);
    g.fillStyle = '#009e49'; g.fillRect(0, h / 2, w, h / 2);
    g.fillStyle = '#fcd116';
    star(g, w / 2, h / 2, h * .2);
  }
  return c;
}

// Texture de vagues : petits reflets clairs répétés en mosaïque
function waves(size, dpr) {
  const c = document.createElement('canvas');
  c.width = c.height = size * dpr;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  g.lineCap = 'round';
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const x = rnd() * size, y = rnd() * size, l = 4 + rnd() * 14;
    g.strokeStyle = `rgba(255,255,255,${.04 + rnd() * .1})`;
    g.lineWidth = .8 + rnd() * 1.2;
    for (const dx of [0, -size, size]) for (const dy of [0, -size, size]) {
      g.beginPath();
      g.moveTo(x + dx, y + dy);
      g.quadraticCurveTo(x + dx + l / 2, y + dy - 2, x + dx + l, y + dy);
      g.stroke();
    }
  }
  return c;
}

// Nuage doux : plusieurs disques flous superposés
function cloud(w, h, dpr, seed) {
  const c = document.createElement('canvas');
  c.width = w * dpr; c.height = h * dpr;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) {
    const x = w * (.18 + rnd() * .64), y = h * (.3 + rnd() * .4), r = h * (.16 + rnd() * .22);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,.95)');
    grad.addColorStop(.55, 'rgba(255,255,255,.6)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return c;
}

/* ---------- Avion vu de dessus (nez vers +x, longueur 100) ---------- */

function planeShape(g) {
  g.beginPath();
  // fuselage
  g.moveTo(50, 0);
  g.bezierCurveTo(50, -3.6, 45, -5.6, 38, -5.6);
  g.lineTo(-36, -5.2);
  g.bezierCurveTo(-44, -4.6, -49, -2.2, -50, 0);
  g.bezierCurveTo(-49, 2.2, -44, 4.6, -36, 5.2);
  g.lineTo(38, 5.6);
  g.bezierCurveTo(45, 5.6, 50, 3.6, 50, 0);
  g.closePath();
  // ailes
  for (const s of [-1, 1]) {
    g.moveTo(14, 4.6 * s); g.lineTo(-16, 47 * s); g.lineTo(-23, 48 * s); g.lineTo(-11, 4.8 * s); g.closePath();
    g.moveTo(-34, 4.4 * s); g.lineTo(-46, 18 * s); g.lineTo(-50, 18 * s); g.lineTo(-45, 3.6 * s); g.closePath();
  }
}

function drawPlane(g, x, y, angle, size, shadow) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(size / 100, size / 100);
  if (shadow) {
    g.fillStyle = 'rgba(2, 22, 40, .38)';
    planeShape(g); g.fill();
    g.restore();
    return;
  }
  // corps blanc avec léger modelé
  const body = g.createLinearGradient(0, -48, 0, 48);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(.5, '#eef2f6');
  body.addColorStop(1, '#c9d2dc');
  g.fillStyle = body;
  planeShape(g); g.fill();
  g.strokeStyle = 'rgba(80, 100, 120, .35)';
  g.lineWidth = .8;
  g.stroke();
  // réacteurs avec entrée d'air citron
  for (const s of [-1, 1]) {
    for (const [ex, ey] of [[4, 17], [-5, 30]]) {
      g.fillStyle = '#dfe5eb';
      g.beginPath(); g.ellipse(ex, ey * s, 7, 2.6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = LIME;
      g.beginPath(); g.ellipse(ex + 6, ey * s, 1.6, 2.4, 0, 0, Math.PI * 2); g.fill();
    }
  }
  // dérive et liseré noir et citron
  g.fillStyle = '#0d0f13';
  g.beginPath(); g.ellipse(-44, 0, 6, 1.6, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = LIME;
  g.fillRect(-30, -.9, 52, 1.8);
  // cockpit
  g.fillStyle = '#1c2a3a';
  g.beginPath(); g.moveTo(45, -2.6); g.quadraticCurveTo(49, 0, 45, 2.6); g.lineTo(43, 2); g.quadraticCurveTo(45.5, 0, 43, -2); g.closePath(); g.fill();
  g.restore();
}

/* ---------- Scène ---------- */

export function mountRoute(host) {
  if (host.dataset.routeReady) return;
  host.dataset.routeReady = '1';
  const small = host.dataset.routeSize === 'small';
  const canvas = document.createElement('canvas');
  canvas.className = 'route__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const g = canvas.getContext('2d');

  let W = 0, H = 0, dpr = 1, tile, clouds = [], flags = {}, A, B, C, planeLen = 80;
  const trail = [];

  function layout() {
    if (small) {
      A = {x: W - 48, y: H * .64}; B = {x: 62, y: H * .84}; C = {x: W * .5, y: H * .5};
    } else if (W < 700) {
      A = {x: W - 54, y: H * .66}; B = {x: 66, y: H * .86}; C = {x: W * .5, y: H * .5};
    } else {
      A = {x: W * .9, y: H * .26}; B = {x: W * .56, y: H * .8}; C = {x: W * .58, y: H * .12};
    }
    planeLen = Math.max(64, Math.min(small ? 96 : 140, W * (small ? .25 : .27)));
    for (const [name, p] of [['from', A], ['to', B]]) {
      host.style.setProperty(`--${name}-x`, p.x + 'px');
      host.style.setProperty(`--${name}-y`, p.y + 'px');
    }
  }

  function resize() {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    layout();
    tile = waves(220, dpr);
    const cw = Math.max(160, W * .5);
    clouds = [
      {img: cloud(cw, cw * .55, dpr, 11), w: cw, h: cw * .55, x: .1, y: small ? .02 : .08, v: .006, over: false, a: .5},
      {img: cloud(cw * 1.2, cw * .6, dpr, 29), w: cw * 1.2, h: cw * .6, x: .6, y: small ? .5 : .62, v: .01, over: false, a: .45},
      {img: cloud(cw * 1.4, cw * .7, dpr, 53), w: cw * 1.4, h: cw * .7, x: .3, y: small ? .72 : .8, v: .016, over: true, a: .9},
      {img: cloud(cw * .9, cw * .5, dpr, 97), w: cw * .9, h: cw * .5, x: .85, y: small ? -.1 : -.06, v: .013, over: true, a: .75}
    ];
    const fs = Math.round(26 * dpr);
    flags = {cn: flag('cn', fs * 1.5, fs), bf: flag('bf', fs * 1.5, fs)};
    trail.length = 0;
    if (calm) draw(2900);
  }

  const at = s => ({
    x: (1 - s) ** 2 * A.x + 2 * (1 - s) * s * C.x + s * s * B.x,
    y: (1 - s) ** 2 * A.y + 2 * (1 - s) * s * C.y + s * s * B.y
  });
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function ocean(t) {
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#118ac0');
    bg.addColorStop(.5, '#0a6596');
    bg.addColorStop(1, '#053c63');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // vagues qui dérivent lentement
    const size = 220, ox = (t * 7) % size, oy = (t * 3) % size;
    for (let x = -size; x < W + size; x += size) {
      for (let y = -size; y < H + size; y += size) g.drawImage(tile, x + ox, y + oy, size, size);
    }
    // reflet du soleil
    const glint = g.createRadialGradient(W * .85, H * .1, 0, W * .85, H * .1, Math.max(W, H) * .7);
    glint.addColorStop(0, 'rgba(160, 225, 255, .35)');
    glint.addColorStop(1, 'rgba(160, 225, 255, 0)');
    g.fillStyle = glint;
    g.fillRect(0, 0, W, H);
  }

  function drawClouds(t, over) {
    for (const c of clouds) {
      if (c.over !== over) continue;
      const span = W + c.w;
      const x = ((c.x * span + t * c.v * W) % span) - c.w;
      g.globalAlpha = c.a;
      g.drawImage(c.img, x, c.y * H, c.w, c.h);
    }
    g.globalAlpha = 1;
  }

  function pin(p, img, t, pulse) {
    const r = small ? 13 : 16;
    const wave = (t * .8) % 1;
    g.strokeStyle = `rgba(255,255,255,${.5 * (1 - wave)})`;
    g.lineWidth = 2;
    g.beginPath(); g.arc(p.x, p.y, r + wave * 16, 0, Math.PI * 2); g.stroke();
    if (pulse > 0) {
      g.strokeStyle = `rgba(200,240,58,${1 - pulse})`;
      g.lineWidth = 4;
      g.beginPath(); g.arc(p.x, p.y, r + 4 + pulse * 30, 0, Math.PI * 2); g.stroke();
    }
    g.fillStyle = 'rgba(2,22,40,.35)';
    g.beginPath(); g.arc(p.x + 2, p.y + 4, r + 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(p.x, p.y, r + 3, 0, Math.PI * 2); g.fill();
    g.save();
    g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.clip();
    const fh = r * 2, fw = fh * 1.5;
    g.drawImage(img, p.x - fw / 2 + (img === flags.cn ? fw * .18 : 0), p.y - fh / 2, fw, fh);
    g.restore();
  }

  const CYCLE = 6400, FLY = [700, 5000];

  function draw(now) {
    const t = now / 1000;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    ocean(t);
    drawClouds(t, false);

    const cyc = now % CYCLE;
    const raw = Math.min(Math.max((cyc - FLY[0]) / (FLY[1] - FLY[0]), 0), 1);
    const s = ease(raw);

    // trajet en pointillés, puis la partie parcourue
    g.setLineDash([2, 7]);
    g.lineCap = 'round';
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(255,255,255,.55)';
    g.beginPath(); g.moveTo(A.x, A.y); g.quadraticCurveTo(C.x, C.y, B.x, B.y); g.stroke();
    g.setLineDash([]);
    if (s > 0) {
      g.strokeStyle = LIME;
      g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(A.x, A.y);
      for (let k = .02; k < s; k += .02) { const p = at(k); g.lineTo(p.x, p.y); }
      const e = at(s); g.lineTo(e.x, e.y);
      g.stroke();
    }

    const arrive = (cyc - FLY[1]) / 1000;
    pin(A, flags.cn, t, 0);
    pin(B, flags.bf, t + .4, arrive > 0 && arrive < 1 ? arrive : 0);

    // avion : plus gros en altitude, ombre plus décalée sur la mer
    const pos = at(s), ahead = at(Math.min(s + .01, 1)), back = at(Math.max(s - .01, 0));
    const angle = Math.atan2(ahead.y - back.y, ahead.x - back.x);
    const alt = Math.sin(s * Math.PI);
    const size = planeLen * (.62 + .38 * alt);
    let alpha = 0;
    if (cyc >= FLY[0] - 250 && cyc <= FLY[1] + 450) {
      alpha = Math.min(1, (cyc - FLY[0] + 250) / 350, (FLY[1] + 450 - cyc) / 450);
    }
    if (calm) alpha = 1;
    if (alpha > 0) {
      g.globalAlpha = alpha;
      // traînées de condensation
      if (!calm && raw > 0 && raw < 1) {
        trail.push({x: pos.x, y: pos.y, a: angle, s: size});
        if (trail.length > 26) trail.shift();
      } else trail.length = 0;
      for (let i = 1; i < trail.length; i++) {
        const p = trail[i], q = trail[i - 1];
        for (const side of [-1, 1]) {
          const off = p.s * .3 * side, offq = q.s * .3 * side;
          g.strokeStyle = `rgba(255,255,255,${.5 * i / trail.length})`;
          g.lineWidth = 1.6 * i / trail.length + .3;
          g.beginPath();
          g.moveTo(q.x - Math.sin(q.a) * offq - Math.cos(q.a) * q.s * .1, q.y + Math.cos(q.a) * offq - Math.sin(q.a) * q.s * .1);
          g.lineTo(p.x - Math.sin(p.a) * off - Math.cos(p.a) * p.s * .1, p.y + Math.cos(p.a) * off - Math.sin(p.a) * p.s * .1);
          g.stroke();
        }
      }
      const drop = 8 + alt * 26;
      drawPlane(g, pos.x + drop, pos.y + drop * 1.2, angle, size * .88, true);
      drawPlane(g, pos.x, pos.y, angle, size, false);
      g.globalAlpha = 1;
    }

    drawClouds(t, true);
    host.classList.toggle('is-arrived', cyc > FLY[1] && cyc < FLY[1] + 1300);
  }

  let visible = false, frame = 0;
  const loop = now => { draw(now); frame = requestAnimationFrame(loop); };
  const update = () => {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && !calm) frame = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(host);
  document.addEventListener('visibilitychange', update);
  new ResizeObserver(resize).observe(host);
  resize();
}
