const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../Tools/reference/Empleo en Europa.html.source'),'utf8');
class Element {
 constructor(){this.value='';this.options=[]}
 replaceChildren(...items){this.options=items;this.value=items[0]?.value??''}
 setAttribute(){}
 closest(){return this}
 click(){}
}
class Option {constructor(text,value){this.value=String(value);this.text=text}}
const elements=Object.fromEntries(Array.from(html.matchAll(/ id="([^"]+)"/g),x=>[x[1],new Element()]));
const document={getElementById:x=>elements[x],createElement:()=>new Element()};
let blob;
const URL={createObjectURL(b){blob=b;return 'url'},revokeObjectURL(){}};
eval(html.split('<script>')[1].split('</script>')[0]+`
;(async function(){
assert.equal(idx,6);assert.equal(d.geo[eu].TOTAL[0],33785568);
assert.equal($('measure').textContent,'Empresas');
$('specific').value='TOTAL';compare();assert($('peers').innerHTML.includes('España'));assert.equal($('peers').innerHTML.split('<tr>').length,34);
$('peers').onclick({target:{dataset:{geo:'ES'}}});assert.equal(d.geo[$('geo').value].TOTAL[0],3590639);
$('geo').value=eu;choose(0);
$('sort').value='n';render();assert.equal(visible[0],'C');assert.equal(visible.length,23);
console.log($('count').textContent,$('summary').textContent,$('rows').innerHTML.slice(0,350));
for (let i=0;i<series.length;i++){
 choose(i);console.log(i,$('summary').textContent);
 for (let l=1;l<=$('level').options.length;l++){
  $('level').value=l;
  for(let g of Object.keys(d.geo)){
   $('geo').value=g;render();assert(!/NaN|undefined|Infinity/.test($('rows').innerHTML));
  }
  $('geo').value=eu;render();download(true);
  let txt=await blob.text();assert.equal(txt.split('\\r\\n').length,1+visible.length*Object.keys(d.geo).length);
  assert(!/NaN|undefined|Infinity/.test(txt));
  if(i>=6){
    assert(txt.includes('"empresas"'));assert(txt.includes('"Empresas"'));
    if(l===4)assert.equal(visible.length,547);
    $('specific').value=visible[0];compare();assert(!/NaN|undefined|Infinity/.test($('peers').innerHTML));
  }
 }
}
choose(2);download(false);
let csv=await blob.text();assert.equal((csv.match(/Confidencial/g)||[]).length,75);assert.equal((csv.match(/Estimado/g)||[]).length,210);
$('find').value='56.10';render();assert.equal(visible.join(),'I5610');assert($('rows').innerHTML.includes('3,86 %'));download(false);console.log(await blob.text());
choose(3);$('sector').value='N';render();assert(!visible.includes('NRP'));assert.equal(visible.slice().sort().join(),'N69,N70,N71,N72,N73,N74,N75');
$('geo').value='ES';$('geo').onchange();console.log($('scope').textContent,$('count').textContent);
choose(1);assert.equal(visible.length,64);assert.equal($('geo').value,'ES');console.log('OK');
})().catch(e=>{console.error(e);process.exitCode=1});
`)
