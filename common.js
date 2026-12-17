import {config} from './config.js';
import {backend} from './api.js';
import {gradeLabel} from './inspection.js';

/* ---------- Données ---------- */

export const connect = () => backend(config, sessionStorage);
export const money = n => Number(n).toLocaleString('fr-FR') + ' FCFA';
export const productUrl = id => 'product.html?id=' + encodeURIComponent(id);
export const whatsapp = text => 'https://wa.me/' + config.whatsappNumber + (text ? '?text=' + encodeURIComponent(text) : '');
export const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Conditions d'achat : 75 % à la commande, le reste à la réception.
export const DEPOSIT = .75;
export const split = price => { const now = Math.round(Number(price) * DEPOSIT); return {now, later: Number(price) - now}; };
export const plural = (n, word) => n + ' ' + word + (n > 1 ? 's' : '');

export const CATEGORIES = [
  {name: 'Smartphones', short: 'Smartphones', icon: 'smartphone'},
  {name: 'Montres connectées', short: 'Montres', icon: 'watch'},
  {name: 'Tablettes', short: 'Tablettes', icon: 'tablet'},
  {name: 'Cartes graphiques', short: 'Cartes GPU', icon: 'gpu'},
  {name: 'Ordinateurs portables', short: 'PC portables', icon: 'laptop'},
  {name: 'Caméras et appareils vidéo', short: 'Caméras', icon: 'video'},
  {name: 'Autres', short: 'Autres', icon: 'box'}
];
export const categoryInfo = name => CATEGORIES.find(c => c.name === name);
export const categoryOf = item => {
  if (categoryInfo(item.category)) return item.category;
  const text = (item.title + ' ' + (item.description || '')).toLowerCase();
  if (/montre|watch|bracelet/.test(text)) return 'Montres connectées';
  if (/tablette|ipad|tablet|matepad|mediapad|galaxy tab|\bpad\b/.test(text)) return 'Tablettes';
  if (/carte graphique|gpu|geforce|radeon|rtx|gtx/.test(text)) return 'Cartes graphiques';
  if (/ordinateur portable|laptop|macbook|thinkpad|notebook|pc portable/.test(text)) return 'Ordinateurs portables';
  if (/caméra|camera|caméscope|camescope|appareil photo|video|vidéo|gopro/.test(text)) return 'Caméras et appareils vidéo';
  if (/smartphone|iphone|redmi|galaxy s|pixel \d|\bphone\b/.test(text)) return 'Smartphones';
  return 'Autres';
};

const FIELDS = 'id,title,description,price_xof,photos,published_at,category,inspection';

/** Produits publiés, du plus récent au plus ancien. `extra` complète la requête (filtres, limite). */
export async function fetchProducts(api, extra = '&limit=100') {
  const items = await api.req('/rest/v1/reprise_products?select=' + FIELDS + '&order=published_at.desc' + extra, {}, false);
  for (const item of items) {
    item.photos = Array.isArray(item.photos) ? item.photos : [];
    item.category = categoryOf(item);
    item.search = fold(item.title + ' ' + (item.description || '') + ' ' + item.category);
  }
  return items;
}

/** Signe la première photo de chaque produit en une seule requête. */
export async function signCovers(api, items) {
  const list = items.filter(item => item.photos.length && !item.cover);
  if (!list.length) return;
  try {
    const urls = await api.sign(list.map(item => item.photos[0]), false);
    list.forEach((item, k) => { item.cover = urls[k] || null; });
  } catch { /* les cartes restent affichées sans photo */ }
}

/* ---------- Icônes ---------- */

