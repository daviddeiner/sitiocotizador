'use strict';
const $=id=>document.getElementById(id);
const order=['BARRANQUILLA','SOLEDAD','MALAMBO','GALAPA','LA PLAYA','PUERTO COLOMBIA'];
const fallback={BARRANQUILLA:15000,SOLEDAD:12000,MALAMBO:15000,GALAPA:15000,'LA PLAYA':18000,'PUERTO COLOMBIA':30000};
const normalize=v=>String(v||'').trim().toLocaleUpperCase('es-CO').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
const format=n=>'$'+new Intl.NumberFormat('es-CO',{maximumFractionDigits:0}).format(n);
let cities={},quote='',deferredInstall;
// A searchable combobox: the text field itself is the dropdown.
function createCombo(id,onChange,onFilter=()=>{}){
 const input=$(id), box=$(id+'-combo'), list=$(id+'-options'), toggle=box.querySelector('button');
 let items=[], visible=[], selected='', active=-1;
 const close=()=>{list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;};
 const highlight=index=>{
  active=index;
  [...list.querySelectorAll('[role="option"]')].forEach((node,i)=>node.classList.toggle('active',i===index));
  if(index>=0){const node=list.querySelectorAll('[role="option"]')[index];input.setAttribute('aria-activedescendant',node.id);node.scrollIntoView({block:'nearest'});}
  else input.removeAttribute('aria-activedescendant');
 };
 function choose(item){
  if(!item)return;
  const changed=selected!==item.value;
  selected=item.value;input.value=item.label;close();
  if(changed)onChange(selected);
 }
 function show(query=''){
  if(input.disabled)return;
  const q=normalize(query);
  visible=items.filter(item=>item.value==='__other'||normalize(item.label).includes(q));
  list.replaceChildren(); active=-1;input.removeAttribute('aria-activedescendant');
  if(!visible.some(item=>item.value!=='__other')){const info=document.createElement('div');info.className='combo-empty';info.textContent='No se encontraron coincidencias.';list.append(info);}
  visible.forEach((item,i)=>{
   const node=document.createElement('div');node.id=id+'-option-'+i;node.setAttribute('role','option');node.setAttribute('aria-selected',String(item.value===selected));node.className='combo-option';node.textContent=item.label;
   node.addEventListener('mousedown',e=>e.preventDefault());
   node.addEventListener('click',()=>choose(item));
   list.append(node);
  });
  list.hidden=false;input.setAttribute('aria-expanded','true');onFilter(visible.filter(x=>x.value!=='__other').length,items.filter(x=>x.value!=='__other').length);
 }
 input.addEventListener('focus',()=>show(selected?'':input.value));
 input.addEventListener('click',()=>{if(list.hidden)show(selected?'':input.value);});
 input.addEventListener('input',()=>{
  if(selected){selected='';onChange('');}
  show(input.value);
 });
 input.addEventListener('keydown',e=>{
  if(e.key==='Escape'){close();return;}
  if(e.key==='Tab'){close();return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();if(list.hidden)show(selected?'':input.value);
   if(visible.length)highlight(e.key==='ArrowDown'?Math.min(active+1,visible.length-1):active<0?visible.length-1:Math.max(0,active-1));
  }else if(e.key==='Enter'&&!list.hidden){e.preventDefault();const exact=visible.find(x=>normalize(x.label)===normalize(input.value));choose(visible[active]||exact||visible.find(x=>x.value!=='__other'));}
 });
 toggle.addEventListener('mousedown',e=>e.preventDefault());
 toggle.addEventListener('click',()=>{if(!list.hidden)close();else{input.focus();show(selected?'':input.value);}});
 document.addEventListener('pointerdown',e=>{if(!box.contains(e.target))close();});
 box.addEventListener('focusout',e=>{if(!box.contains(e.relatedTarget))close();});
 return {
  get value(){return selected;},
  setItems(next,placeholder,enabled=true){items=next;selected='';input.value='';input.placeholder=placeholder;input.disabled=!enabled;toggle.disabled=!enabled;close();onFilter(next.filter(x=>x.value!=='__other').length,next.filter(x=>x.value!=='__other').length);},
  clear(){selected='';input.value='';close();onChange('');},
  focus(){input.focus();}
 };
}
const cityCombo=createCombo('city',onCity);
const neighborhoodCombo=createCombo('neighborhood',()=>{$('neighborhood-name').value='';update();},(shown,total)=>{$('count').textContent=total?shown+' de '+total+' barrios disponibles':'';});
function onCity(){
 const c=cityCombo.value, local=!!cities[c];
 $('other-city').hidden=c!=='__other';$('neighborhood-block').hidden=c==='__other';
 $('neighborhood-name').value='';$('city-name').value='';$('other-city-neighborhood').value='';
 const records=local?cities[c].slice().sort((a,b)=>a.barrio.localeCompare(b.barrio,'es')):[];
 neighborhoodCombo.setItems(local?[...records.map(x=>({value:x.barrio,label:x.barrio})),{value:'__other',label:'OTRO BARRIO'}]:[],local?'Escribe o selecciona un barrio':'Primero selecciona una ciudad',local);
 update();
}
function update(){
 const c=cityCombo.value, b=neighborhoodCombo.value;
 $('other-neighborhood').hidden=b!=='__other'||!cities[c];
 quote='';let price='—',dest='Selecciona ciudad y barrio',note='El valor aparecerá automáticamente.';
 if(c==='__other'){
  const name=$('city-name').value.trim();
  dest=name||'Otra ciudad';price='Por cotizar';note='Envío nacional. CUPISSA confirmará el valor del transporte.';
  const barrio=$('other-city-neighborhood').value.trim();
  if(name&&barrio){dest=name+' · '+barrio;quote='Cotización CUPISSA | '+dest+' | Envío nacional por cotizar.';}else note='Escribe la ciudad y el barrio para cotizar el envío nacional.';
 }else if(c){
  dest=c;
  if(b==='__other'){
   const name=$('neighborhood-name').value.trim();
   if(name){const record=cities[c].find(x=>normalize(x.barrio)===normalize(name));price=format(record?record.tarifa:fallback[c]);dest=c+' · '+name.toUpperCase();note='Barrio no registrado: se aplica la misma tarifa máxima de esta ciudad que en CUPISSA.';quote='Cotización CUPISSA | '+dest+' | Domicilio: '+price+' COP.';}
   else note='Escribe el nombre del barrio para cotizar.';
  }else if(b){
   const record=cities[c].find(x=>x.barrio===b);
   if(record&&Number.isFinite(Number(record.tarifa))){price=format(Number(record.tarifa));dest=c+' · '+record.barrio;note='Tarifa de un domicilio en pesos colombianos.';quote='Cotización CUPISSA | '+dest+' | Domicilio: '+price+' COP.';}
  }else note='Selecciona el barrio de entrega.';
 }
 $('price').textContent=price;$('destination').textContent=dest;$('result-note').textContent=note;$('copy').disabled=!quote;
}
async function load(){
 try{
  // On the CUPISSA domain use the original checkout tariff; local exact copy allows offline / independent deployment.
  let data;
  if(location.hostname==='cupissa.com'||location.hostname==='www.cupissa.com'){
   try{const r=await fetch('/assets/data/domicilios.json?v=20261208-tarifas',{cache:'no-cache',signal:AbortSignal.timeout(4000)});if(r.ok){const x=await r.json();if(x.registros_en_tablas===673&&x.ciudades&&order.every(c=>Array.isArray(x.ciudades[c])))data=x;}}catch{}
  }
  if(!data){const r=await fetch('./tarifas.json');if(!r.ok)throw Error('tarifario');data=await r.json();}
  if(!order.every(c=>Array.isArray(data.ciudades?.[c])))throw Error('tarifario inválido');
  cities=data.ciudades;
  cityCombo.setItems([...order.map(c=>({value:c,label:c})),{value:'__other',label:'OTRA CIUDAD / ENVÍO NACIONAL'}],'Escribe o selecciona una ciudad');$('coverage').textContent=Object.values(cities).reduce((n,v)=>n+v.length,0)+' barrios registrados';$('data-status').textContent='';
 }catch(e){$('data-status').textContent='No se pudo cargar el tarifario. Recarga la página cuando tengas conexión.';}
}
for(const id of ['neighborhood-name','city-name','other-city-neighborhood'])$(id).addEventListener('input',update);
$('reset').addEventListener('click',()=>{cityCombo.clear();cityCombo.focus();});
$('copy').addEventListener('click',async()=>{
 if(!quote)return;
 try{await navigator.clipboard.writeText(quote);}catch{const t=document.createElement('textarea');t.value=quote;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok){$('copy-status').textContent='No fue posible copiar.';return;}}
 $('copy').textContent='¡Cotización copiada!';$('copy-status').textContent='Cotización copiada.';setTimeout(()=>$('copy').textContent='Copiar cotización',1800);
});
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function refreshInstall(){if(installed()){$('install').hidden=true;}}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;});
window.addEventListener('appinstalled',()=>{deferredInstall=null;$('install').hidden=true;});
$('install').addEventListener('click',async()=>{
 if(deferredInstall){const prompt=deferredInstall;deferredInstall=null;await prompt.prompt();await prompt.userChoice;return;}
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 $('install-help').textContent=ios?'Abre esta página en Safari, pulsa Compartir y luego “Agregar a pantalla de inicio”. Confirma con Agregar.': 'Abre esta página en Chrome o Edge. En el menú del navegador, elige “Instalar aplicación” o “Añadir a pantalla de inicio”. Si no aparece, verifica que la página esté publicada mediante HTTPS.';
 $('install-dialog').showModal();
});
$('close-install').addEventListener('click',()=>$('install-dialog').close());
refreshInstall();load();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(console.warn);
