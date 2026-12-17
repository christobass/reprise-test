export const inspectionGroups = [
  {label:'État et contrôle', fields:[
    ['appearance_grade','Grade esthétique'],['function_grade','Grade fonctionnel'],
    ['impacts','Chocs'],['screen_repair','Réparation écran'],['battery_repair','Réparation batterie'],
    ['check_summary','Compteurs du rapport'],['functional_checks','Tests fonctionnels']]},
  {label:'Batterie et configuration', fields:[
    ['battery_health','Santé de la batterie'],['memory','Mémoire et stockage']]},
  {label:'Origine et garantie', fields:[
    ['purchase_channel','Version / canal d’achat'],['activation_date','Date d’activation'],
    ['warranty','Garantie constructeur'],['source_type','Source de l’annonce']]}
];

// Le score esthétique du fournisseur est présenté sur 100. Il est distinct de la santé de la batterie.
export function appearanceScore(item) {
  const value = String(item?.inspection?.appearance_grade ?? '').trim();
  if (!/^\d{1,3}$/.test(value)) return null;
  const score = Number(value);
  return score >= 0 && score <= 100 ? score : null;
}

export function gradeLabel(item) {
  const score = appearanceScore(item);
  return score === null ? 'Grade non renseigné' : 'Grade esthétique ' + score + ' %';
}

// Repères descriptifs Reprise, à adapter aux critères du fournisseur.
export const gradeBands = [
  [70, 74, 'État marqué', 'Rayures et traces d’usage visibles sur plusieurs parties de la coque.'],
  [75, 79, 'Bon état', 'Traces d’usage visibles, avec de possibles rayures ou petits chocs sur la coque.'],
  [80, 84, 'Bon état esthétique', 'Quelques rayures ou marques visibles à l’examen de l’appareil.'],
  [85, 89, 'Très bon état', 'Traces légères d’utilisation, généralement localisées sur la coque.'],
  [90, 94, 'Excellent état', 'Peu de traces visibles, surtout sous une lumière directe.'],
  [95, 99, 'Quasi neuf', 'Très légères traces possibles, difficiles à remarquer à distance normale.'],
  [100, 100, 'Aspect impeccable', 'Aucune trace visible selon le score indiqué. Ce grade ne garantit pas un appareil neuf.']
];

export function renderGradeGuide(container, item) {
  const score = appearanceScore(item);
  container.replaceChildren();
  for (const [min, max, label, description] of gradeBands) {
    const row = document.createElement('li');
    row.className = 'grade-guide__row';
    const current = score !== null && score >= min && score <= max;
    if (current) row.classList.add('is-current');
    const range = document.createElement('span');
    range.className = 'grade-guide__range';
    range.textContent = min === max ? min + ' %' : min + '–' + max + ' %';
    const detail = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = label + (current ? ' · Ce produit' : '');
    const text = document.createElement('p');
    text.textContent = description;
    detail.append(title, text);
    row.append(range, detail);
    container.append(row);
  }
}

export function fillInspectionEditor(container, data={}) {
  container.replaceChildren();
  for(const group of inspectionGroups) {
    const heading=document.createElement('h3');heading.textContent=group.label;container.append(heading);
    for(const [key,label] of group.fields) {
      const row=document.createElement('label');row.textContent=label;
      const input=document.createElement(key==='functional_checks'?'textarea':'input');
      input.name='inspection_'+key;input.maxLength=key==='functional_checks'?2000:200;
      input.value=typeof data[key]==='string'?data[key]:'';
      if(key==='appearance_grade')input.pattern='[0-9]{2,3}';
      if(key==='function_grade')input.pattern='[A-E]';
      row.append(input);container.append(row);
    }
  }
}
export function readInspectionEditor(form) {
  const result={};
  for(const group of inspectionGroups)for(const [key] of group.fields){
    const value=form.elements['inspection_'+key]?.value.trim();
    if(value)result[key]=value;
  }
  return result;
}
export function renderInspection(container, data={}) {
  container.replaceChildren();
  for(const group of inspectionGroups) {
    const rows=group.fields.filter(([key])=>typeof data[key]==='string'&&data[key]);
    if(!rows.length)continue;
    const section=document.createElement('div'),heading=document.createElement('h3'),list=document.createElement('dl');
    heading.textContent=group.label;section.append(heading,list);
    for(const [key,label] of rows){
      const term=document.createElement('dt'),value=document.createElement('dd');
      term.textContent=label;value.textContent=data[key];list.append(term,value);
    }
    container.append(section);
  }
}
