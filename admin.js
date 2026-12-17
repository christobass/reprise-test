import {config} from './config.js';
import {backend} from './api.js';
import {estimate} from './price.js';
import {fillInspectionEditor,readInspectionEditor} from './inspection.js';
const $=id=>document.getElementById(id), form=$('product'), settingsForm=$('settings');
let api, settings, items=[], selected, dirty=false, fetching=false, photoGeneration=0;
let sourceFilter='all';
const money=value=>Number(value).toLocaleString('fr-FR')+' FCFA';
function status(message,error=false){$('status').textContent=message;$('status').classList.toggle('error',error)}
function authState(active){$('login').hidden=active;$('workspace').hidden=!active;$('logout').hidden=!active}
async function catalogue(){
  if(fetching)return;
  fetching=true;
  try{
    items=await api.rpc('reprise_admin_catalogue');
    $('inbox').replaceChildren();
    const visible=items.filter(d=>sourceFilter==='all'||(d.source||'aihuishou')===sourceFilter);
    if(!visible.length){$('inbox').textContent='Aucune fiche pour cette source.';if(!dirty){selected=null;$('editor').hidden=true}return}
    for(const draft of visible){
      const item=document.createElement('button');
      const state=draft.online?(draft.reviewed_revision===draft.revision?'En ligne':'En ligne · révision à vérifier'):'Brouillon';
      item.textContent=(draft.source==='1688'?'1688':'Occasion')+' · '+draft.title+' · '+state;
      item.setAttribute('aria-current',String(draft.ref===selected?.ref));
      item.onclick=()=>{if(!dirty||confirm('Abandonner les modifications saisies sur cette fiche ?'))openDraft(draft)};
      $('inbox').append(item);
    }
    if (!dirty) {
      const current=visible.find(d=>d.ref===selected?.ref)||visible[0];
      if(current.ref!==selected?.ref||current.revision!==selected?.revision)openDraft(current);
    }
  }finally{fetching=false}
}
function openDraft(d){
  selected=d;dirty=false;
  $('editor').hidden=false;$('ref').textContent=d.title;
  $('supplier').textContent='Prix fournisseur relevé · '+Number(d.supplier_price_cny).toLocaleString('fr-FR')+' CNY';
  $('source').href=d.source_url;$('hide').hidden=!d.online;
  $('source-details').hidden=d.source!=='1688';$('source-data').textContent=JSON.stringify(d.source_details||{},null,2);
  const fields={title:d.title,description:d.description,category:d.category||'Autres',actual:d.actual_price_cny??d.supplier_price_cny,shipping:d.shipping,
    weight:d.weight_kg,volume:d.volume_m3,override:d.requested_price_xof};
  for(const [name,value] of Object.entries(fields))form.elements[name].value=value??'';
  fillInspectionEditor($('inspection-editor'),d.inspection||{});
  $('notes').replaceChildren(...d.notes.filter(n=>typeof n==='string').map(n=>{const li=document.createElement('li');li.textContent=n;return li}));
  $('photos').replaceChildren();const generation=++photoGeneration;
  api.sign(d.photos,true).then(urls=>{
    if (generation!==photoGeneration)return;
    urls.forEach((url,i)=>{if(!url)return;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';const im=new Image();im.src=url;im.alt='Photo '+(i+1);a.append(im);$('photos').append(a)});
  }).catch(e=>status(e.message,true));
  calculate();
}
function calculate(){
  const v=form.elements;
  const result=estimate(settings,v.actual.value,v.shipping.value,v.weight.value,v.volume.value,Number(v.override.value));
  $('calculation').textContent=result?'Coût '+money(result.cost)+' · Transport '+money(result.freight)+' · Prix conseillé '+money(result.suggested)+' · Marge '+money(result.margin):
    'Saisissez le taux de change et le poids ou volume facturé pour calculer le prix en FCFA.';
}
async function load(){
  const rows=await api.req('/rest/v1/reprise_settings?select=*');
  if(!rows.length)throw Error('Ce compte n’a pas accès aux réglages Reprise.');
  settings=rows[0];
  for(const el of settingsForm.elements)if(el.name)el.value=settings[el.name]??'';
  authState(true);await catalogue();
}
async function handle(action){try{await action()}catch(e){status(e.message,true)}}
form.oninput=()=>{dirty=true;calculate()};
form.onsubmit=e=>{e.preventDefault();handle(()=>review(e.submitter.value))};
$('hide').onclick=()=>{if(confirm('Retirer cette fiche de la boutique ?'))handle(()=>review('unpublish'))};
async function review(action){
  const v=form.elements;
  const num=name=>v[name].value===''?null:Number(v[name].value);
  const buttons=[...form.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  try{
    const previous=selected;
    await api.rpc('reprise_review_inspected',{p_ref:previous.ref,p_revision:previous.revision,p_title:v.title.value.trim(),
      p_description:v.description.value.trim(),p_actual_price:num('actual'),p_shipping:v.shipping.value,p_weight:num('weight'),
      p_volume:num('volume'),p_public_price:num('override'),p_action:action,p_category:v.category.value,p_specs:readInspectionEditor(form)});
    dirty=false;await catalogue();status({publish:'Produit publié dans la boutique.',save:'Brouillon enregistré.',unpublish:'Produit retiré de la boutique.'}[action]);
  }finally{buttons.forEach(b=>b.disabled=false)}
}
settingsForm.onsubmit=e=>{
  e.preventDefault();handle(async()=>{
    const values=Object.fromEntries([...new FormData(settingsForm)].map(([k,v])=>[k,Number(v)]));
    await api.req('/rest/v1/reprise_settings?id=eq.true',{method:'PATCH',body:JSON.stringify(values)});
    Object.assign(settings,values);if(selected)calculate();status('Tarifs enregistrés.');
  });
};
$('reload').onclick=()=>handle(catalogue);
$('source-filter').onchange=e=>{if(dirty&&!confirm('Abandonner les modifications de cette fiche ?')){e.target.value=sourceFilter;return}dirty=false;sourceFilter=e.target.value;handle(catalogue)};
$('login').onsubmit=e=>{
  e.preventDefault();
  const email=e.currentTarget.elements.email.value.trim();
  handle(async()=>{await api.sendLink(email,location.origin+location.pathname);status('Ouvrez le lien reçu par e-mail.');});
};
$('logout').onclick=()=>{api.logout();location.reload()};
const fragment=new URLSearchParams(location.hash.slice(1));
const hasAuthResult=fragment.has('access_token')||fragment.has('error');
if(hasAuthResult)history.replaceState(null,'',location.pathname+location.search);
handle(async()=>{
  api=backend(config,sessionStorage);
  if(hasAuthResult)await api.acceptLink(fragment);
  if(api.hasSession())await load();
});
setInterval(()=>{if(api?.hasSession()&&!document.hidden&&!$('workspace').hidden)handle(catalogue)},6000);
