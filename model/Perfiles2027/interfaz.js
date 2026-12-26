const $=s=>document.getElementById(s),clone=v=>JSON.parse(JSON.stringify(v));
const model=makeModel(D),entries=Object.entries(D.profs),special=Object.entries(D.esco);
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const formats={};
const num=(x,n=1)=>x==null?'—':(formats[n]??=new Intl.NumberFormat('es-ES',{minimumFractionDigits:n,maximumFractionDigits:n,useGrouping:'always'})).format(x);
const pct=(x,n=2)=>x==null?'—':(x>0&&x*100<10**(-n)?'<'+num(10**(-n),n):num(x*100,n))+' %';
const norm=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const grid=(titles,rows)=>'<div class="wide"><table><thead><tr>'+titles.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+esc(t)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const linked={};
for(const [k,v] of special)(linked[k.slice(0,4)]??=[]).push(k);
const catalogs={isco:entries.map(([code,p])=>({code,c:code,name:p.name,search:norm([p.name,p.en,code,...(linked[code]||[]).map(k=>[k,D.esco[k].es,D.esco[k].en].join(' '))].join(' '))})),esco:special.map(([code,p])=>({code,c:code.slice(0,4),name:p.es,search:norm([p.es,p.en,code,D.profs[code.slice(0,4)].name].join(' '))}))};
const pt=(x,n=1)=>x==null?'—':num(100*x,n);
const badge=r=>'<span class="badge band'+levels.indexOf(r.level)+'">'+r.level+'</span>';
const grade=p=>p.grad?.replace('Exposed: Gradient ','G').replace('Minimal Exposure','Mínima').replace('Not Exposed','Sin exposición')||'—';
const support=r=>r.kind==='heredada'?'proxy':r.kind!=='directa'?'missing':!r.mw?'ilo':r.autonomy==null?'noauto':'auto';
const filters=['clear','high','cross','robust','observed','oit'];
let pars=clone(defaults),ops=clone(options),sel=1,runs,shown=[],pageSize=100,filter='clear';
function solve(){runs=pars.map(p=>model.run(p,ops));selectRun(sel)}
function selectRun(i){
 sel=i;
 const rr=runs[i],s=rr.summary;
 $('scenario').innerHTML=pars.map((p,j)=>'<button data-i="'+j+'" aria-pressed="'+(j===sel)+'">'+p.name+' · +'+num(p.advance,1)+' %</button>').join('');
 $('grades').innerHTML=levels.map((n,j)=>'<button class="band'+j+(filter===n?' on':'')+'" data-grade="'+j+'" aria-pressed="'+(filter===n)+'"><strong>'+rr.counts[j]+'</strong><span>'+n+'</span><br><small>'+['0 a <20','20 a <40','40 a <60','60 a <80','80 a 100'][j]+' puntos</small></button>').join('');
 $('overview').textContent=s.high+' en grado alto o crítico · '+s.crosses+' cruzan los 60 puntos · '+s.stableHigh+' se mantienen en 60 o más si el umbral por tarea sube de '+num(ops.cut,0)+' a '+num(ops.cut+5,0)+' puntos. '+(ops.labs?'':'Solo OIT. ')+(ops.close?'':'Cruces cercanos excluidos.');
 for(const k of filters)$(k).setAttribute('aria-pressed',String(filter===k));
 draw();audit();
}
function accepts(r,p){
 if(filter==='high')return r.risk>=.6;
 if(filter==='robust')return r.lo>=.6;
 if(filter==='observed')return r.lo>=.6&&r.aw>0;
 if(filter==='cross')return r.risk>=.6&&r.risk0<.6;
 if(filter==='oit')return ['G3','G4'].includes(grade(p));
 return filter==='clear'||r.level===filter;
}
function draw(){
 const type=$('table').value,query=norm($('find').value.trim()),f=$('family').value,src=$('support').value,sort=$('sort').value,by=runs[sel].by;
 shown=catalogs[type].filter(x=>{
  const r=resultFor(runs[sel],x.code);
  return (!f||x.c[0]===f)&&(!src||support(r)===src||src==='noauto'&&r.kind==='directa'&&r.autonomy==null)&&accepts(r,D.profs[x.c])&&x.search.includes(query)
 }).sort((a,b)=>sort==='code'?a.code.localeCompare(b.code,'es',{numeric:true}):sort==='name'?a.name.localeCompare(b.name,'es'):(resultFor(runs[sel],b.code)[sort]??-1)-(resultFor(runs[sel],a.code)[sort]??-1)||a.code.localeCompare(b.code));
 $('primary').textContent=type==='isco'?'Perfil CIUO':'Ocupación ESCO';
 $('caption').textContent=pars[sel].name+' · '+num(shown.length,0)+' de '+num(catalogs[type].length,0)+(type==='esco'?' · tareas CIUO':'');
 $('scroll').scrollTop=0;$('export').disabled=!shown.length;pageSize=100;paint();
}
function paint(){
 const by=runs[sel].by;
 $('rows').innerHTML=shown.slice(0,pageSize).map(x=>{
  const r=resultFor(runs[sel],x.code),p=D.profs[x.c];
  const info=(x.code===x.c?'':D.specialLabs[x.code]?'Cruce ESCO · ':'Hereda '+x.c+' · ')+r.evidence+(p.grad?' · OIT '+grade(p):'');
  return '<tr class="band'+levels.indexOf(r.level)+'"><td><button class="link" data-code="'+x.code+'">'+esc(x.code+' · '+x.name)+' ›</button><small>'+esc(info)+'</small></td><td>'+badge(r)+'</td><td>'+pt(r.risk)+(r.risk==null?'':'<div class="bar"><i style="width:'+r.risk*100+'%"></i></div>')+'</td><td>'+pt(r.risk0)+'</td><td>'+(r.change>0?'+':'')+pt(r.change)+'</td><td>'+pt(r.cap)+'</td><td>'+pct(r.cover,1)+'</td><td>'+pt(r.autonomy)+'</td></tr>';
 }).join('')||'<tr><td colspan="8">Sin coincidencias. Prueba otro término o quita un filtro.</td></tr>';
 if(shown.length>pageSize)$('rows').insertAdjacentHTML('beforeend','<tr><td colspan="8"><button data-more="1">Ver otros '+Math.min(shown.length-pageSize,100)+' resultados</button></td></tr>');
}
function audit(){
 const run=runs[sel],all=Object.values(run.by).filter(x=>x.kind==='directa'),hi=t=>t.filter(x=>x.risk>=.6).length;
 const cats=[...new Set(all.map(x=>x.evidence))];
 $('audit').innerHTML='<article><h2>Cobertura de la evidencia</h2><p>El catálogo recoge 436 categorías CIUO y 3.039 especialidades ESCO. De las 427 categorías con tareas, '+run.summary.autonomy+' tienen una medida de autonomía para octubre de 2026. Si falta, su peso vuelve a la media OIT. Esto puede subir o bajar el índice.</p>'+
 grid(['Evidencia','Perfiles','Alta o crítica'],cats.map(k=>[k,all.filter(x=>x.evidence===k).length,hi(all.filter(x=>x.evidence===k))]))+
 '<h3>Comparación con los gradientes publicados por la OIT</h3>'+grid(['OIT','Perfiles','Alta o crítica','Índice medio'],['G4','G3','G2','G1','Mínima','Sin exposición'].map(k=>{const v=all.filter(x=>grade(D.profs[x.c])===k);return [k,v.length,hi(v),pt(mean(v.map(x=>x.risk)))]}))+
 '<p>La OIT utiliza la media y la dispersión de tareas. Nuestro índice combina señales distintas. Los gradientes son una referencia de partida y no se trasladan automáticamente a los niveles.</p><h3>Qué se hereda</h3><p>Seis categorías civiles sin tareas toman la media de sus pares de tres dígitos. Los tres códigos militares permanecen sin estimación. De las 3.039 especialidades ESCO, '+Object.keys(D.specialLabs).length+' usan el cruce propio de laboratorio y las tareas CIUO. En '+Object.values(run.special).filter(r=>r.level!==run.by[r.c].level).length+' casos cambia el grado frente a su grupo. El resto de especialidades conserva la referencia superior o queda sin estimación.</p></article>';
 $('audit').innerHTML+='<article><h2>Evaluaciones por tarea de 2026</h2><p>Contrastes independientes de tres ámbitos. Los resultados se muestran en las fichas relacionadas y tienen peso cero en el índice.</p>'+D.benchmarks.map(benchmarkNote).join('')+'<p class="small">En programación se excluyó SWE-Bench Pro tras la <a href="https://openai.com/index/separating-signal-from-noise-coding-evaluations/" rel="noopener" target="_blank">auditoría de OpenAI de julio de 2026</a>, que cuestionó la calidad de una parte de sus ejercicios.</p></article>';
 const only=model.run(pars[sel],{...ops,labs:false});
 const sorted=all.slice().sort((a,b)=>b.hi-b.lo-(a.hi-a.lo));
 $('sensitivity').innerHTML='<article><h2>Sensibilidad de la clasificación</h2><p>Los recuentos se refieren a los 427 perfiles directos. El umbral por tarea cambia la cobertura. La frontera de amenaza alta se mantiene en 60 puntos.</p>'+
 grid(['Escenario','Avance','Umbral '+(ops.cut-5),'Umbral '+ops.cut,'Umbral '+(ops.cut+5)],runs.map((s,i)=>[pars[i].name,num(pars[i].advance,1)+' %',Object.values(s.by).filter(x=>x.kind==='directa'&&x.hi>=.6).length,s.summary.high,s.summary.stableHigh]))+
 '<p>Con el escenario '+pars[sel].name.toLowerCase()+', '+all.filter(x=>!x.stable).length+' perfiles cambian de grado entre ambos extremos. Al usar solo la OIT, '+only.summary.high+' superan o alcanzan 60 puntos en el umbral elegido.</p><h3>Mayor sensibilidad al umbral por tarea</h3>'+
 grid(['Perfil','Mínimo','Seleccionado','Máximo','Solo OIT'],sorted.slice(0,15).map(x=>[x.c+' · '+D.profs[x.c].name,pt(x.lo),pt(x.risk),pt(x.hi),pt(only.by[x.c].risk)]))+
 '<p>El recorrido es una prueba de sensibilidad. No tiene una probabilidad asociada. En cada ficha se puede consultar el mismo contraste.</p></article>';
 examples();
}
function restaurant(run){
 const rows=D.restaurant.filter(([c])=>run.by[c]?.risk!=null);
 const total=sum(rows,x=>x[1]);
 return {value:sum(rows,([c,w])=>run.by[c].risk*w)/total,total};
}
function timeTable(code){
 const p=profileFor(D,code),n=p.tasks.filter(t=>t[0]>=.5).length;
 if(!n||n===p.tasks.length)return '';
 const high=s=>model.testTime(code,pars[sel],ops,s).risk;
 const a=high(0),b=high(1),cross=(.60-a)/(b-a);
 const note=b>a&&cross>=0&&cross<=1?'El grado alto se alcanza a partir de un '+pct(cross,2)+' del tiempo en ese bloque.':'';
 return '<p>Se mantienen las mismas '+n+' tareas con 50 puntos o más en la base. Se distribuye el tiempo por igual dentro de ese bloque y dentro del resto. El reparto uniforme original asigna un '+pct(n/p.tasks.length,1)+' al primero.</p>'+
 grid(['Tiempo en el primer bloque',...pars.map(x=>x.name),'Grado · '+pars[sel].name],[.4,.6,.8].map(t=>[pct(t,0),...pars.map(p=>pt(model.testTime(code,p,ops,t).risk,2)),level(high(t))]))+
 '<p class="small">'+note+' Los porcentajes son hipotéticos. Solo se modifican la media de tareas y la cobertura en esta prueba, sin cambiar el catálogo.</p>';
}
function examples(){
 const t=runs.map(restaurant);
 $('examples').innerHTML='<article><div class="line"><h2>Dos ejemplos de amenaza tecnológica</h2><span class="cap">Escenario activo · '+pars[sel].name+'</span></div>'+
 grid(['Caso',...pars.map(p=>p.name),'Grado · '+pars[sel].name],[
 ['Restaurante · 10 personas',...t.map(x=>pt(x.value,2)),level(t[sel].value)],
 ['Diseño gráfico · 3 personas',...runs.map(x=>pt(x.special['2166.9'].risk,2)),runs[sel].special['2166.9'].level],
 ['Referencia amplia · diseño y multimedia',...runs.map(x=>pt(x.by[2166].risk,2)),runs[sel].by[2166].level]])+
 '<p class="small">Índices sobre 100. Las empresas se comparan por la media de los perfiles ponderada por personas. El número de empleados por sí solo no aumenta el índice.</p></article>'+
 '<article><h2>Estudio de diseño gráfico</h2><p>Se suponen tres personas con la misma función. La especialidad '+link('2166.9')+' utiliza Graphic Designers (27-1024) para los laboratorios y las diez tareas de '+link('2166')+'. La referencia amplia mezcla tres ocupaciones estadounidenses.</p>'+
 '<h3>Cuánto influye el reparto de la jornada</h3><p>El primer bloque incluye imágenes y animación, conceptos, bocetos, documentación para producción, investigación y gráficos complejos. El resto abarca selección de medios, definición del encargo, supervisión y negociación.</p>'+timeTable('2166.9')+'</article>'+
 '<article><h2>Restaurante en Madrid</h2><p>Se mantiene el reparto aproximado de perfiles de la matriz española de 2024, actividad I5610, tramo de 10 a 19 personas, con patrón de establecimientos de Austria, Polonia y Eslovaquia y referencia británica habilitada. La matriz identifica grupos CIUO, sin identificar especialidades ESCO ni la plantilla concreta del local.</p>'+
 grid(['Principales perfiles','Peso estimado',...pars.map(x=>x.name)],D.restaurant.filter(([c])=>D.profs[c]).slice(0,8).map(([c,w])=>[D.profs[c].name,pct(w,2),...runs.map(x=>pt(x.by[c].risk,2))]))+
 '<p class="small">La media incluye todas las filas con puntuación, un '+pct(t[sel].total,3)+' del peso. Se renormaliza al excluir el resto. Madrid se aproxima con la referencia nacional.</p></article>';
}
function show(title,body){$('title').textContent=title;$('detail').innerHTML=body;if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0}
function link(c){return '<button class="link" data-code="'+c+'">'+esc(c+' · '+(D.profs[c]?.name||D.esco[c].es))+'</button>'}