const PATHS = {
  mark: '<path d="M19.4 12a7.4 7.4 0 1 1-2.17-5.23"/><path d="M19.5 4.2v4.6h-4.6"/>',
  home: '<path d="M4 10.2 12 3.6l8 6.6V19a1.5 1.5 0 0 1-1.5 1.5H15v-5a1.2 1.2 0 0 0-1.2-1.2h-3.6A1.2 1.2 0 0 0 9 15.5v5H5.5A1.5 1.5 0 0 1 4 19z"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  heart: '<path d="M12 20.3s-7.6-4.5-9.3-9.5C1.6 7.6 3.7 4.4 7 4.4c2.1 0 3.7 1.1 5 3 1.3-1.9 2.9-3 5-3 3.3 0 5.4 3.2 4.3 6.4-1.7 5-9.3 9.5-9.3 9.5z"/>',
  search: '<circle cx="11" cy="11" r="6.8"/><path d="m20 20-4.2-4.2"/>',
  sliders: '<path d="M4 7h9M17.4 7H20M4 17h2.6M11.4 17H20"/><circle cx="15.2" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  next: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  arrow: '<path d="M5 12h14M13.5 6.5 19 12l-5.5 5.5"/>',
  share: '<path d="M12 14.5V3.8M8 7.8l4-4 4 4"/><path d="M8.5 10.5h-2a1.5 1.5 0 0 0-1.5 1.5v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12a1.5 1.5 0 0 0-1.5-1.5h-2"/>',
  chat: '<path d="M20.4 11.6a8.4 8.4 0 0 1-12.3 7.5L3.6 20.4l1.3-4.3a8.4 8.4 0 1 1 15.5-4.5z"/><path d="M9.2 8.4c.1 3.3 3.1 6.3 6.4 6.4l.9-1.6-2-1-.8.7a4.4 4.4 0 0 1-2.7-2.7l.7-.8-1-2z"/>',
  shield: '<path d="M12 3.2 5 6v5.6c0 4.2 2.9 7.6 7 9.2 4.1-1.6 7-5 7-9.2V6z"/><path d="m9 12.2 2.1 2.1 4.1-4.2"/>',
  tag: '<path d="M3.8 12.5V5.3c0-.8.7-1.5 1.5-1.5h7.2c.4 0 .8.2 1.1.4l6.9 6.9a1.5 1.5 0 0 1 0 2.1l-7.2 7.2a1.5 1.5 0 0 1-2.1 0l-6.9-6.9a1.5 1.5 0 0 1-.5-1z"/><circle cx="8.6" cy="8.6" r="1.4"/>',
  smartphone: '<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.6"/><path d="M10.8 17.8h2.4"/>',
  watch: '<rect x="6" y="6.5" width="12" height="11" rx="3.2"/><path d="m8.6 6.5.6-3.3h5.6l.6 3.3M8.6 17.5l.6 3.3h5.6l.6-3.3M12 9.6V12l1.5 1"/>',
  tablet: '<rect x="4" y="2.8" width="16" height="18.4" rx="2.4"/><path d="M10.8 18h2.4"/>',
  gpu: '<rect x="2.8" y="6" width="18.4" height="10.5" rx="1.8"/><circle cx="8.6" cy="11.2" r="2.5"/><circle cx="15.4" cy="11.2" r="2.5"/><path d="M5.6 16.5v2.8M9 16.5v1.8M12.4 16.5v1.8"/>',
  laptop: '<rect x="4.5" y="4.5" width="15" height="10.8" rx="1.6"/><path d="M2.5 19h19"/>',
  video: '<rect x="2.8" y="6.2" width="12.4" height="11.6" rx="2.4"/><path d="m15.2 10.2 5.6-3.2v10l-5.6-3.2"/>',
  expand: '<path d="M9 4.5H4.5V9M15 4.5h4.5V9M9 19.5H4.5V15M15 19.5h4.5V15"/>',
  close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
  warranty: '<circle cx="12" cy="9.2" r="5.6"/><path d="m9.4 14.1-1.6 6.6 4.2-2.3 4.2 2.3-1.6-6.6"/><path d="m9.7 9.3 1.6 1.6 3-3.1"/>',
  plane: '<path d="M21 15.6v-1.8l-7.6-4.8V4.3a1.4 1.4 0 0 0-2.8 0V9L3 13.8v1.8l7.6-2.4v4.9l-2 1.5v1.3l3.4-1 3.4 1v-1.3l-2-1.5v-4.9z"/>',
  wallet: '<rect x="3.2" y="6.4" width="17.6" height="13" rx="2.6"/><path d="M15.6 13h5.2"/><path d="M5.6 6.4 15 3.5a1.4 1.4 0 0 1 1.8 1.3v1.6"/>',
  box: '<path d="M3.8 7.6 12 3.6l8.2 4v8.8L12 20.4l-8.2-4z"/><path d="m3.8 7.6 8.2 4 8.2-4M12 11.6v8.8"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.1 2"/>',
  check: '<circle cx="12" cy="12" r="8.6"/><path d="m8.6 12.2 2.3 2.3 4.5-4.6"/>',
  sort: '<path d="M7 4.5v15M3.8 7.7 7 4.5l3.2 3.2M17 19.5v-15M13.8 16.3l3.2 3.2 3.2-3.2"/>'
};

