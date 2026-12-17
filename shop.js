import {
  connect, fetchProducts, signCovers, CATEGORIES, categoryInfo, money, productUrl, fold, plural,
  icon, hydrateIcons, h, photo, productCard, skeletonCard, favorites, refreshFavorites, setupWhatsappLinks,
  reveal, stagger, seals, routes
} from './common.js';
import {gradeLabel} from './inspection.js';

hydrateIcons();
setupWhatsappLinks();
reveal();
seals();
routes();

const $ = id => document.getElementById(id);
const SORTS = {recent: 'Plus récents', asc: 'Prix croissant', desc: 'Prix décroissant'};
const VIEWS = ['accueil', 'boutique', 'favoris'];
const state = {items: [], ready: false, error: null, view: '', cat: '', q: '', sort: 'recent'};

/* ---------- Navigation par ancre (#accueil, #boutique?cat=…&q=…, #favoris) ---------- */

function shopHash({cat = '', q = ''} = {}) {
  const params = new URLSearchParams();
  if (cat) params.set('cat', cat);
  if (q) params.set('q', q);
  const query = params.toString();
  return '#boutique' + (query ? '?' + query : '');
}

function readHash() {
  const [name, query = ''] = location.hash.slice(1).split('?');
  return {view: VIEWS.includes(name) ? name : 'accueil', params: new URLSearchParams(query)};
}

function route() {
  const {view, params} = readHash();
  const changed = view !== state.view;
  state.view = view;
  document.body.dataset.view = view;
  document.querySelectorAll('.view').forEach(section => { section.hidden = section.dataset.view !== view; });
  document.querySelectorAll('[data-nav]').forEach(link => {
    if (link.dataset.nav === view) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });

  if (view === 'boutique') {
    const cat = params.get('cat') || '';
    state.cat = categoryInfo(cat) ? cat : '';
    state.q = params.get('q') || '';
    $('shop-q').value = state.q;
    setSearchOpen(Boolean(state.q));
    renderShop();
  }
  if (view === 'favoris') renderFavorites();
  if (view === 'accueil') updateDots();

  document.title = view === 'boutique' ? (state.cat || 'Boutique') + ' · Reprise'
    : view === 'favoris' ? 'Favoris · Reprise' : 'Reprise · Boutique';
  if (changed) scrollTo(0, 0);
}
addEventListener('hashchange', route);

/** Met à jour l’adresse sans ajouter d’entrée dans l’historique (filtres de la boutique). */
const keepShopHash = () => history.replaceState(null, '', shopHash({cat: state.cat, q: state.q.trim()}));

/* ---------- Accueil ---------- */

$('home-cats').append(...[{name: '', short: 'Tout voir', icon: 'grid'}, ...CATEGORIES].map((c, i) =>
  h('a', {class: 'cat' + (i ? '' : ' cat--main'), href: shopHash({cat: c.name})},
    h('span', {class: 'cat__tile', html: icon(c.icon)}),
    h('span', {text: c.short}))));

$('home-search').addEventListener('submit', event => {
  event.preventDefault();
  const input = event.target.elements.q;
  const q = input.value.trim();
  input.blur();
  location.hash = shopHash({q});
  input.value = '';
});
$('home-filters').addEventListener('click', () => {
  location.hash = '#boutique';
  requestAnimationFrame(() => $('sort-sheet').showModal());
});

function featureCard(item, dark) {
  const info = categoryInfo(item.category);
  return h('a', {class: 'feature' + (dark ? ' feature--dark' : ''), href: productUrl(item.id)},
    h('div', {class: 'feature__text'},
      h('span', {class: 'feature__kicker', text: info ? info.short : item.category}),
      h('h3', {class: 'feature__title', text: item.title}),
      h('span', {class: 'feature__grade', text: gradeLabel(item)}),
      h('span', {class: 'feature__price', text: money(item.price_xof)}),
      h('span', {class: 'round-btn', html: icon('arrow')})),
    h('div', {class: 'feature__media'}, photo(item.cover)));
}