function benchmarkNote(test){
 const source=(url,title)=>'<a target="_blank" rel="noopener" href="'+esc(url)+'">'+esc(title)+'</a>';
 return '<h3>'+esc(test.area)+' · contraste sin peso</h3><p><strong>'+esc(test.tested)+'</strong> '+esc(test.finding)+'</p><p>'+esc(test.limit)+'</p><p class="small">'+source(test.url,test.source)+(test.extra?' · '+source(test.extra,test.extraTitle):'')+'</p>';
}
function inspect(code){
 const c=code.slice(0,4),p=profileFor(D,code),spec=D.esco[code],r=resultFor(runs[sel],code),a=runs[sel].audit,par=pars[sel];
 let body=spec?'<p class="hint">'+(D.specialLabs[code]?'Esta especialidad conserva las tareas de ':'Esta ocupación ESCO hereda la ficha de ')+link(c)+'. <a target="_blank" rel="noopener" href="https://data.europa.eu/esco/occupation/'+esc(spec.id)+'">Ficha europea</a></p>':'';
 if(spec?.oa)body+='<p><b>OpenAI, marco europeo de 2026.</b> '+esc(spec.oa)+'. Ejemplo cualitativo de esta especialidad, sin ajuste adicional.</p>';
 body+='<p>'+esc(p.en)+' · '+esc(D.families[c[0]].name)+'</p>';
 if(r.kind==='sin estimación')body+='<p class="note">La OIT no puntúa esta categoría y no existen ocupaciones comparables con tareas puntuadas en su familia. La ausencia de cifra no implica exposición nula.</p>';
 else {
  body+='<div class="line"><h2>'+pt(r.risk,2)+' / 100 · '+r.level+'</h2><strong>'+esc(r.evidence)+'</strong></div>';
  if(D.specialLabs[code])body+='<p class="note">Equivalencia ESCO con O*NET '+esc(p.lab.onet+' · '+p.lab.title)+'. Microsoft se observa a seis dígitos y la autonomía se consulta para el código O*NET completo. El grupo CIUO obtiene '+pt(runs[sel].by[c].risk,2)+' puntos. '+(r.mw?'':'Laboratorios desactivados.')+'</p>';
  if(c==='2514')body+='<p class="note">Para el grupo 2514 se usa la referencia informática aproximada 15-1251. La especialidad 2514.4 conserva las tareas del grupo y usa específicamente 51-9162 para control numérico.</p>';
  body+=grid(['Escenario','Avance','Índice','Grado','Cambio','Tareas expuestas'],runs.map((s,i)=>{const u=resultFor(s,code);return [pars[i].name,num(pars[i].advance,1)+' %',pt(u.risk,2),u.level,pt(u.change,2),pct(u.cover,1)]}));
  if(p.refs){
   body+='<p class="note">Media simple de los perfiles con tareas propias del grupo '+p.ancestor+'. No se suma de nuevo. El grado se asigna a la media.</p><p>'+p.refs.map(link).join('<br>')+'</p>';
  }else{
   const l=p.lab;
   body+='<h3>Cómo se construye el índice</h3><p>Capacidad técnica '+pt(r.cap)+' sobre 100 · '+r.hit+' de '+p.tasks.length+' tareas superan o igualan '+num(ops.cut,0)+' puntos · Autonomía '+(r.aw?pt(r.autonomy)+' sobre 100':'sin dato activo')+'.</p>'+
    grid(['Componente','Señal / 100','Peso','Puntos'],[['Capacidad · OIT',r.advancedILO,r.iw],['Capacidad · Microsoft',r.advancedMS,r.mw],['Cobertura · OIT',r.cover,.35],['Autonomía · Anthropic',r.autonomy,r.aw]].map(([k,v,w])=>[k,pt(v,2),pct(w,0),pt((v??0)*w,2)]).concat([['Total','','100 %',pt(r.risk,2)]]))+
   '<p>La base es '+pt(r.risk0,2)+' puntos. En este escenario se multiplican las señales de tarea y la de Microsoft por '+num(1+par.advance/100,3)+', con límite de 100. Se mantiene la autonomía publicada. La cobertura cuenta tareas con el mismo peso. No mide duración ni calidad profesional verificada.</p>'+
   '<p class="hint">Al variar el umbral por tarea entre '+(ops.cut-5)+' y '+(ops.cut+5)+', el índice va de '+pt(r.lo,2)+' a '+pt(r.hi,2)+'. '+(r.stable?'El grado es estable en esta prueba.':'El grado cambia en esta prueba.')+'</p>'+
   '<h3>Qué evidencia hay para este perfil</h3><p>OIT · '+grade(p)+' · media de partida '+pt(mean(p.tasks.map(t=>t[0])),2)+' puntos. Los valores detallados figuran al final.</p>';
   if(l){
    body+='<p>Correspondencia '+l.grade+' · '+esc(l.soc.join(', '))+'. '+(l.soc.length>1?'Se combinan ocupaciones distintas mediante medianas. ':'')+(r.mw?'':'Laboratorios excluidos de este cálculo. ')+'Microsoft aporta una aplicabilidad de '+num(l.ms,4)+' que se lleva al percentil '+pt(l.msRank,2)+' y a '+pt(l.msScale,2)+' puntos en la escala OIT.</p>';
    if(r.mw){
     body+=grid(['Autonomía de Claude · 1 a 5','Chat y Cowork','API'],r.obs.map(([x,y],j)=>[['Abril 2026','Julio 2026','Octubre 2026'][j],num(x,2),num(y,2)]));
     if(r.aw)body+='<p>Autonomía = (media de los canales de octubre con dato − 1) × 25 = '+pt(r.autonomy,2)+' puntos. La escala se refiere a interacciones observadas para estas tareas. El uso de agentes sin intervención humana durante toda la jornada no se observa.</p>';
     if(l.soc.length>1)body+='<details><summary>Desglose de octubre por ocupación SOC</summary>'+grid(['SOC','Chat y Cowork','API'],l.soc.map(k=>[k,num(l.autonomy[k]['claude_ai_2026-10'],2),num(l.autonomy[k]['1p_api_2026-10'],2)]))+'</details>';
    }
    body+='<p>Exposición observada de Anthropic · revisión de diciembre de 2026 '+pct(l.claudeDec,2)+' · publicación de marzo '+pct(l.claude,2)+'. Ambas utilizan registros de 2025 y sirven de contraste.</p>';
   }
   body+=D.benchmarks.filter(t=>t.codes.includes(code)).map(benchmarkNote).join('');
   if(!r.aw)body+='<p class="note">Sin autonomía comparable activa. El peso ausente se devuelve a la media de tareas de la OIT. La falta de datos no implica autonomía nula.</p>';
   if(p.studies)body+='<details><summary>Referencias de consultoras · solo contexto</summary>'+Object.entries(p.studies).map(([k,v])=>'<p><a target="_blank" rel="noopener" href="'+esc(D.studies[k][1])+'">'+esc(D.studies[k][0])+'</a> · '+esc(v[2])+'</p>').join('')+'</details>';
   body+='<details><summary>'+p.tasks.length+' tareas OIT · base y escenario sobre 100</summary>'+p.tasks.map(([v,t,s])=>{let n=clamp(v*(1+par.advance/100));return '<div class="task"><b>'+pt(v)+' → '+pt(n)+'</b><div>'+esc(t)+'<br><small>'+(s==='predicted'?'Predicha':'Reconciliada')+' · '+(n>=ops.cut/100?'Incluida en cobertura':'Bajo el umbral')+'</small></div></div>'}).join('')+'</details>';
   const time=timeTable(code);if(time)body+='<details><summary>Sensibilidad al tiempo por tarea</summary>'+time+'</details>';
  }
 }
 if(linked[c])body+='<details><summary>Ocupaciones ESCO vinculadas ('+linked[c].length+')</summary>'+linked[c].map(link).join('<br>')+'</details>';
 show(code+' · '+(spec?.es||p.name),body);
}
function configure(){
 const field=(id,name,val,min,max,step='any')=>'<label>'+name+'<input type="number" required id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"></label>';
 show('Supuestos de amenaza tecnológica','<form id="form"><p>Avance relativo aplicado a la puntuación de tareas y a Microsoft. El primer escenario conserva la referencia inicial.</p><div class="setup">'+field('a1','Central (%)',pars[1].advance,0,50)+field('a2','Alto (%)',pars[2].advance,0,50)+field('cut','Umbral por tarea / 100',ops.cut,30,80,1)+'</div><div class="checks"><label><input id="labs" type="checkbox" '+(ops.labs?'checked':'')+'> Incluir laboratorios</label><label><input id="close" type="checkbox" '+(ops.close?'checked':'')+'> Admitir cruces cercanos</label></div><p>Los pesos ausentes se devuelven a la media de la OIT. El umbral inicial de 50 puntos es una regla propia. La sensibilidad prueba ±5 puntos.</p><div id="error" role="alert"></div><div class="line"><button type="button" id="reset">Restablecer</button><button type="submit" class="dark">Aplicar y recalcular</button></div></form>');
 $('form').onsubmit=e=>{
  e.preventDefault();
  if(+$('a1').value>+$('a2').value){$('error').textContent='El avance central no puede superar el alto.';return}
  pars[1].advance=+$('a1').value;pars[2].advance=+$('a2').value;
  ops={cut:+$('cut').value,labs:$('labs').checked,close:$('close').checked};
  $('modal').close();solve();
 };
 $('reset').onclick=()=>{pars=clone(defaults);ops=clone(options);$('modal').close();solve()};
}