export const icon = (name, cls = '') =>
  `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${PATHS[name] || ''}</svg>`;

/** Remplace chaque <i data-icon="…"> du document par l’icône SVG correspondante. */
export function hydrateIcons(root = document) {
  root.querySelectorAll('i[data-icon]').forEach(node => { node.outerHTML = icon(node.dataset.icon, node.className); });
}

/* ---------- Petits utilitaires DOM ---------- */

export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter(c => c != null && c !== false));
  return node;
}

export function photo(src, alt = '', eager = false) {
  const img = h('img', {alt, loading: eager ? 'eager' : 'lazy', decoding: 'async'});
  img.addEventListener('load', () => img.classList.add('ready'), {once: true});
  img.addEventListener('error', () => img.classList.add('broken'), {once: true});
  if (src) img.src = src;
  return img;
}

let toastTimer;
export function toast(message) {
  let node = document.querySelector('.toast');
  if (!node) { node = h('div', {class: 'toast', role: 'status', 'aria-live': 'polite'}); document.body.append(node); }
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 1900);
}

/** Les liens <a data-whatsapp="message"> ouvrent une conversation WhatsApp. */
export function setupWhatsappLinks(root = document) {
  root.querySelectorAll('a[data-whatsapp]').forEach(a => {
    a.href = whatsapp(a.dataset.whatsapp);
    a.target = '_blank';
    a.rel = 'noopener';
  });
}

/* ---------- Favoris (stockés sur l’appareil) ---------- */

const FAV_KEY = 'reprise:favoris';
const readFavorites = () => {
  try {
    const value = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    return Array.isArray(value) ? value.filter(v => typeof v === 'string') : [];
  } catch { return []; }
};

export const favorites = {
  ids: readFavorites,
  toggle(id) {
    const ids = readFavorites();
    const index = ids.indexOf(id);
    if (index >= 0) ids.splice(index, 1); else ids.unshift(id);
    try { localStorage.setItem(FAV_KEY, JSON.stringify(ids)); } catch { /* navigation privée */ }
    refreshFavorites();
    return index < 0;
  },
  /** Oublie les favoris qui ne sont plus en vente. */
  retain(validIds) {
    const ids = readFavorites();
    const kept = ids.filter(id => validIds.has(id));
    if (kept.length === ids.length) return;
    try { localStorage.setItem(FAV_KEY, JSON.stringify(kept)); } catch { /* navigation privée */ }
    refreshFavorites();
  }
};

function paintFavorite(button, ids) {
  const on = ids.includes(button.dataset.favId);
  button.setAttribute('aria-pressed', String(on));
  button.setAttribute('aria-label', (on ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + button.dataset.favTitle);
}

export function refreshFavorites() {
  const ids = readFavorites();
  document.querySelectorAll('[data-fav-id]').forEach(button => paintFavorite(button, ids));
  document.querySelectorAll('[data-fav-count]').forEach(node => { node.textContent = ids.length; node.hidden = !ids.length; });
  dispatchEvent(new CustomEvent('favorites:change'));
}
addEventListener('storage', event => { if (event.key === FAV_KEY) refreshFavorites(); });

/** Fait d’un bouton existant (ou d’un nouveau) un interrupteur de favori pour `item`. */
export function favoriteButton(item, button = h('button', {type: 'button', class: 'fav-btn', html: icon('heart')})) {
  button.dataset.favId = item.id;
  button.dataset.favTitle = item.title;
  button.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    const added = favorites.toggle(item.id);
    button.classList.remove('pop');
    if (added) { void button.offsetWidth; button.classList.add('pop'); }
    toast(added ? 'Ajouté aux favoris' : 'Retiré des favoris');
  });
  paintFavorite(button, readFavorites());
  return button;
}

