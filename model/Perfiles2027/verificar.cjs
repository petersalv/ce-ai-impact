'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(__dirname);
const {makeModel,defaults,options,applyEvidence,level}=require('./motor.js'),saved=require('./escenarios.json');
const evidence=require('./evidencia.json'),D=applyEvidence(require('./datos.json'),evidence);
const model=makeModel(D),profiles=Object.entries(D.profs),special=Object.keys(D.esco);
const direct=profiles.filter(([c,p])=>p.tasks);
const near=(x,y)=>assert(Math.abs(x-y)<1e-10,String(x)+' frente a '+String(y));
assert.equal(profiles.length,436);assert.equal(direct.length,427);
assert.equal(special.length,3039);assert.equal(direct.flatMap(([c,p])=>p.tasks).length,3265);
assert.equal(direct.filter(([c,p])=>p.lab?.grade==='exacta').length,273);
assert.equal(direct.filter(([c,p])=>p.lab).length,359);
for(const key of ['1p_api','claude_ai']){
 const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync('fuentes/aei_'+key+'.csv')).digest('hex');
 assert.equal(hash,evidence.fuentes[key].extracto);
}
assert.deepEqual(D.profs[2514].lab.soc,['15-1251']);
assert.equal(D.profs[2514].lab.claude,.7451);
for(const l of [...Object.values(evidence.labs),...Object.values(evidence.special)])assert(l.claudeDec>=0&&l.claudeDec<=1);
assert(Object.values(evidence.labs).some(l=>l.claudeDec!==l.claude));
assert.deepEqual([.2,.4,.6,.8].map(level),['Baja','Moderada','Alta','Crítica']);
for(const [i,p] of defaults.entries()){
 const s=model.run(p);assert.deepEqual(saved.runs[i],{supuestos:p,...s});
 assert.equal(s.counts.reduce((x,y)=>x+y),427);
 assert.equal(s.summary.autonomy,310);
 for(const [c,v] of profiles){
  const r=s.by[c];
  if(c.startsWith('0')){assert.equal(r.risk,undefined);continue}
  assert(r.risk>=r.risk0&&r.risk<=1&&r.lo<=r.risk&&r.risk<=r.hi);
  if(i)assert(r.risk>=saved.runs[i-1].by[c].risk);
  if(!v.tasks){
   near(r.risk,v.refs.reduce((z,k)=>z+s.by[k].risk,0)/v.refs.length);continue;
  }
  near(r.mw+r.aw+r.iw+.35,1);
  near(r.risk,r.mw*r.advancedMS+r.aw*r.autonomy+r.iw*r.advancedILO+.35*r.cover);
  near(r.cover,r.hit/v.tasks.length);
  if(!v.lab)assert.equal(r.mw,0);
  assert(!('loss' in r)&&!('use' in r));
 }
}
near(saved.runs[1].by['2514'].autonomy,((3.68+3.37)/2-1)/4);
assert.equal(model.run(defaults[1],{...options,close:false}).by[2514].mw,0);
assert.equal(model.run(defaults[1],{...options,labs:false}).summary.autonomy,0);
assert.throws(()=>model.run({advance:70}));
assert.throws(()=>model.run({advance:0},{...options,cut:20}));
console.log('Verificados 427 índices, 6 herencias, 3 ausencias, fuentes y sensibilidad.');
const original=require('./historico_4_0/escenarios.json');
for(const [i,p] of defaults.entries()){
 const r=saved.runs[i];
 assert.deepEqual(r.by,original.runs[i].by);
 assert.equal(Object.keys(r.special).length,473);
 for(const [code,x] of Object.entries(r.special)){
  assert.equal(x.c,code.slice(0,4));assert(x.risk>=0&&x.risk<=1);
  const ts=D.profs[x.c].tasks,share=ts.filter(t=>t[0]>=.5).length/ts.length;
  if(share>0&&share<1)near(model.testTime(code,p,options,share).risk,x.risk);
 }
}
assert.equal(D.specialLabs['2166.9'].onet,'27-1024.00');
assert.equal(D.specialLabs['2514.4'].onet,'51-9162.00');
near(saved.runs[1].special['2166.9'].risk,.5149842312188071);
near(model.testTime('2166.9',defaults[1],options,.8).risk,.5957207937188069);
assert.throws(()=>model.testTime('2166.9',defaults[1],options,1.3));
const highRows=fs.readFileSync('Amenaza_alta_2027.csv','utf8').trim().split('\r\n').slice(1);
assert.equal(highRows.length,32);
const codes=highRows.map(t=>t.split('"')[1]);
assert.equal(new Set(codes).size,32);
for(const [i,c] of codes.entries()){
 const r=saved.runs[1].by[c];assert(r.kind==='directa'&&r.risk>=.6);
 if(i)assert(saved.runs[1].by[codes[i-1]].risk>=r.risk);
}
const html=fs.readFileSync('../Tools/reference/Perfiles e IA 2027.html.source','utf8');
assert(!/__(METHOD|MODEL|APP|DATA)__/.test(html));
const els={},fixed=new Set();
class Item{
 constructor(id){this.id=id;this.value='';this.dataset={};this.text=''}
 set innerHTML(t){this.text=t;register(t)}
 get innerHTML(){return this.text}
 insertAdjacentHTML(pos,t){this.text+=t}
 setAttribute(k,v){this[k]=v}
 click(){}
 showModal(){this.open=true}
 close(){this.open=false}
}
function register(t){
 const seen=new Set();
 for(let [,id,attrs] of t.matchAll(/ id="([^"]+)"([^>]*)>/g)){
  assert(!fixed.has(id)&&!seen.has(id),'ID duplicado '+id);seen.add(id);
  const x=els[id]=new Item(id);
  x.value=attrs.match(/value="([^"]*)"/)?.[1]||'';x.checked=attrs.includes('checked');
 }
}
register(html.split('<script>')[0]);Object.keys(els).forEach(id=>fixed.add(id));
els.sort.value='risk';els.table.value='isco';
const blobs=[];
const document={getElementById:id=>{assert(els[id],id);return els[id]},querySelectorAll:()=>[],createElement:()=>new Item('')};
const script=html.split('<script>')[1].split('</script>')[0];
const test=`
const clean=id=>assert(!/NaN|undefined|Infinity/.test($(id).innerHTML),id);
for(const test of D.benchmarks)for(const code of test.codes){
 inspect(code);assert($('detail').innerHTML.includes(test.url));$('closeModal').onclick();
}
for(const code of ['2643.5','2514.4','2166.11']){
 inspect(code);assert(!D.benchmarks.some(t=>$('detail').innerHTML.includes(t.url)));$('closeModal').onclick();
}
assert.equal(shown.length,436);
clean('examples');
assert($('examples').innerHTML.includes('51,50'));
assert($('examples').innerHTML.includes('24,55'));
inspect('2166.9');assert($('detail').innerHTML.includes('27-1024.00'));assert($('detail').innerHTML.includes('59,57'));$('closeModal').onclick();
for(const id of ['audit','rows','sensitivity','grades','scenario'])clean(id);
for(const [key,n] of Object.entries({auto:310,noauto:117,ilo:68,missing:3,proxy:6})){
 $('support').value=key;draw();assert.equal(shown.length,n);
}
$('support').value='';
for(const catalog of ['isco','esco']){
 $('table').value=catalog;draw();assert.equal(shown.length,catalog==='isco'?436:3039);
 pageSize=shown.length;paint();clean('rows');
 for(const item of shown){
  inspect(item.code);clean('detail');
  if(catalog==='esco')assert($('detail').innerHTML.includes('Ficha europea'));
  assert($('title').textContent.startsWith(item.code));$('closeModal').onclick();
 }
}
download();$('find').value='4225.1';draw();assert(shown.some(x=>x.code==='4225.1'));
inspect('4225.1');assert($('detail').innerHTML.includes('OpenAI'));$('closeModal').onclick();
$('table').value='isco';$('find').value='4132';draw();assert.equal(shown.length,1);
inspect('4132');assert($('detail').innerHTML.includes('Anthropic'));$('closeModal').onclick();download();
for(let i of [0,2,1]){selectRun(i);clean('scenario');clean('rows');clean('sensitivity')}
$('clear').onclick();$('high').onclick();assert.equal(shown.length,32);
$('observed').onclick();assert.equal(shown.length,27);
$('robust').onclick();assert.equal(shown.length,28);
$('cross').onclick();assert.equal(shown.length,5);
$('oit').onclick();assert.equal(shown.length,51);
$('clear').onclick();configure();$('a1').value='45';$('form').onsubmit({preventDefault:()=>{}});assert($('error').textContent.includes('central'));
$('a1').value='10';$('labs').checked=false;$('form').onsubmit({preventDefault:()=>{}});
assert.equal(runs[1].summary.autonomy,0);
configure();$('reset').onclick();assert.equal(runs[1].summary.autonomy,310);assert(ops.close);
`;
vm.runInNewContext(script+test,{document,assert,console,setTimeout:()=>{},Blob,URL:{createObjectURL:x=>{blobs.push(x);return 'url'}}});
(async()=>{
 const [all,one]=await Promise.all(blobs.map(b=>b.text()));
 assert.equal(all.split('\r\n').length,3039*3+1);
 assert.equal(one.split('\r\n').length,4);assert(one.includes('Grabadores de datos'));
 const nfields=all.split('\r\n')[0].split('";"').length;for(const line of all.split('\r\n'))assert.equal(line.split('";"').length,nfields);
 assert(!/NaN|undefined|Infinity/.test(all));
 const published=fs.readFileSync('ESCO_2027.csv','utf8').replace(/^\ufeff/,'');
 assert.deepEqual(published.split('\r\n').sort(),all.split('\r\n').sort());
 const ciuo=fs.readFileSync('CIUO_2027.csv','utf8').split('\r\n');
 assert.equal(ciuo.length,436*3+1);assert(ciuo.some(x=>x.startsWith('"0110"')&&x.includes('sin estimación')));
 assert(ciuo.includes(one.split('\r\n')[2]));
 console.log('Fichas, filtros, edición, restablecimiento y exportación CSV verificados.');
})()
