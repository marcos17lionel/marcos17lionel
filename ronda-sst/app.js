'use strict';
const ITEMS = {
  saida:'Saída de emergência', extintor:'Acesso ao extintor', sinal:'Sinalização de segurança',
  eletrico:'Quadro elétrico', bancada:'Organização da bancada', epi:'Disponibilidade de EPI'
};
const today = (d = new Date()) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
function makeRecord(data, now = new Date()){
  const {item,outcome}=data;
  if(!Object.hasOwn(ITEMS,item) || !['ok','risk'].includes(outcome)) throw Error('Selecione um item e um resultado.');
  const base={item,outcome,recorded:now.toISOString(),detail:'',action:'',owner:'',due:'',resolution:'',resolved:''};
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
  const header=['Item','Resultado','Registrado em (UTC)','Risco','Ação','Responsável','Prazo','Correção registrada','Resolvido em (UTC)'];
  return '\uFEFF'+[header,...rows.map(r=>[ITEMS[r.item],status(r),r.recorded,r.detail,r.action,r.owner,r.due,r.resolution,r.resolved])].map(row=>row.map(csvCell).join(';')).join('\r\n');
}
if(typeof module!=='undefined')module.exports={makeRecord,resolve,status,totals,makeCsv,today,validDate};
if(typeof document!=='undefined')init();
function init(){
  const $=id=>document.getElementById(id), KEY='ronda-sst-demo-v1';
  const inputKeys=['item','outcome','detail','action','owner','due'];
  const formatDate=iso=>iso?iso.split('-').reverse().join('/'):'—';
  const time=iso=>new Date(iso).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
  let rows=[], storageOk=true, offlineReady=false;
  try{
    const stored=JSON.parse(localStorage.getItem(KEY)||'[]');
    if(Array.isArray(stored)) rows=stored.filter(r=>r&&Object.hasOwn(ITEMS,r.item)&&['ok','risk'].includes(r.outcome));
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
    refreshChoices();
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
  $('example').addEventListener('click',()=>{
    const due=new Date();due.setDate(due.getDate()+2);
    const sample={item:'saida',outcome:'risk',detail:'Caixas obstruem a saída lateral da oficina.',action:'Retirar as caixas e sinalizar a área que deve ficar livre.',owner:'Equipe de manutenção (fictícia)',due:today(due)};
    Object.entries(sample).forEach(([k,v])=>{$(k).value=v;});riskFields();
    $('record-note').textContent='Exemplo preenchido. Confira os dados e toque em Registrar avaliação.';
  });
  $('form').addEventListener('submit',e=>{
    e.preventDefault();
    try{
      const data=Object.fromEntries(inputKeys.map(k=>[k,$(k).value]));
      if(rows.some(r=>r.item===data.item))throw Error('Este item já foi avaliado.');
      const r=makeRecord(data);
      save([...rows,r]);$('form').reset();riskFields();render();
      $('record-note').textContent='Avaliação registrada: '+ITEMS[r.item]+'.'+(r.outcome==='risk'?' Acompanhe a correção em Pendências.':'');
    }catch(err){$('record-note').textContent=err.message;}
  });
  $('csv').addEventListener('click',()=>{
    if(!rows.length)return;
    const url=URL.createObjectURL(new Blob([makeCsv(rows)],{type:'text/csv;charset=utf-8'}));
    const a=el('a','');a.href=url;a.download='ronda-sst-inspecao.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  $('print').addEventListener('click',()=>{if(rows.length)window.print();});
  $('reset').addEventListener('click',()=>{
    if(!rows.length || !window.confirm('Apagar avaliações e correções salvas neste navegador?'))return;
    save([]);$('form').reset();riskFields();render();$('pending-note').textContent='';
    document.querySelector('[data-view="inspecao"]').click();$('record-note').textContent='Dados da demo apagados.';
  });
  window.addEventListener('online',connectivity);window.addEventListener('offline',connectivity);
  riskFields();render();connectivity();
  if('serviceWorker' in navigator && ['https:','http:'].includes(location.protocol)){
    navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offlineReady=true;connectivity();}).catch(connectivity);
  }
}