function download(){
 const csv=makeCSV(D,shown,runs,pars,ops);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='Amenaza_2027_'+$('table').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('family').innerHTML='<option value="">Todas las familias</option>'+Object.entries(D.families).map(([k,p])=>'<option value="'+k+'">'+esc(k+' · '+p.name)+'</option>').join('');
$('edit').onclick=configure;$('closeModal').onclick=()=>$('modal').close();$('export').onclick=download;
$('find').oninput=$('table').onchange=$('support').onchange=$('family').onchange=$('sort').onchange=draw;
$('scenario').onclick=e=>{const b=e.target.closest('button[data-i]');if(b)selectRun(+b.dataset.i)};
$('grades').onclick=e=>{const b=e.target.closest('button[data-grade]');if(b){const g=levels[+b.dataset.grade];filter=filter===g?'clear':g;selectRun(sel)}};
for(const k of filters)$(k).onclick=()=>{filter=k;if(k==='clear')for(const s of ['find','family','support'])$(s).value='';selectRun(sel)};
$('examples').onclick=$('rows').onclick=$('detail').onclick=e=>{const b=e.target.closest('button');if(b?.dataset.code)inspect(b.dataset.code);if(b?.dataset.more){pageSize+=100;paint()}};
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{for(const s of ['work','audit','sensitivity','method'])$(s).hidden=b.dataset.page!==s;for(const x of document.querySelectorAll('nav button'))x.classList.toggle('on',x===b)};
solve();
