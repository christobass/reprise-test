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

export function gradeLabel(item) {
  const s=item.inspection || {};
  return [s.appearance_grade?'Aspect '+s.appearance_grade:'',s.function_grade?'Fonction '+s.function_grade:''].filter(Boolean).join(' · ') || 'Grade non renseigné';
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