function renderHome() {
  const featured = $('featured');
  if (!state.ready) {
    featured.replaceChildren(...(state.error ? [] : [0, 1].map(() => h('div', {class: 'feature skel', 'aria-hidden': 'true'}))));
    $('news').replaceChildren();
    $('news-section').hidden = true;
    updateDots();
    return;
  }
  const top = state.items.slice(0, 3);
  featured.replaceChildren(...(top.length ? top.map((item, i) => featureCard(item, i % 2 === 1)) : [
    h('div', {class: 'feature feature--empty'}, h('div', {class: 'feature__text'},
      h('h3', {class: 'feature__title', text: 'Les premiers produits arrivent bientôt'}),
      h('p', {text: 'Ils seront affichés ici après validation.'})))
  ]));
  const news = state.items.slice(3, 13);
  $('news').replaceChildren(...news.map(productCard));
  stagger($('featured'));
  stagger($('news'));
  $('news-section').hidden = !news.length;
  updateDots();
}

function updateDots() {
  const track = $('featured');
  const dots = $('featured-dots');
  const cards = [...track.children].filter(card => !card.classList.contains('skel'));
  const scrollable = track.scrollWidth > track.clientWidth + 4;
  dots.hidden = cards.length < 2 || !scrollable;
  if (dots.hidden) return;
  if (dots.children.length !== cards.length) dots.replaceChildren(...cards.map(() => h('span')));
  const step = cards[1].offsetLeft - cards[0].offsetLeft;
  let index = Math.round(track.scrollLeft / step);
  if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) index = cards.length - 1;
  [...dots.children].forEach((dot, i) => dot.classList.toggle('on', i === index));
}
let dotsFrame;
const queueDots = () => { cancelAnimationFrame(dotsFrame); dotsFrame = requestAnimationFrame(updateDots); };
$('featured').addEventListener('scroll', queueDots, {passive: true});
addEventListener('resize', queueDots);

/* ---------- Boutique ---------- */

const chips = [{name: '', short: 'Tout'}, ...CATEGORIES].map(c => h('button', {
  type: 'button', class: 'chip', text: c.short,
  onclick: event => {
    state.cat = c.name;
    keepShopHash();
    renderShop();
    event.currentTarget.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'smooth'});
  }
}));
chips.forEach((chip, i) => { chip.dataset.cat = i ? CATEGORIES[i - 1].name : ''; });
$('chips').append(...chips);

function setSearchOpen(open) {
  $('shop-search').hidden = !open;
  $('search-toggle').setAttribute('aria-expanded', String(open));
}
$('search-toggle').addEventListener('click', () => {
  const open = $('shop-search').hidden;
  setSearchOpen(open);
  if (open) $('shop-q').focus();
  else if (state.q) { state.q = ''; $('shop-q').value = ''; keepShopHash(); renderShop(); }
});
$('shop-search').addEventListener('submit', event => { event.preventDefault(); $('shop-q').blur(); });
let typing;
$('shop-q').addEventListener('input', () => {
  clearTimeout(typing);
  typing = setTimeout(() => { state.q = $('shop-q').value; keepShopHash(); renderShop(); }, 140);
});
$('shop-clear').addEventListener('click', () => {
  state.q = ''; $('shop-q').value = ''; $('shop-q').focus(); keepShopHash(); renderShop();
});
$('shop-reset').addEventListener('click', () => {
  state.cat = ''; state.q = ''; $('shop-q').value = ''; setSearchOpen(false); keepShopHash(); renderShop();
});

const sheet = $('sort-sheet');
$('sort-open').addEventListener('click', () => sheet.showModal());
$('sort-label').addEventListener('click', () => sheet.showModal());
sheet.addEventListener('click', event => { if (event.target === sheet) sheet.close(); });
sheet.addEventListener('change', event => {
  state.sort = event.target.value;
  renderShop();
  setTimeout(() => sheet.close(), 160);
});

