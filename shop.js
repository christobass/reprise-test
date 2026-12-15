import {config} from './config.js';
import {backend} from './api.js';
const $=id=>document.getElementById(id);
const money=n=>Number(n).toLocaleString('fr-FR')+' FCFA';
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
  $('status').textContent=items.length ? items.length+' produit(s)' : 'Les premiers produits seront affichés ici après validation.';
  for (const item of items){
    const card=document.createElement('article');card.className='card';
    const heading=document.createElement('h2');heading.textContent=item.title;
    const desc=document.createElement('p');desc.textContent=item.description;
    const price=document.createElement('strong');price.textContent=money(item.price_xof);
    const picture=document.createElement('button');picture.textContent='Voir les photos';picture.setAttribute('aria-label','Voir les photos de '+item.title);
    picture.onclick=async()=>{
      picture.disabled=true;
      try{
        const images=(await api.sign(item.photos,false)).filter(Boolean);
        if (!images.length)throw Error('Photos indisponibles.');
        current={...item,images};position=0;$('galleryTitle').textContent=item.title;drawPhoto();$('gallery').showModal();
      }catch(e){$('status').textContent=e.message}finally{picture.disabled=false}
    };
    card.append(picture,heading,desc,price);$('catalogue').append(card);
    api.sign(item.photos.slice(0,1),false).then(([src])=>{
      if (!src)return;
      const image=new Image();image.alt='';image.loading='lazy';image.src=src;picture.replaceChildren(image);
    }).catch(()=>{});
  }
}
show().catch(e=>{$('status').textContent=e.message;$('status').classList.add('error')});
