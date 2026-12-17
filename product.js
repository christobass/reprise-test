import {
  connect, fetchProducts, split, signCovers, categoryOf, categoryInfo, money, whatsapp,
  icon, hydrateIcons, h, photo, productCard, favoriteButton, refreshFavorites, setupWhatsappLinks, toast,
  stagger, seals, routes, reveal
} from './common.js';
import {renderInspection, gradeLabel, renderGradeGuide} from './inspection.js';

hydrateIcons();
setupWhatsappLinks();
refreshFavorites();

const $ = id => document.getElementById(id);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const id = new URLSearchParams(location.search).get('id');

// Retour : revient à la page précédente du site si elle existe, sinon ouvre la boutique.
$('back').addEventListener('click', event => {
  try {
    if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
      event.preventDefault();
      history.back();
    }
  } catch { /* référent illisible : on suit le lien */ }
});

async function run() {
  if (!id) throw Object.assign(Error('Aucun produit n’est indiqué dans le lien.'), {title: 'Produit introuvable'});
  const api = connect();
  const [item] = await fetchProducts(api, '&id=eq.' + encodeURIComponent(id));
  if (!item) throw Object.assign(Error('Ce produit n’est plus disponible ou a été retiré de la boutique.'), {title: 'Produit introuvable'});
  const images = (await api.sign(item.photos, false)).filter(Boolean);
  if (!images.length) throw Object.assign(Error('Les photos de ce produit sont momentanément indisponibles.'), {title: 'Photos indisponibles'});
  render(item, images);
  related(api, item).catch(() => {});
}

function render(item, images) {
  const info = categoryInfo(item.category);
  const price = money(item.price_xof);
  document.title = item.title + ' · Reprise';
  $('category').innerHTML = icon(info ? info.icon : 'tag');
  $('category').append(item.category);
  $('title').textContent = item.title;
  $('product-grade').textContent = gradeLabel(item);
  renderGradeGuide($('grade-guide-list'), item);
  $('grade-guide').hidden = false;
  countUp($('price'), item.price_xof);
  $('description').textContent = item.description || 'Produit d’occasion sélectionné avec soin.';
  renderInspection($('inspection-data'), item.inspection || {});
  $('inspection-section').hidden = !$('inspection-data').children.length;

  const link = location.href;
  $('ask').href = whatsapp('Bonjour, je suis intéressé(e) par le produit « ' + item.title + ' » (' + price + '). Pouvez-vous me renseigner ?\n' + link);
  const parts = split(item.price_xof);
  $('pay-now').textContent = money(parts.now);
  $('pay-later').textContent = money(parts.later);
  $('order').href = whatsapp('Bonjour, je souhaite commander « ' + item.title + ' » au prix de ' + price + '.\n'
    + 'Paiement : 75 % à la commande (' + money(parts.now) + '), 25 % à la réception (' + money(parts.later) + ').\n'
    + 'Est-il toujours disponible ?\n' + link);

  const fav = $('fav');
  fav.disabled = false;
  favoriteButton(item, fav);

  $('share').addEventListener('click', async () => {
    if (navigator.share) {
      try { await navigator.share({title: item.title + ' · Reprise', text: item.title + ' · ' + price, url: link}); } catch { /* partage annulé */ }
      return;
    }
    try { await navigator.clipboard.writeText(link); toast('Lien copié'); }
    catch { toast('Copiez le lien depuis la barre d’adresse'); }
  });

  gallery(images, item.title);
  $('loading').hidden = true;
  $('status').textContent = 'Fiche chargée : ' + item.title;
  $('product').hidden = false;
  stagger(document.querySelector('.info'));
  stagger($('thumbs'));
  seals();
  routes();
  reveal();
}

// Le prix défile rapidement jusqu'à sa valeur (affiché directement si moins d'animations).
function countUp(node, value) {
  const n = Number(value) || 0;
  node.textContent = money(n);
  if (reduceMotion || n < 1000) return;
  const start = performance.now(), duration = 900;
  const step = now => {
    const k = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - k, 3);
    node.textContent = money(k < 1 ? Math.round(n * eased / 500) * 500 : n);
    if (k < 1) requestAnimationFrame(step);
    else node.classList.add('is-done');
  };
  requestAnimationFrame(step);
}

/* ---------- Galerie ---------- */

