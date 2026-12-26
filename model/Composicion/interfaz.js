const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const simplify=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f. ]/g,'');
const nf=[0,1,2,3,4].map(n=>new Intl.NumberFormat('es-ES',{minimumFractionDigits:n,maximumFractionDigits:n,useGrouping:'always'}));
const fmt=(x,n=0)=>x==null?'—':nf[n].format(x);
const pc=(x,n=2)=>x==null?'—':(x>0&&x*100<10**(-n)?'&lt;'+fmt(10**(-n),n):fmt(100*x,n))+' %';
const options=(id,list,value)=>{$(id).innerHTML=list.map(([k,n])=>'<option value="'+esc(k)+'">'+esc(n)+'</option>').join('');$(id).value=list.some(([k])=>String(k)===String(value))?value:list[0]?.[0]??''};
const grid=(titles,rows,pick=-1)=>'<div class="scroll"><table><thead><tr>'+titles.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<td'+(i===pick?' class="select"':'')+'>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const flags=([v,f])=>v==null?(f.includes('C')?'Confidencial':'Sin cifra publicada'):Object.entries({e:'Estimación',p:'Provisional',u:'Baja fiabilidad',d:'Otra definición',b:'Ruptura'}).filter(([a])=>f.includes(a)).map(t=>t[1]).join(' · ')||'Publicado';
const tile=(name,val,txt)=>'<div><span class="cap">'+esc(name)+'</span><b>'+val+'</b><small>'+esc(txt)+'</small></div>';
const fixed=new Map(),catalog={...Object.fromEntries(D.jobs.map((c,i)=>[c,D.names[i]])),...D.exact};
const labelFor=k=>k+' · '+catalog[k];
$('catalog').innerHTML=Object.keys(catalog).map(k=>'<option value="'+esc(labelFor(k))+'"></option>').join('');
const knownTotal=()=>sum([...fixed.values()]);
function showFixed(){
 $('fixedList').innerHTML=[...fixed].map(([k,n])=>'<button data-remove="'+k+'">'+esc(n+' × '+labelFor(k))+' ×</button>').join('');
}
$('fixedList').onclick=e=>{const code=e.target.dataset.remove;if(code){fixed.delete(code);refresh()}};
$('addEntry').onclick=()=>{
 const key=$('jobEntry').value.trim().split(' ')[0],n=+$('countEntry').value;
 let error='';
 if(!N||!ext)error='Indica la plantilla y activa el detalle británico.';
 else if(!Object.hasOwn(catalog,key))error='Selecciona una profesión del listado.';
 else if(!Number.isSafeInteger(n)||n<1||knownTotal()+n>N)error='La cantidad debe ser entera, positiva y caber en la plantilla.';
 else if([...fixed.keys()].some(k=>k===key||k.startsWith(key+'.')||key.startsWith(k+'.')))error='Retira antes la fila coincidente, para evitar contar dos veces a la misma persona.';
 $('entryError').textContent=error;
 if(error)return;
 fixed.set(key,n);$('jobEntry').value=$('countEntry').value='';refresh();
};
function personalize(z){
 const skip=new Set([...fixed.keys()].map(k=>k.slice(0,4)));
 const remaining=N-knownTotal();
 const residual=z.p.map((v,i)=>skip.has(m.jobs[i])?0:v);
 const mass=sum(residual);
 if(remaining&&mass<=1e-12)return null;
 const p=residual.map(x=>mass?x/mass*(remaining/N):0);
 for(const [code,n] of fixed){
  let j=m.jobs.indexOf(code);
  if(j<0){j=m.jobs.length;m.jobs.push(code);labels.push(catalog[code]);p.push(0)}
  p[j]=n/N;
 }
 const major=zeros(9);p.forEach((v,i)=>major[+m.jobs[i][0]-1]+=v);
 return {...z,p,major,custom:true,source:knownTotal()+' personas indicadas y '+remaining+' estimadas'};
}
let N=null,transfer=true,y,g,c,s,m,states,q,ext,labels,ordered;
function resetYear(){
 y=+$('yr').value;
 const n=4-y;
 options('level',[1,2,3,4].slice(0,n).map((i,j)=>[i,['Sección · 1 letra','División · 2 dígitos','Grupo · 3 dígitos','Clase · 4 dígitos'][j]]),n);
 $('search').value='';selectActs(y?'N692':'M6920');
}
function selectActs(prefer){
 const key=simplify($('search').value),l=+$('level').value;
 let list=Object.entries(D.years[y].names).filter(([code,t])=>code.length===(l===1?1:l+1)&&simplify(code+' '+t).includes(key)).sort(([a],[b])=>a.localeCompare(b));
 options('act',list.map(([k,t])=>[k,k+' · '+t]),prefer||$('act').value);
 refresh();
}
function refresh(){
 $('example').value='';
 y=+$('yr').value;g=$('geo').value;s=+$('size').value;c=$('act').value;ext=$('uk').checked;
 const salaried=+$('staff').value,owners=+$('owners').value;
 const auto=$('staff').value!==''||$('owners').value!=='';
 transfer=$('transfer').checked;
 showFixed();$('entryError').textContent='';
 const bad=[$('staff'),$('owners')].some(e=>e.validity?.badInput)||auto&&(![salaried,owners,salaried+owners].every(x=>Number.isSafeInteger(x)&&x>=0)||salaried+owners<1);
 $('problem').textContent=bad?'Indica cantidades enteras sin decimales y al menos una persona en total.':'';
 $('data').hidden=!c||bad;$('size').disabled=auto;
 if(bad)return;
 N=auto?salaried+owners:null;
 if(auto){s=salaried===0&&owners===1?13:sizeFor(N);$('size').value=s}
 if(!auto&&s===13)N=1;
 $('none').hidden=!!c;if(!c)return;
 if(fixed.size&&(!ext||!N||N<knownTotal())){
  $('problem').textContent='Hay '+knownTotal()+' personas indicadas. Revisa la plantilla, el detalle británico o retira sus filas.';
  $('fixedBox').open=true;$('data').hidden=true;return;
 }
 m=engine(D,y,g,ext,transfer);states=sizes.map((_,i)=>m.query(c,i));q=states[s];
 labels=m.jobs.map((j,i)=>j.endsWith('xx')?'Sin desglose en '+D.fam[+j[0]-1].toLowerCase():ext?D.names[i]:D.sub[j]);
 if(fixed.size&&!q.empty){
  q=personalize(q);
  if(!q){$('data').hidden=true;$('problem').textContent='Indica los perfiles restantes. No queda una referencia para repartirlos.';return}
 }
 ordered=m.jobs.map((_,i)=>i).filter(i=>q.p[i]>0).sort((a,b)=>q.p[b]-q.p[a]);
 $('title').textContent=c+' · '+D.years[y].names[c];
 const [ent,emp]=q.facts,o=q.r.origin;
 const grade=!ext?'Solo UE':o.aggregate?'Agregado':!o.own?'Heredada':o.visible>=5&&o.visible>o.low?'Mayor detalle':'Muestra limitada';
 const detail=!ext?'Hasta 2 dígitos CIUO':o.aggregate?q.r.direct+' de '+q.r.count+' ramas finales con datos británicos':o.own?o.visible+' celdas, '+o.low+' con muestra pequeña':'Sin muestra específica del subtipo';
 const loss=ext?sum(q.p.slice(D.jobs.length,D.jobs.length+9)):null;
 $('cards').innerHTML=tile('Empresas · Eurostat',fmt(ent[0]),flags(ent))+tile('Ocupados · Eurostat',fmt(emp[0]),flags(emp))+tile('Ocupados por empresa',ent[0]&&emp[0]!=null?fmt(emp[0]/ent[0],1):'—','Media del colectivo seleccionado')+tile('Referencia profesional',q.empty?'Sin base':grade,detail);
 const k=impact(D,m.jobs,q);
 const name=N!=null?fmt(N)+' '+(N===1?'persona':'personas'):sizes[s];
 $('risk').innerHTML=tile('Amenaza media ponderada',k.mean==null?'—':fmt(100*k.mean,2)+' / 100','2027 · por persona con índice')+
 tile('Plantilla de referencia',esc(name),N?sizes[s]:'Elige una empresa o un tramo')+
 tile('Empleo identificado',ext&&!q.empty?pc(k.covered):'—',ext&&!q.empty?fmt(100*k.inherited,2)+' % con puntuación heredada':'Se necesita detalle CIUO de cuatro dígitos')+
 tile('Alta o crítica · secundario',pc(k.high),'Cuota del total con ≥ 60 puntos');
 $('basis').textContent=(s||q.custom?q.source+'. ':'')+'Índice tecnológico central de 2027. No predice despidos. Las fracciones son medias entre empresas comparables. '+(s===13?'La aproximación por cuenta propia sustituye al ajuste de tamaño. ':'')+(auto&&!salaried&&owners>1?'Varios socios sin asalariados comparten la referencia de su tamaño. ':'')+(s===3?'50–249 comparte una sola referencia. ':'');
 const dk=parents(c).find(key=>m.geo.demo[key]?.some(row=>row[0][0]!=null));
 $('demo').innerHTML=dk?'<p>Demografía empresarial de 2024 · '+esc(dk+' · '+D.years[y].names[dk])+'. Los tramos se definen por asalariados. Las cifras se refieren a esta actividad de referencia completa.</p>'+grid(['Asalariados','Empresas','Ocupados','Asalariados totales'],m.geo.demo[dk].map((row,i)=>[['0','1–4','5–9','10 o más'][i],...row.map(([v,f])=>fmt(v)+' '+esc(f))])):'<p>Sin desglose demográfico comprobado para esta actividad y año.</p>';
 $('msg').textContent=q.empty?'Eurostat registra cero empresas u ocupados en esta selección. No se asigna una composición.':(ext?'Estimación de la composición del empleo. No mide la probabilidad de encontrar un perfil en una empresa individual. '+(loss>.00005?'Sin desglose a cuatro dígitos para el '+fmt(100*loss,2)+' % del empleo. ':''):'Modo solo UE. Se muestran 40 subgrupos posibles. El reparto dentro de cada gran grupo es nacional, sin evidencia europea suficiente a cuatro dígitos. ')+(s&&s!==13?'El ajuste por tamaño usa el patrón de empleo de '+q.info.reference+'. ':'')+(s&&s!==13&&c.length===5?'Eurostat no publica el recuento por tamaño para esta clase. ':'')+(y?'Para 2025 se emplean referencias profesionales de 2026 y correspondencias con NACE 2.':'');
 if(!q.empty&&ext){
  const base=impact(D,m.jobs,states[s]);
  if(q.custom)$('msg').textContent='Plantilla personalizada · '+knownTotal()+' de '+N+' personas indicadas. Referencia sectorial sin personalizar · '+(base.mean==null?'sin índice':fmt(100*base.mean,2)+' / 100')+'. Las comparaciones por tamaño mantienen el modelo sectorial.';
  if(!o.aggregate&&grade!=='Mayor detalle'&&knownTotal()!==N)$('msg').textContent+=' '+grade+' · '+detail+'.';
  if(k.covered<.99995&&!q.custom)$('msg').textContent+=' La media excluye el '+fmt(100*(1-k.covered),2)+' % sin puntuación. La cobertura no mide exactitud.';
 }
 $('save').disabled=states.every(x=>x.empty);$('find').value='';$('group').value='';
 draw();compareSizes();trace();
}
function support(i,z=q){
 if(z.custom&&fixed.has(m.jobs[i]))return "Plantilla indicada";
 if(!ext)return 'Subgrupo nacional';
 const o=q.r.origin;
 if(m.jobs[i].endsWith('xx'))return 'Sin identificación';
 if(o.aggregate)return 'Agregado de subtipos';
 if(q.r.deep[i])return y?'Equivalencia NACE':'Clase británica';
 return 'Referencia de '+o.tier;
}
function draw(){
 const key=simplify($('find').value),group=$('group').value;
 const ids=q.empty?[]:ordered.filter(i=>(!group||m.jobs[i][0]===group)&&simplify(m.jobs[i]+' '+labels[i]+' '+D.fam[+m.jobs[i][0]-1]).includes(key));
 const k=impact(D,m.jobs,q);
 const top=q.p[ordered[0]]||1;
 $('summary').textContent=q.empty?'Sin base':ids.length+' filas · '+fmt(100*sum(ids.map(i=>q.p[i])),2)+' % del empleo';
 $('jobs').innerHTML=ids.length?grid(['CIUO / ESCO · perfil','Referencia','% estimado',N?'Personas esperadas':'Por 1.000 ocupados','Amenaza / 100','Aporte a la media','Base del índice'],ids.map(i=>[esc(m.jobs[i]+' · '+labels[i])+'<span>'+esc(D.fam[+m.jobs[i][0]-1])+'</span>',esc(support(i)),'<div class="rail"><i style="width:'+(q.p[i]/top*100)+'%"></i></div><b class="strong">'+pc(q.p[i])+'</b>',N&&q.p[i]*N<.005?'&lt;0,01':fmt(q.p[i]*(N||1000),N?2:1),D.score[m.jobs[i]]?fmt(100*D.score[m.jobs[i]][0],1):'—',k.covered&&D.score[m.jobs[i]]?fmt(100*q.p[i]*D.score[m.jobs[i]][0]/k.covered,2):'—',esc(D.score[m.jobs[i]]?.[1]||'—')])):'<p class="barline">Sin perfiles asignados en esta selección.</p>';
}
function compareSizes(){
 const order=m.jobs.map((_,i)=>i).filter(i=>states[0].p[i]>0).sort((a,b)=>states[0].p[b]-states[0].p[a]);
 $('compare').innerHTML='<article><h2>Qué cambia con el tamaño empresarial</h2><p>Compara los cuatro tramos generales y sus subdivisiones. Las columnas se solapan. El autónomo se modela aparte. Los perfiles compartidos mantienen la misma proporción dentro del tramo.</p>'+grid(['CIUO · perfiles',...sizes],order.map(i=>[esc(m.jobs[i]+' · '+labels[i]),...states.map(z=>z.empty?'—':pc(z.p[i]))]),s+1)+'</article>';
}
function trace(){
 const o=q.r.origin,src=m.geo.lfs[c[0]];
 const lib=ext?engine(D,y,g,false,transfer).query(c,s):null;
 $('trace').innerHTML='<article><h2>1. Sector '+c[0]+' · '+esc(D.years[y].names[c[0]])+'</h2><p>Ocupados de la encuesta de población activa, en miles. '+(y?'Media de los tres primeros trimestres de 2026.':'Media anual de 2024.')+' El modelo pasa estas cifras a asalariados, completa huecos con el patrón UE y ajusta las ocupaciones a los totales nacionales de Eurostat. Hay '+q.anchor.missing+' grupos sin cifra y '+q.anchor.low+' cifras de baja fiabilidad. Peso de la distribución nacional completada '+pc(q.anchor.weight,1)+'.</p>'+
 grid(['Gran grupo','Miles LFS','Marca','Sector ajustado','Actividad sin tamaño','Selección','Solo UE'],D.fam.map((t,i)=>[esc((i+1)+' · '+t),fmt(src[i][0],1),esc(src[i][1]||'—'),pc(q.anchor.p[i]),pc(q.prior[i]),pc(q.major[i]),pc(lib?lib.major[i]:q.major[i])]),5)+
 '<h2>2. Referencias por actividad</h2><p>'+ (o.aggregate?'Agregación de '+q.r.count+' ramas finales de la clasificación, ponderadas por empleo.':('Divisiones originales usadas por la OIT · '+esc(o.divCodes.join(', ')||'ninguna')+'. Países y años disponibles · '+esc(o.refs.join(', ')||'sin cruce')+'. '+(o.domestic?'Incluye referencia nacional.':'Se usa la referencia agrupada disponible.')) )+'</p><p>'+ (q.r.approx?'Se aproximan algunos pesos de empleo por falta de detalle en los totales de las ramas.':'Los pesos de las ramas de esta ruta proceden de las cifras de empleo publicadas.')+'</p>'+
 (ext&&!o.aggregate?'<p>La encuesta británica aporta '+o.visible+' celdas numéricas, '+o.low+' con muestra pequeña, y marca '+o.hidden+' con muestra insuficiente. Códigos SIC considerados · '+esc(o.old.join(', ')||'ninguno')+'. Peso específico antes de la calibración '+pc(o.alpha)+' frente al nivel de '+o.tier+'.</p>':'')+
 '<h2>3. Ajuste por tamaño</h2><p>Referencia de empleo SBS · '+esc(q.info.reference)+'. El reparto de los cuatro tamaños vuelve al resultado conjunto cuando se pondera por la columna de empleo utilizada. Las filas con datos suprimidos permanecen sin recuento.</p>'+
 grid(['Tamaño','Empresas','Ocupados','Peso en empleo','Fuente SES'],sizes.slice(1,5).map((t,i)=>[t,...states[i+1].facts.map(([v])=>fmt(v)),pc(q.info.weights[i]),esc(q.ses.refs[i])]))+
 grid(['Detalle','Referencia','Peso dentro del tramo','Amenaza / 100','Alta o crítica'],states.slice(5).map((z,i)=>{const imp=impact(D,m.jobs,z);return [sizes[i+5],esc(z.source),pc(z.part),imp.mean==null?'—':fmt(100*imp.mean,2),pc(imp.high)]}))+
 '<p class="small">La comparación «Solo UE» vuelve a calcular la matriz sin el Reino Unido. Al hacerlo desaparece el detalle de cuatro dígitos de las profesiones.</p></article>';
}
function download(){
 const out=[['territorio','año_actividad','actividad','nombre','tamaño','empresas','ocupados','fuente_tamaño','CIUO_o_ESCO','perfil','porcentaje_simulado','incluye_UK','estado','ajuste','plantilla_seleccionada','personas_esperadas','amenaza_perfil_puntos','base_indice','amenaza_media_puntos','alta_critica_pct_total','cobertura_pct','aporte_media_puntos']];
 states.forEach((v,t)=>{
  if(t===s)v=q;
  const k=impact(D,m.jobs,v),num=x=>x==null?'':x.toFixed(8).replace('.',','),pct=x=>x==null?'':num(x*100);
  const list=v.empty?[-1]:m.jobs.map((j,i)=>i).filter(i=>v.p[i]>0);
  for(const i of list)out.push([g,2024+y,c,D.years[y].names[c],sizes[t],v.facts[0][0],v.facts[1][0],t&&t!==13?v.info.reference:'',m.jobs[i],labels[i],i===-1?'':(100*v.p[i]).toFixed(8).replace('.',','),ext?'sí':'no',v.empty?'sin base':support(i,v),v.source,t===s?N:null,t===s&&N&&i>=0?num(N*v.p[i]):'',pct(D.score[m.jobs[i]]?.[0]),D.score[m.jobs[i]]?.[1],pct(k.mean),pct(k.high),v.empty||!ext?'':pct(k.covered),k.covered&&D.score[m.jobs[i]]?pct(v.p[i]*D.score[m.jobs[i]][0]/k.covered):'']);
 });
 const text=out.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(';')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));a.download=['Composicion',g,2024+y,c,ext?'con_UK':'solo_UE'].join('_')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
