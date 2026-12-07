import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const stub = () => ({
  textContent:'', disabled:false, events:{}, attributes:{},
  addEventListener(event, fn){ this.events[event]=fn; },
  setAttribute(name,value){ this.attributes[name]=value; },
  click(){ this.events.click(); }
});
const nodes = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],stub()]));
const buttons = ['inside','edge','outside'].map(scenario=>({...stub(),dataset:{scenario}}));
let pending = [];
const ctx = vm.createContext({
  document:{getElementById:id=>nodes[id],querySelectorAll:()=>buttons},
  window:{isSecureContext:true},
  navigator:{geolocation:{getCurrentPosition:(ok,fail)=>pending.push({ok,fail})}}
});
vm.runInContext(script,ctx);
assert.equal(pending.length,0);
for (const [i,status] of ['Dentro da zona','Inconclusivo','Fora da zona'].entries()) {
  buttons[i].click();
  assert.ok(nodes['demo-state'].textContent.startsWith(status));
  assert.equal(nodes.marker.attributes.visibility,'visible');
}
for(const [d,a,r,want] of [[100,20,120,'inside'],[140,20,120,'unknown'],[141,20,120,'outside'],[-1,20,120,'unknown'],[5,20,0,'unknown']]) {
  assert.equal(vm.runInContext(`classify(${d},${a},${r})`,ctx),want);
}
nodes.locate.click();
assert.equal(pending.length,1);
assert.equal(nodes.locate.disabled,true);
pending[0].ok({timestamp:Date.now(),coords:{accuracy:20,latitude:55.12345,longitude:88.12345}});
assert.equal(nodes['live-state'].textContent,'Leitura local concluída');
assert.match(nodes['live-detail'].textContent,/±20 m/);
assert.doesNotMatch(nodes['live-detail'].textContent,/55\.12345|88\.12345/);
assert.equal(nodes.locate.disabled,false);
for (const [code, hint] of [[1,/permissão/],[2,/local aberto/],[3,/tempo/]]) {
  nodes.locate.click();
  pending.at(-1).fail({code});
  assert.match(nodes['live-detail'].textContent,hint);
}
nodes.locate.click();
nodes.clear.click();
pending.at(-1).ok({timestamp:Date.now(),coords:{accuracy:20}});
assert.equal(nodes['live-state'].textContent,'Nenhuma leitura feita');
ctx.window.isSecureContext=false;
nodes.locate.click();
assert.equal(nodes['live-state'].textContent,'Localização indisponível');
assert.match(html,/default-src 'none'/);
console.log('OK: zona, leitura pontual, recusa, timeout, limpeza, ausência de exposição das coordenadas e contexto seguro.');
