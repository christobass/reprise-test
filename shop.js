import {config} from './config.js';
import {backend} from './api.js';
const $=id=>document.getElementById(id);
const money=n=>Number(n).toLocaleString('fr-FR')+' FCFA';
const categories=['Tous les produits','Smartphones','Montres connectées','Tablettes','Cartes graphiques','Ordinateurs portables','Caméras et appareils vidéo'];
const categoryOf=item=>{const text=(item.title+' '+(item.description||'')).toLowerCase();if(/montre|watch|bracelet/.test(text))return 'Montres connectées';if(/tablette|ipad|tablet/.test(text))return 'Tablettes';if(/carte graphique|gpu|geforce|radeon|rtx|gtx/.test(text))return 'Cartes graphiques';if(/ordinateur portable|laptop|macbook|thinkpad|notebook|pc portable/.test(text))return 'Ordinateurs portables';if(/caméra|camera|caméscope|camescope|appareil photo|video|vidéo|gopro/.test(text))return 'Caméras et appareils vidéo';return 'Smartphones'};
let current, position=0;
function drawPhoto(){
  $('full').src=current.images[position];
  $('full').alt=current.title+' · photo '+(position+1);
  $('count').textContent=(position+1)+' / '+current.images.length;
}
function turn(by){position=(position+by+current.images.length)%current.images.length;drawPhoto()}
$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);$('close').onclick=()=>$('gallery').close();
$('gallery').onkeydown=e=>{if(e.key==='ArrowRight')turn(1);if(e.key==='ArrowLeft')turn(-1)};
async function show(){
  const api=backend(config,sessionStorage);
  const items=await api.req('/rest/v1/reprise_products?select=id,title,description,price_xof,photos,published_at&order=published_at.desc&limit=100',{},false);
  items.forEach(item=>item.category=categoryOf(item));
  const nav=$('categories');categories.forEach((name,index)=>{const button=document.createElement('button');button.type='button';button.textContent=name;button.className=index?'':'active';button.onclick=()=>{nav.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===button));document.querySelectorAll('.card').forEach(card=>card.hidden=name!=='Tous les produits'&&card.dataset.category!==name);};nav.append(button)});
  $('status').textContent=items.length ? items.length+' produit(s)' : 'Les premiers produits seront affichés ici après validation.';
  for (const item of items){
    const card=document.createElement('article');card.className='card';card.dataset.category=item.category;
    const heading=document.createElement('h2');heading.textContent=item.title;
    const desc=document.createElement('p');desc.textContent=item.description;
    const price=document.createElement('strong');price.textContent=money(item.price_xof);
    const picture=document.createElement('a');picture.className='card-media';picture.href='product.html?id='+encodeURIComponent(item.id);picture.setAttribute('aria-label','Voir le détail de '+item.title);
    const more=document.createElement('span');more.className='card-link';more.textContent='Voir la fiche complète';
    const category=document.createElement('small');category.className='category-label';category.textContent=item.category;
    [heading,desc,price,category].forEach(el=>{el.addEventListener('click',()=>picture.click());el.classList.add('clickable')});
    card.append(picture,heading,desc,price,category,more);$('catalogue').append(card);
    api.sign(item.photos.slice(0,1),false).then(([src])=>{
      if (!src)return;
      const image=new Image();image.alt='';image.loading='lazy';image.src=src;picture.replaceChildren(image);
    }).catch(()=>{});
  }
}
show().catch(e=>{$('status').textContent=e.message;$('status').classList.add('error')});