options('geo',Object.entries(D.countries),EU);options('size',sizes.map((n,i)=>[i,n]),0);options('group',[['','Todos los grupos'],...D.fam.map((t,i)=>[i+1,(i+1)+' · '+t])],'');
$('yr').onchange=resetYear;$('level').onchange=()=>{$('search').value='';selectActs()};
$('search').oninput=()=>selectActs();for(const id of ['uk','geo','act','size','transfer'])$(id).onchange=refresh;
$('staff').oninput=$('owners').oninput=refresh;
options('example',[['','Seleccionar ejemplo…'],...D.examples.map(([name,code,n])=>[code,name+' · '+n+' personas'])],'');
$('example').onchange=()=>{
 const row=D.examples.find(r=>r[1]===$('example').value);
 if(!row)return;
 const [name,code,n]=row;
 fixed.clear();$('jobEntry').value=$('countEntry').value='';
 if(code==='M7410')fixed.set('2166.9',+n);
 $('fixedBox').open=fixed.size>0;
 $('yr').value='0';$('geo').value='ES';$('transfer').checked=$('uk').checked=true;
 $('owners').value='';$('staff').value=n;
 y=0;options('level',[[1,'Sección · 1 letra'],[2,'División · 2 dígitos'],[3,'Grupo · 3 dígitos'],[4,'Clase · 4 dígitos']],4);
 $('search').value='';selectActs(code);$('example').value=code;
};
$('clear').onclick=()=>{fixed.clear();$('jobEntry').value=$('countEntry').value='';$('staff').value=$('owners').value='';$('size').value='0';refresh()};
$('save').onclick=download;$('find').oninput=$('group').onchange=draw;
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{for(const t of ['mix','compare','trace','method'])$(t).hidden=t!==b.dataset.tab;for(const x of document.querySelectorAll('nav button'))x.classList.toggle('on',x===b)};
resetYear();