function gallery(images, title) {
  const track = $('track');
  const dots = $('dots');
  const thumbs = $('thumbs');
  const total = images.length;
  let index = 0;

  track.append(...images.map((src, i) => h('button', {
    type: 'button', class: 'gallery__slide',
    'aria-label': 'Agrandir la photo ' + (i + 1) + ' sur ' + total,
    onclick: () => openViewer(i)
  }, photo(src, i ? '' : title, i < 2))));

  if (total > 1 && total <= 10) dots.append(...images.map(() => h('span')));
  if (total > 1) {
    thumbs.append(...images.map((src, i) => h('button', {
      type: 'button', class: 'thumb', 'aria-label': 'Photo ' + (i + 1),
      onclick: () => goTo(i)
    }, photo(src))));
  } else thumbs.hidden = true;
  $('count').hidden = total < 2;

  const goTo = (i, smooth = true) => track.scrollTo({left: i * track.clientWidth, behavior: smooth && !reduceMotion ? 'smooth' : 'auto'});
  const paint = () => {
    $('count').textContent = (index + 1) + ' / ' + total;
    [...dots.children].forEach((dot, i) => dot.classList.toggle('on', i === index));
    [...thumbs.children].forEach((thumb, i) => thumb.setAttribute('aria-current', String(i === index)));
    const active = thumbs.children[index];
    if (active && thumbs.scrollWidth > thumbs.clientWidth) {
      thumbs.scrollTo({left: active.offsetLeft - (thumbs.clientWidth - active.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth'});
    }
  };
  let frame;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const next = Math.round(track.scrollLeft / track.clientWidth);
      if (next !== index && next >= 0 && next < total) { index = next; paint(); }
    });
  }, {passive: true});
  addEventListener('resize', () => goTo(index, false));
  $('stage').addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); goTo(Math.min(total - 1, index + 1)); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); goTo(Math.max(0, index - 1)); }
  });
  $('zoom').addEventListener('click', () => openViewer(index));
  paint();

  /* Visionneuse plein écran */
  const viewer = $('viewer');
  const viewerTrack = $('viewer-track');
  let shown = 0;
  const showCount = () => { $('viewer-count').textContent = (shown + 1) + ' / ' + total; };
  const viewTo = (i, smooth = true) => viewerTrack.scrollTo({left: i * viewerTrack.clientWidth, behavior: smooth && !reduceMotion ? 'smooth' : 'auto'});

  function openViewer(start) {
    if (!viewerTrack.children.length) {
      viewerTrack.append(...images.map((src, i) => h('img', {src, alt: title + ' · photo ' + (i + 1) + ' sur ' + total, decoding: 'async'})));
    }
    shown = start;
    viewer.showModal();
    viewTo(start, false);
    showCount();
  }
  viewerTrack.addEventListener('scroll', () => {
    const next = Math.round(viewerTrack.scrollLeft / viewerTrack.clientWidth);
    if (next !== shown && next >= 0 && next < total) { shown = next; showCount(); }
  }, {passive: true});
  $('viewer-close').addEventListener('click', () => viewer.close());
  $('viewer-prev').addEventListener('click', () => viewTo(Math.max(0, shown - 1)));
  $('viewer-next').addEventListener('click', () => viewTo(Math.min(total - 1, shown + 1)));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') viewTo(Math.min(total - 1, shown + 1));
    if (event.key === 'ArrowLeft') viewTo(Math.max(0, shown - 1));
  });
  viewer.addEventListener('close', () => { index = shown; goTo(shown, false); paint(); });
}

/* ---------- Suggestions ---------- */

async function related(api, item) {
  const others = await fetchProducts(api, '&limit=24&id=neq.' + encodeURIComponent(item.id));
  others.sort((a, b) => (b.category === item.category) - (a.category === item.category));
  const list = others.slice(0, 10);
  if (!list.length) return;
  await signCovers(api, list);
  $('related').append(...list.map(productCard));
  stagger($('related'));
  $('related-section').hidden = false;
}

run().catch(error => {
  $('loading').hidden = true;
  $('error-title').textContent = error.title || 'Chargement impossible';
  $('error-text').textContent = error.message || 'Vérifiez votre connexion puis réessayez.';
  $('status').textContent = $('error-title').textContent;
  $('error').hidden = false;
  document.querySelector('.appbar__end').hidden = true;
});
