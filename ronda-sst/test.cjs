'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {readFileSync}=require('node:fs'),vm=require('node:vm');
const {makeRecord,resolve,status,totals,makeCsv,today}=require('./app.js');
const now=new Date(2026,11,7,12);
const sample={item:'saida',outcome:'risk',detail:'  Caixas na saída  ',action:'Retirar caixas',owner:'Manutenção',due:'2026-12-09'};
test('fluxo da saída obstruída: registra, acompanha, resolve e exporta',()=>{
  const risk=makeRecord(sample,now);
  a.equal(risk.detail,'Caixas na saída');
  a.equal(status(risk,today(now)),'Em aberto');
  a.equal(status(risk,'2026-12-10'),'Em atraso');
  const done=resolve(risk,'Passagem liberada',now);
  a.equal(status(done),'Resolvida');
  a.deepEqual(totals([done,makeRecord({item:'epi',outcome:'ok'},now)]),{total:2,open:0,done:1});
  const output=makeCsv([done]);
  a.match(output,/^\uFEFF/);a.match(output,/Saída de emergência/);a.match(output,/Passagem liberada/);
});
test('prazo vencido ou inválido e campos vazios são recusados',()=>{
  for(const fields of [{owner:'  '},{action:''},{detail:''},{due:'2026-12-06'},{due:'2027-02-30'},{item:'toString'}]){
    a.throws(()=>makeRecord({...sample,...fields},now));
  }
});
test('não fecha sem evidência, não fecha duas vezes e não fecha item conforme',()=>{
  const record=makeRecord(sample,now);
  a.throws(()=>resolve(record,' ',now));
  a.throws(()=>resolve(resolve(record,'ok',now),'nova',now));
  a.throws(()=>resolve(makeRecord({item:'epi',outcome:'ok'},now),'ok',now));
});
test('CSV escapa aspas e não trata a entrada como fórmula',()=>{
  const danger=makeRecord({...sample,owner:' =1+1',detail:'Caixa "A"; saída'},now);
  a.ok(makeCsv([danger]).includes('"\'=1+1"'));
  a.ok(makeCsv([danger]).includes('"Caixa ""A""; saída"'));
});
test('service worker prepara o cache e recupera página e scripts em modo offline',async()=>{
  const listeners={},cached=[];
  const scope='https://exemplo.test/ronda-sst/';
  const cache={addAll:async urls=>cached.push(...urls),match:async url=>cached.includes(url)?'cache:'+url:undefined};
  const sandbox={URL,
    self:{registration:{scope},addEventListener:(name,fn)=>listeners[name]=fn,skipWaiting:()=>Promise.resolve(),clients:{claim:()=>Promise.resolve()}},
    caches:{open:async()=>cache},fetch:async()=>{throw Error('offline');}
  };
  vm.runInNewContext(readFileSync(require.resolve('./sw.js'),'utf8'),sandbox);
  let promise;listeners.install({waitUntil:p=>{promise=p;}});await promise;
  a.equal(cached.length,4);
  const check=async (url,mode)=>{promise=null;listeners.fetch({request:{url,mode,method:'GET'},respondWith:p=>{promise=p;}});return promise;};
  a.equal(await check(scope+'?offline=1','navigate'),'cache:'+scope+'index.html');
  a.equal(await check(scope+'app.js','cors'),'cache:'+scope+'app.js');
  a.equal(await check('https://exemplo.test/cheguei-seguro/','navigate'),null);
});
test('fotos acompanham itens conformes, riscos e correções; CSV só inclui contagem',()=>{
  const {photoList}=require('./app.js');
  const src='data:image/jpeg;base64,/9j/2Q==';
  const saved=makeRecord({...sample,photos:[src]},now);
  a.deepEqual(saved.photos,[src]);
  a.deepEqual(resolve(saved,'Feito',now).photos,[src]);
  a.deepEqual(makeRecord({item:'epi',outcome:'ok',photos:[src]},now).photos,[src]);
  a.deepEqual(makeRecord(sample,now).photos,[]);
  a.throws(()=>photoList([src,src,src]));
  a.throws(()=>photoList(['https://exemplo.test/foto.jpg']));
  a.throws(()=>photoList(['data:image/svg+xml;base64,AAA=']));
  a.throws(()=>photoList(['data:image/jpeg;base64,'+'A'.repeat(145000)]));
  a.match(makeCsv([saved]),/Quantidade de fotos/)
  a.ok(makeCsv([saved]).endsWith(';"1"'));
  a.doesNotMatch(makeCsv([saved]),/data:image/);
});