/* ---------- Cartes produit ---------- */

export function productCard(item) {
  const info = categoryInfo(item.category);
  return h('article', {class: 'p-card'},
    h('a', {class: 'p-card__link', href: productUrl(item.id)},
      h('div', {class: 'p-card__media'}, photo(item.cover),
        h('span', {class: 'p-card__badge', text: gradeLabel(item)})),
      h('div', {class: 'p-card__body'},
        h('h3', {class: 'p-card__title', text: item.title}),
        h('p', {class: 'p-card__meta', text: info ? info.short : item.category}),
        h('p', {class: 'p-card__price', text: money(item.price_xof)}))),
    favoriteButton(item));
}

export function skeletonCard() {
  return h('div', {class: 'p-card p-card--skel', 'aria-hidden': 'true'},
    h('div', {class: 'p-card__media skel'}),
    h('div', {class: 'p-card__body'}, h('div', {class: 'skel skel-line'}), h('div', {class: 'skel skel-line skel-line--short'})));
}

/* ---------- Animations légères ---------- */

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calm) document.documentElement.classList.add('anim');

// Fait apparaître en douceur les blocs marqués data-reveal quand ils arrivent à l'écran
// (ou qu'on les a déjà dépassés, par exemple après un défilement rapide).
let pending = [], ticking = false;
function checkReveal() {
  ticking = false;
  const limit = innerHeight * .92;
  pending = pending.filter(n => {
    if (n.getClientRects().length && n.getBoundingClientRect().top < limit) { n.classList.add('is-in'); return false; }
    return true;
  });
}
const queueReveal = () => { if (!ticking) { ticking = true; requestAnimationFrame(checkReveal); } };
export function reveal(root = document) {
  const nodes = [...root.querySelectorAll('[data-reveal]:not(.is-in)')];
  if (calm) { nodes.forEach(n => n.classList.add('is-in')); return; }
  if (!pending.length && nodes.length) {
    addEventListener('scroll', queueReveal, {passive: true});
    addEventListener('resize', queueReveal);
    addEventListener('hashchange', () => setTimeout(queueReveal, 50));
  }
  pending.push(...nodes);
  queueReveal();
}

// Numérote les cartes d'une liste pour les faire entrer l'une après l'autre.
export function stagger(list) {
  [...list.children].forEach((el, i) => el.style.setProperty('--i', Math.min(i, 9)));
}

// Charge le sceau 3D (Three.js) seulement quand un sceau approche de l'écran.
export function seals() {
  const nodes = [...document.querySelectorAll('[data-seal]')];
  if (!nodes.length || !('IntersectionObserver' in window)) return;
  const watch = new IntersectionObserver(entries => {
    const near = entries.filter(e => e.isIntersecting).map(e => e.target);
    if (!near.length) return;
    near.forEach(n => watch.unobserve(n));
    import('./seal3d.js').then(m => near.forEach(m.mountSeal)).catch(() => {});
  }, {rootMargin: '300px 0px'});
  nodes.forEach(n => watch.observe(n));
}

// Charge l'animation « Chine → Burkina Faso » quand elle approche de l'écran.
export function routes() {
  const nodes = [...document.querySelectorAll('[data-route]')];
  if (!nodes.length || !('IntersectionObserver' in window)) return;
  const watch = new IntersectionObserver(entries => {
    const near = entries.filter(e => e.isIntersecting).map(e => e.target);
    if (!near.length) return;
    near.forEach(n => watch.unobserve(n));
    import('./route.js').then(m => near.forEach(m.mountRoute)).catch(() => {});
  }, {rootMargin: '300px 0px'});
  nodes.forEach(n => watch.observe(n));
}
