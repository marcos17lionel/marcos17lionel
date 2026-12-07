'use strict';
const ITEMS = {
  saida:'Saída de emergência', extintor:'Acesso ao extintor', sinal:'Sinalização de segurança',
  eletrico:'Quadro elétrico', bancada:'Organização da bancada', epi:'Disponibilidade de EPI'
};
const MAX_PHOTOS=2, MAX_PHOTO_LENGTH=145000;
function validPhoto(src){
  return typeof src==='string' && src.length<=MAX_PHOTO_LENGTH && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(src);
}
function photoList(photos=[]){
  if(!Array.isArray(photos)||photos.length>MAX_PHOTOS||!photos.every(validPhoto)) throw Error('Anexe até duas fotos válidas por item.');
  return [...photos];
}
async function optimizePhoto(file){
  if(!file || file.size>24*1024*1024 || (file.type? !/^image\/(jpeg|jpg|png|webp|heic|heif|avif|gif|bmp|x-ms-bmp|tiff)$/i.test(file.type): !/\.(jpe?g|png|webp|heic|heif|avif|gif|bmp|tiff?)$/i.test(file.name))){
    throw Error('Escolha uma foto comum (JPG, PNG ou formato compatível), de até 24 MB.');
  }
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    img.src=url;
    try{await img.decode();}catch{throw Error('Não foi possível abrir a foto. Tente uma imagem JPG ou PNG.');}
    if(!img.naturalWidth || !img.naturalHeight)throw Error('A imagem não pôde ser lida.');
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
    if(!ctx)throw Error('O navegador não conseguiu preparar a foto.');
    for(const [edge,quality] of [[960,.8],[800,.7],[640,.62],[480,.55],[320,.5]]){
      const scale=Math.min(1,edge/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const src=canvas.toDataURL('image/jpeg',quality);
      if(validPhoto(src))return src;
    }
    throw Error('Não foi possível compactar a foto. Tente outra.');
  }finally{URL.revokeObjectURL(url);}
}
const today = (d = new Date()) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
function makeRecord(data, now = new Date()){
  const {item,outcome}=data;
  if(!Object.hasOwn(ITEMS,item) || !['ok','risk'].includes(outcome)) throw Error('Selecione um item e um resultado.');
  const base={item,outcome,recorded:now.toISOString(),detail:'',action:'',owner:'',due:'',resolution:'',resolved:'',photos:photoList(data.photos)};
  if(outcome==='ok') return base;
  const detail=String(data.detail??'').trim(),action=String(data.action??'').trim(),owner=String(data.owner??'').trim(),due=String(data.due??'');
  if(!detail || !action || !owner) throw Error('Preencha o risco, a ação corretiva e o responsável.');
  if(detail.length>180 || action.length>140 || owner.length>60) throw Error('Revise o tamanho dos campos.');
  if(!validDate(due) || due<today(now)) throw Error('Informe um prazo válido, a partir de hoje.');
  return {...base,detail,action,owner,due};
}
function resolve(record, note, now = new Date()){
  const resolution=String(note??'').trim();
  if(!record || record.outcome!=='risk' || record.resolved) throw Error('Esta pendência não está aberta.');
  if(!resolution || resolution.length>180) throw Error('Descreva a correção em até 180 caracteres.');
  return {...record,resolution,resolved:now.toISOString()};
}
function status(r,date=today()){
  return r.outcome==='ok'?'Conforme':r.resolved?'Resolvida':r.due<date?'Em atraso':'Em aberto';
}
function totals(rows){return {total:rows.length,open:rows.filter(r=>r.outcome==='risk'&&!r.resolved).length,done:rows.filter(r=>r.outcome==='risk'&&r.resolved).length};}
function csvCell(v){
  let s=String(v??'');
  if(/^[\t\r\n]|^\s*[=+@-]/.test(s)) s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
}
function makeCsv(rows){
  const header=['Item','Resultado','Registrado em (UTC)','Risco','Ação','Responsável','Prazo','Correção registrada','Resolvido em (UTC)','Quantidade de fotos'];
  return '\uFEFF'+[header,...rows.map(r=>[ITEMS[r.item],status(r),r.recorded,r.detail,r.action,r.owner,r.due,r.resolution,r.resolved,(r.photos??[]).length])].map(row=>row.map(csvCell).join(';')).join('\r\n');
}
if(typeof module!=='undefined')module.exports={makeRecord,resolve,status,totals,makeCsv,today,validDate,photoList,validPhoto};
if(typeof document!=='undefined')init();
function init(){
  const $=id=>document.getElementById(id), KEY='ronda-sst-demo-v1';
  const inputKeys=['item','outcome','detail','action','owner','due'];
  const formatDate=iso=>iso?iso.split('-').reverse().join('/'):'—';
  const time=iso=>new Date(iso).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
  let rows=[], storageOk=true, offlineReady=false, busy=false;
  const drafts=new Map();
  try{
    const stored=JSON.parse(localStorage.getItem(KEY)||'[]');
    if(Array.isArray(stored)) rows=stored.filter(r=>r&&Object.hasOwn(ITEMS,r.item)&&['ok','risk'].includes(r.outcome)).map(r=>({...r,photos:Array.isArray(r.photos)?r.photos.filter(validPhoto).slice(0,MAX_PHOTOS):[]}));
  }catch{storageOk=false;}
  function connectivity(){
    let label=offlineReady?(navigator.onLine?'Pronto para abrir offline':'Você está offline'):navigator.onLine?'Uso offline não confirmado neste navegador':'Você está offline';
    if(!storageOk)label+=' · registros não persistem, exporte antes de fechar';
    $('offline').textContent=label;
  }
  function save(next){
    rows=next;
    try{localStorage.setItem(KEY,JSON.stringify(rows));storageOk=true;}catch{storageOk=false;}
    connectivity();
  }
  function el(tag,value,className){
    const node=document.createElement(tag);
    node.textContent=value;
    if(className)node.className=className;
    return node;
  }
  function figures(photos,item,onRemove){
    const grid=el('div','','photo-grid');
    photos.forEach((src,index)=>{
      const figure=el('figure',''),img=el('img',''),caption=el('figcaption','Foto '+(index+1));
      img.src=src;img.alt='Evidência '+(index+1)+': '+ITEMS[item];
      figure.append(img,caption);
      if(onRemove){
        const b=el('button','Remover foto '+(index+1),'quiet no-print');
        b.type='button';b.disabled=busy;b.addEventListener('click',()=>onRemove(index));figure.append(b);
      }
      grid.append(figure);
    });
    return grid;
  }
  function setBusy(value){
    busy=value;
    $('register').disabled=value;
    $('reset').disabled=value;
    document.querySelectorAll('.photo-controls input,.photo-grid button').forEach(node=>{
      node.disabled=value || node.dataset.locked==='yes';
    });
  }
  function photoEditor(item,photos,onChange,isDraft=false){
    const box=el('div','','photo-editor');
    if(!item){box.append(el('p','Primeiro selecione o item da inspeção.'));return box;}
    const controls=el('div','','photo-controls');
    for(const fromCamera of [true,false]){
      const label=el('label',fromCamera?'Tirar foto':'Escolher imagem');
      const input=el('input','');
      input.type='file';input.accept='image/*';
      if(fromCamera)input.setAttribute('capture','environment');
      input.setAttribute('aria-label',label.textContent+' para '+ITEMS[item]);
      input.dataset.locked=photos.length>=MAX_PHOTOS?'yes':'no';
      input.disabled=busy || input.dataset.locked==='yes';
      label.append(input);controls.append(label);
      input.addEventListener('change',async()=>{
        const file=input.files?.[0];input.value='';
        if(!file||busy||photos.length>=MAX_PHOTOS)return;
        const note=$(isDraft?'record-note':'saved-photo-note');
        setBusy(true);note.textContent='Preparando a foto…';
        try{
          const src=await optimizePhoto(file);
          onChange([...photos,src],false);
        }catch(err){note.textContent=err.message||'Não foi possível preparar a foto.';}
        finally{setBusy(false);}
      });
    }
    box.append(el('p',photos.length+' de '+MAX_PHOTOS+' fotos'),controls);
    if(photos.length)box.append(figures(photos,item,index=>onChange(photos.filter((_,i)=>i!==index),true)));
    return box;
  }
  function renderDraft(){
    const item=$('item').value;
    $('draft-photos').replaceChildren(photoEditor(item,drafts.get(item)??[],(photos,removed)=>{
      drafts.set(item,photos);renderDraft();
      $('record-note').textContent=removed?'Foto removida do rascunho.':'Foto pronta. Registre a avaliação para salvá-la.';
    },true));
  }
  function renderChecklist(){
    const target=$('checklist');target.replaceChildren();
    if(!rows.length)target.append(el('p','Nenhum item avaliado ainda.'));
    rows.forEach((r,index)=>{
      const node=el('article','','card');
      node.append(el('h4',ITEMS[r.item]),el('p',status(r)),photoEditor(r.item,r.photos??[],(photos,removed)=>{
        const next=[...rows];next[index]={...next[index],photos};
        save(next);render();
        const note=$('saved-photo-note');
        note.textContent=(removed?'Foto removida de ':'Foto anexada a ')+ITEMS[r.item]+'.'+(!storageOk?' Não foi possível manter a alteração após fechar o navegador.':'');
        note.focus();
      }));
      target.append(node);
    });
  }
  function refreshChoices(){
    const select=$('item'), current=select.value;
    select.replaceChildren(new Option('Selecione um item',''));
    Object.entries(ITEMS).forEach(([k,v])=>{if(!rows.some(r=>r.item===k))select.add(new Option(v,k));});
    if([...select.options].some(o=>o.value===current))select.value=current;
    $('example').disabled=rows.some(r=>r.item==='saida');
  }
  function riskFields(){
    const show=$('outcome').value==='risk';
    $('risk-fields').hidden=!show;
    ['detail','action','owner','due'].forEach(key=>{$(key).required=show;$(key).disabled=!show;});
    $('due').min=today();
  }
  function card(r,index,interactive){
    const node=el('article','','card'), state=status(r);
    node.append(el('span',state,'tag'+(state==='Em atraso'?' urgent':'')),el('h3',ITEMS[r.item]),el('p','Registro: '+time(r.recorded)));
    if(r.photos?.length)node.append(el('h4','Evidências fotográficas'),figures(r.photos,r.item));
    if(r.outcome==='ok')return node;
    node.append(el('p','Risco: '+r.detail),el('p','Ação: '+r.action),el('p','Responsável: '+r.owner+' · Prazo: '+formatDate(r.due)));
    if(r.resolved){node.append(el('p','Correção: '+r.resolution),el('p','Concluída em '+time(r.resolved)));return node;}
    if(!interactive)return node;
    const form=el('form',''), label=el('label','O que foi corrigido?'), input=el('textarea',''), button=el('button','Concluir pendência','primary');
    input.id='res-'+index;label.htmlFor=input.id;input.rows=2;input.required=true;input.maxLength=180;
    button.type='submit';const bar=el('div','','row');bar.append(button);
    form.append(label,input,bar);
    form.addEventListener('submit',e=>{
      e.preventDefault();
      try{
        const next=[...rows];next[index]=resolve(rows[index],input.value);save(next);render();
        $('pending-title').focus();$('pending-note').textContent='Correção registrada para '+ITEMS[r.item]+'.';
      }catch(err){$('pending-note').textContent=err.message;input.focus();}
    });
    node.append(form);return node;
  }
  function render(){
    refreshChoices();renderDraft();renderChecklist();
    const k=totals(rows);
    $('stat-total').textContent=k.total;$('stat-open').textContent=k.open;$('stat-done').textContent=k.done;
    $('summary').textContent=k.total+' itens avaliados · '+k.open+' pendências abertas · '+k.done+' resolvidas.';
    $('pending-list').replaceChildren();
    const risks=rows.map((record,index)=>({record,index})).filter(x=>x.record.outcome==='risk')
      .sort((a,b)=>Number(Boolean(a.record.resolved))-Number(Boolean(b.record.resolved)) || a.record.due.localeCompare(b.record.due));
    if(!risks.length)$('pending-list').append(el('p','Nenhuma pendência. Registre um risco na tela Inspeção.'));
    risks.forEach(({record,index})=>$('pending-list').append(card(record,index,true)));
    $('report-list').replaceChildren(...rows.map((r,i)=>card(r,i,false)));
    if(!rows.length)$('report-list').append(el('p','Registre uma avaliação para gerar o relatório.'));
    $('csv').disabled=!rows.length;$('print').disabled=!rows.length;
  }
  for(const b of document.querySelectorAll('[data-view]')){
    b.addEventListener('click',()=>{
      for(const other of document.querySelectorAll('[data-view]')){
        const active=b===other;
        $(other.dataset.view).hidden=!active;
        if(active)other.setAttribute('aria-current','page');else other.removeAttribute('aria-current');
      }
      if(b.dataset.view==='relatorio')render();
      $(b.dataset.view).querySelector('h2').focus();
    });
  }
  $('outcome').addEventListener('change',riskFields);
  $('item').addEventListener('change',renderDraft);
  $('example').addEventListener('click',()=>{
    const due=new Date();due.setDate(due.getDate()+2);
    const sample={item:'saida',outcome:'risk',detail:'Caixas obstruem a saída lateral da oficina.',action:'Retirar as caixas e sinalizar a área que deve ficar livre.',owner:'Equipe de manutenção (fictícia)',due:today(due)};
    Object.entries(sample).forEach(([k,v])=>{$(k).value=v;});riskFields();renderDraft();
    $('record-note').textContent='Exemplo preenchido. Confira os dados e toque em Registrar avaliação.';
  });
  $('form').addEventListener('submit',e=>{
    e.preventDefault();
    try{
      const data=Object.fromEntries(inputKeys.map(k=>[k,$(k).value]));
      if(rows.some(r=>r.item===data.item))throw Error('Este item já foi avaliado.');
      if(busy)return;
      const r=makeRecord({...data,photos:drafts.get(data.item)});
      drafts.delete(data.item);
      save([...rows,r]);$('form').reset();riskFields();render();
      $('record-note').textContent='Avaliação registrada: '+ITEMS[r.item]+'.'+(r.outcome==='risk'?' Acompanhe a correção em Pendências.':'')+(!storageOk?' Não foi possível manter o registro após fechar o navegador.':'');
    }catch(err){$('record-note').textContent=err.message;}
  });
  $('csv').addEventListener('click',()=>{
    if(!rows.length)return;
    const url=URL.createObjectURL(new Blob([makeCsv(rows)],{type:'text/csv;charset=utf-8'}));
    const a=el('a','');a.href=url;a.download='ronda-sst-inspecao.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  $('print').addEventListener('click',()=>{if(rows.length)window.print();});
  $('reset').addEventListener('click',()=>{
    if((!rows.length&&!drafts.size) || !window.confirm('Apagar avaliações, correções e fotos desta demo neste navegador?'))return;
    drafts.clear();save([]);$('form').reset();riskFields();render();$('pending-note').textContent='';
    document.querySelector('[data-view="inspecao"]').click();$('record-note').textContent='Dados da demo apagados.';
  });
  window.addEventListener('online',connectivity);window.addEventListener('offline',connectivity);
  riskFields();render();connectivity();
  if('serviceWorker' in navigator && ['https:','http:'].includes(location.protocol)){
    navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offlineReady=true;connectivity();}).catch(connectivity);
  }
}