function matches() {
  const words = fold(state.q).split(/\s+/).filter(Boolean);
  const list = state.items.filter(item => (!state.cat || item.category === state.cat) && words.every(w => item.search.includes(w)));
  if (state.sort === 'asc') list.sort((a, b) => a.price_xof - b.price_xof);
  if (state.sort === 'desc') list.sort((a, b) => b.price_xof - a.price_xof);
  return list;
}

const shopCards = new Map();
const cardOf = (cache, item) => {
  if (!cache.has(item.id)) cache.set(item.id, productCard(item));
  return cache.get(item.id);
};

function renderShop() {
  $('shop-title').textContent = state.cat || (state.q.trim() ? 'Recherche' : 'Boutique');
  chips.forEach(chip => chip.setAttribute('aria-pressed', String(chip.dataset.cat === state.cat)));
  $('shop-clear').hidden = !state.q;
  $('sort-label').lastElementChild.textContent = SORTS[state.sort];
  if (!state.ready) {
    $('result-count').textContent = state.error ? '' : 'Chargement du catalogue…';
    $('grid').replaceChildren(...(state.error ? [] : Array.from({length: 6}, skeletonCard)));
    $('shop-empty').hidden = true;
    return;
  }
  const list = matches();
  const q = state.q.trim();
  $('result-count').textContent = q ? plural(list.length, 'résultat') + ' pour « ' + q + ' »' : plural(list.length, 'produit');
  $('grid').replaceChildren(...list.map(item => cardOf(shopCards, item)));
  stagger($('grid'));
  $('shop-empty').hidden = list.length > 0;
  if (!list.length) {
    const nothing = !state.items.length;
    $('shop-empty-title').textContent = nothing ? 'Le catalogue se prépare' : 'Aucun produit trouvé';
    $('shop-empty-text').textContent = nothing ? 'Les premiers produits seront affichés ici après validation.' : 'Essayez une autre catégorie ou un autre mot-clé.';
    $('shop-reset').hidden = nothing;
  }
}

/* ---------- Favoris ---------- */

const favoriteCards = new Map();
function renderFavorites() {
  if (!state.ready) {
    $('fav-count').textContent = state.error ? '' : 'Chargement…';
    $('fav-grid').replaceChildren(...(state.error ? [] : Array.from({length: 2}, skeletonCard)));
    $('fav-empty').hidden = true;
    return;
  }
  const list = favorites.ids().map(id => state.items.find(item => item.id === id)).filter(Boolean);
  $('fav-count').textContent = list.length ? plural(list.length, 'produit') + ' enregistré' + (list.length > 1 ? 's' : '') + ' sur cet appareil' : '';
  $('fav-grid').replaceChildren(...list.map(item => cardOf(favoriteCards, item)));
  stagger($('fav-grid'));
  $('fav-empty').hidden = list.length > 0;
}
addEventListener('favorites:change', () => { if (state.view === 'favoris') renderFavorites(); });

/* ---------- Chargement ---------- */

async function load() {
  state.ready = false;
  state.error = null;
  $('alert').hidden = true;
  renderHome();
  route();
  try {
    const api = connect();
    const items = await fetchProducts(api);
    await signCovers(api, items);
    state.items = items;
    state.ready = true;
    // Catalogue complet (moins de 100 fiches) : on peut oublier les favoris retirés de la vente.
    if (items.length < 100) favorites.retain(new Set(items.map(item => item.id)));
  } catch (error) {
    state.error = error;
    $('alert-text').textContent = 'Impossible de charger le catalogue. ' + (error.message || '');
    $('alert').hidden = false;
  }
  renderHome();
  route();
}
$('retry').addEventListener('click', load);

refreshFavorites();
load();
