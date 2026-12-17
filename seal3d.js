/* Reprise · sceau « Certifié · Testé · Garanti » en 3D (Three.js).
   Chargé uniquement s'il y a un élément [data-seal] sur la page. Si la 3D n'est pas
   disponible (vieux téléphone, CDN injoignable), l'image SVG de secours reste affichée. */
import * as THREE from './vendor/three.module.min.js';

const LIME = 0xc8f03a;
const BLACK = 0x0d0f13;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function faceTexture() {
  const s = 1024, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const m = s / 2;
  const bg = g.createRadialGradient(m * .7, m * .6, 40, m, m, m);
  bg.addColorStop(0, '#2a2f38');
  bg.addColorStop(1, '#0d0f13');
  g.fillStyle = bg;
  g.fillRect(0, 0, s, s);
  g.strokeStyle = '#c8f03a';
  g.lineWidth = 22;
  g.beginPath(); g.arc(m, m, m - 26, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 5;
  g.setLineDash([10, 16]);
  g.beginPath(); g.arc(m, m, m - 196, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  // Texte circulaire
  const text = 'CERTIFIÉ  •  TESTÉ  •  GARANTI  •  ';
  g.font = '800 70px -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const r = m - 112;
  const chars = [...text];
  const step = (Math.PI * 2) / chars.length;
  chars.forEach((ch, i) => {
    const a = -Math.PI / 2 + i * step;
    g.save();
    g.translate(m + Math.cos(a) * r, m + Math.sin(a) * r);
    g.rotate(a + Math.PI / 2);
    g.fillText(ch, 0, 0);
    g.restore();
  });
  // Coche centrale
  g.strokeStyle = '#c8f03a';
  g.lineWidth = 64;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(m - 130, m + 8);
  g.lineTo(m - 36, m + 102);
  g.lineTo(m + 140, m - 86);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function mountSeal(host) {
  if (host.dataset.sealReady) return;
  host.dataset.sealReady = '1';
  const small = host.dataset.sealSize === 'small';

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'low-power'});
  } catch { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'seal-canvas';
  host.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 50);
  camera.position.set(0, 0, small ? 4.6 : 6.1);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x30353f, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(2.5, 3, 4);
  scene.add(key);
  const rimLight = new THREE.PointLight(LIME, 18, 12);
  rimLight.position.set(-3, -1.5, 2);
  scene.add(rimLight);

  // Médaille : tranche citron + deux faces imprimées
  const seal = new THREE.Group();
  const depth = .24;
  const rimMat = new THREE.MeshStandardMaterial({color: LIME, metalness: .45, roughness: .32, emissive: 0x3a4a00, emissiveIntensity: .25});
  const side = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, depth, 96, 1, true), rimMat);
  side.rotation.x = Math.PI / 2;
  seal.add(side);
  const tex = faceTexture();
  const faceMat = new THREE.MeshStandardMaterial({map: tex, metalness: .2, roughness: .5});
  const front = new THREE.Mesh(new THREE.CircleGeometry(1, 96), faceMat);
  front.position.z = depth / 2;
  const back = front.clone();
  back.rotation.y = Math.PI;
  back.position.z = -depth / 2;
  seal.add(front, back);
  for (const z of [depth / 2, -depth / 2]) {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(1, .045, 12, 96), rimMat);
    lip.position.z = z;
    seal.add(lip);
  }
  scene.add(seal);

  // Anneau en orbite et petites perles
  const orbit = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, .012, 8, 180),
    new THREE.MeshBasicMaterial({color: LIME, transparent: true, opacity: .55}));
  orbit.add(ring);
  const beadMat = new THREE.MeshStandardMaterial({color: LIME, emissive: LIME, emissiveIntensity: .6});
  const beads = [0, 2.1, 4.2].map(a => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(a ? .045 : .07, 16, 16), beadMat);
    b.userData.a = a;
    orbit.add(b);
    return b;
  });
  orbit.rotation.set(1.15, .35, 0);
  scene.add(orbit);

  // Poussière lumineuse
  const count = small ? 0 : 46;
  let dust;
  if (count) {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, r = 1.3 + Math.random() * 1.1;
      pos.set([Math.cos(a) * r, (Math.random() - .5) * 2.4, Math.sin(a) * r * .5 - .4], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dust = new THREE.Points(geo, new THREE.PointsMaterial({color: LIME, size: .035, transparent: true, opacity: .7}));
    scene.add(dust);
  }

  // Interaction : la médaille suit le doigt / la souris, un tap la fait tourner
  const pointer = {x: 0, y: 0};
  let spin = 0, spinFrom = 0, spinStart = -1;
  host.addEventListener('pointermove', e => {
    const r = host.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width - .5) * 2;
    pointer.y = ((e.clientY - r.top) / r.height - .5) * 2;
  });
  host.addEventListener('pointerleave', () => { pointer.x = pointer.y = 0; });
  host.addEventListener('click', () => { spinFrom = spin; spinStart = performance.now(); });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (calm) draw(0);
  }

  const ease = t => 1 - Math.pow(1 - t, 3);
  let born = -1;
  function draw(now) {
    const t = now / 1000;
    if (born < 0) born = now;
    const intro = calm ? 1 : ease(Math.min((now - born) / 1400, 1));
    if (spinStart >= 0) {
      const k = Math.min((now - spinStart) / 900, 1);
      spin = spinFrom + ease(k) * Math.PI * 2;
      if (k === 1) { spin %= Math.PI * 2; spinStart = -1; }
    }
    const idle = calm ? 0 : Math.sin(t * .7) * .38;
    seal.rotation.y += ((-Math.PI * 2 * (1 - intro) + idle + spin + pointer.x * .5) - seal.rotation.y) * .12;
    seal.rotation.x += ((calm ? 0 : Math.sin(t * .9) * .08) + pointer.y * .35 - seal.rotation.x) * .12;
    seal.position.y = calm ? 0 : Math.sin(t * 1.3) * .06;
    seal.scale.setScalar(.6 + .4 * intro);
    orbit.rotation.z = calm ? .4 : t * .35;
    beads.forEach(b => {
      const a = b.userData.a + (calm ? 0 : t * .9);
      b.position.set(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0);
    });
    if (dust) { dust.rotation.y = t * .06; dust.position.y = Math.sin(t * .5) * .05; }
    renderer.render(scene, camera);
    if (!host.classList.contains('is-3d')) host.classList.add('is-3d');
  }

  // Animation seulement quand le sceau est visible et l'onglet actif
  let visible = false, frame = 0;
  const loop = now => { draw(now); frame = requestAnimationFrame(loop); };
  const update = () => {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && !calm) frame = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (calm && visible) draw(0); update(); }).observe(host);
  document.addEventListener('visibilitychange', update);
  new ResizeObserver(resize).observe(host);
  resize();
}
