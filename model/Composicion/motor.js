'use strict';
const EU='EU27_2020',sum=a=>a.reduce((s,n)=>s+n,0),zeros=n=>Array(n).fill(0);
const norm=a=>{let s=sum(a);return s?a.map(v=>v/s):zeros(a.length)};
const mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
const weighted=(rows,w)=>{const a=zeros(rows[0].length);rows.forEach((v,j)=>{if(w[j])for(let i=0;i<v.length;i++)a[i]+=v[i]*w[j]});return a};
const parents=c=>[c,c.slice(0,4),c.slice(0,3),c[0]].filter((s,i,a)=>a.indexOf(s)===i);
const sizes=['Todos los tamaños','Micro · 0–9','Pequeña · 10–49','Mediana · 50–249','Grande · 250 o más',
 '1 ocupado','2–4','5–9','10–19','20–49','250–499','500–999','1.000 o más','Autónomo sin asalariados'];
const bands={1:[5,6,7],2:[8,9],4:[10,11,12]};
function sizeFor(n){
 if(!Number.isSafeInteger(n)||n<1)throw Error('Indica un total positivo de ocupados');
 return n===1?5:n<=4?6:n<=9?7:n<=19?8:n<=49?9:n<=249?3:n<=499?10:n<=999?11:12;
}
function impact(D,jobs,z){
 let covered=0,high=0,score=0,inherited=0;
 if(!z.empty)z.p.forEach((v,i)=>{
  const a=D.score[jobs[i]];if(!a)return;
  covered+=v;score+=v*a[0];if(a[0]>=.60)high+=v;
  if(a[1]!=='directa'&&a[1]!=='ESCO propia')inherited+=v;
 });
 return {mean:covered?score/covered:null,high:covered?high:null,covered:Math.min(1,covered),inherited};
}

function rake(rows,w,target){
 let v=rows.map(a=>norm(a.map((x,j)=>target[j]>0?Math.max(x,1e-10):0)));
 for(let n=0;n<1600;n++){
  let col=weighted(v,w);
  if(Math.max(...col.map((x,j)=>Math.abs(x-target[j])))<1e-10)return v;
  const ratio=col.map((x,j)=>x>0?target[j]/x:0);
  v=v.map(a=>norm(a.map((x,j)=>x*ratio[j])));
 }
 throw Error('No converge la calibración');
}
// Ajuste iterativo de las ramas de una sección a sus cuotas por ocupación. Si las ramas no
// pueden sumar esas cuotas, cada una recibe la menor parte del reparto de la sección que lo permite.
function calibrate(rows,w,target){
 const support=weighted(rows,w),ids=target.map((v,j)=>j).filter(j=>target[j]>0),k=ids.length;
 const goal=Float64Array.from(ids,j=>target[j]);
 for(const share of [0,.01,.025,.05,.1,.2,.4,.7,1]){
  const seed=rows.map(a=>Float64Array.from(ids,j=>(1-share)*(support[j]?a[j]:1e-12)+share*target[j]));
  const c=new Float64Array(k).fill(1),total=new Float64Array(rows.length);
  for(let n=0;n<1500;n++){
   const col=new Float64Array(k);
   seed.forEach((a,r)=>{
    let t=0;for(let j=0;j<k;j++)t+=a[j]*c[j];
    total[r]=t;const f=t?w[r]/t:0;
    if(f)for(let j=0;j<k;j++)col[j]+=a[j]*c[j]*f;
   });
   let error=0;for(let j=0;j<k;j++)error=Math.max(error,Math.abs(col[j]-goal[j]));
   if(error<1e-10&&total.every(t=>t>0)){
    const out=seed.map(a=>{const v=zeros(target.length);ids.forEach((id,j)=>{v[id]=a[j]*c[j]});return norm(v)});
    return {rows:out,share};
   }
   for(let j=0;j<k;j++)if(col[j]>0)c[j]*=goal[j]/col[j];
  }
 }
 throw Error('No converge la calibración');
}
function engine(D,y,g,external=true,transfer=true,adjusted=true){
 const year=D.years[y],geo=year.geo[g],eu=year.geo[EU],codes=Object.keys(year.names),uk=D.uk[y],ilo=D.ilo[y];
 const sub=Object.keys(D.sub).sort(),jobs=external?D.jobs.concat(D.fam.map((_,i)=>(i+1)+"xx")):sub,F=jobs.map(k=>+k[0]-1);
 const byFamily=a=>{let z=zeros(9);a.forEach((n,i)=>z[F[i]]+=n);return z};
 const members=Object.keys(D.countries).filter(k=>k!==EU);
 const children={},cache={},anchors={},sizeCache={};
 for(let c of codes)if(c.length>1)(children[c.length===3?c[0]:c.slice(0,-1)]??=[]).push(c);
 function anchor(s){
  const row=geo.lfs[s],ref=eu.lfs[s],e=norm(ref.map(([v])=>v||0));
  const observed=row.map(([v])=>v||0),available=sum(observed);
  const missing=row.map(([v])=>v==null);
  const nonCovered=Math.max(0,(geo.totals[s]||available)-available);
  const shares=norm(e.map((x,i)=>missing[i]?x:0));
  const filled=observed.map((v,i)=>v+shares[i]*nonCovered);
  let usable=available>0&&geo.totals[s]!=null;
  const weight=usable?Math.min(1,available/Math.max(1,geo.totals[s])):0;
  let p=usable?mix(e,norm(filled),weight):e;
  if(g===EU)p=e;
  return {p,missing:missing.filter(Boolean).length,low:row.filter(([v,f])=>v!=null&&f.includes('u')).length,weight,available};
 }
 function cellWeights(group){
  const rows=group.map(c=>geo.act[c][1][0]);
  if(rows.every(x=>x!=null)&&sum(rows)>0)return [norm(rows),'local'];
  const ukFree=group.map(c=>eu.act[c][1][0]??sum(members.map(k=>year.geo[k].act[c][1][0]||0)));
  const base=sum(ukFree)||1;
  const q=ukFree.map(v=>v||base/Math.max(group.length,1));
  const mult=sum(rows.map(v=>v||0))/Math.max(1,sum(q.map((v,i)=>rows[i]!=null?v:0)))||1;
  const vals=rows.map((v,i)=>v??q[i]*mult);
  return [sum(vals)?norm(vals):norm(q),'aproximada'];
 }
 function subShares(source){
  const r={};
  for(let f=1;f<=9;f++){
   const keys=sub.filter(c=>+c[0]===f);
   const v=keys.map(k=>source.sub[k][0]);
   const all=keys.map(k=>eu.sub[k][0]??0);
   const scale=sum(v.map(x=>x??0))/Math.max(1,sum(all.map((x,i)=>v[i]!=null?x:0)))||1;
   let probs=norm(v.map((x,i)=>x??all[i]*scale));
   if(!sum(probs))probs=norm(all);
   keys.forEach((k,i)=>r[k]=probs[i]);
  }
  return r;
 }
 const localSub=external?null:subShares(geo);
 const pooled={};
 function iloDiv(d){
  if(pooled[d])return pooled[d];
  const vectors=[];
  let local=null,record=[];
  for(const [k,[yr,all]] of Object.entries(ilo)){
   const r=all[d];if(!r)continue;
   const a=zeros(9).map((_,i)=>r[i+1]?r[i+1][0]*(r[i+1][1]?.5:1):0);
   if(sum(a)<=0)continue;
   vectors.push(a);record.push(k+' '+yr);
   if(k===g)local=a;
  }
  if(!vectors.length)return null;
  let totals=weighted(vectors,vectors.map(()=>1)),p=norm(totals);
  const w=local?sum(local)/(sum(local)+50):0;
  if(w)p=mix(p,norm(local),w);
  return pooled[d]={p,record,w};
 }
 function reference(c){
  const bare=c.slice(1),key=external?uk[bare]:null;
  const old=y?(D.bridge[bare]||[...new Set(Object.keys(D.bridge).filter(x=>x.startsWith(bare)).flatMap(x=>D.bridge[x]))]):[bare];
  const divCodes=[...new Set(old.map(x=>x.slice(0,2)))];
  const items=divCodes.map(iloDiv).filter(Boolean);
  const ref=items.length?norm(weighted(items.map(r=>r.p),items.map(()=>1))):null;
  const origin={old,divCodes,refs:[...new Set(items.flatMap(q=>q.record))],domestic:items.some(t=>t.w>0)};
  if(!external)return {origin,ref};
  function expand(record){const out=zeros(jobs.length);if(record)for(const [i,n] of record[0])out[i]=n;return out}
  const deep=expand(key);
  let parent=weighted(divCodes.map(x=>expand(uk['D'+x])).concat([zeros(jobs.length)]),divCodes.map(()=>1).concat([0]));
  let tier='división';
  const tau=D.validation.tau,own=sum(deep),alpha=own/(own+tau);
  if(!y&&!own&&bare.length===4){
   const group=expand(uk[bare.slice(0,3)]);
   if(sum(group)>0){
    parent=mix(norm(parent),norm(group),sum(group)/(sum(group)+tau));tier='grupo';
   }
  }
  if(!sum(parent))tier='sin desglose';
  const q=mix(norm(parent),norm(deep),alpha);
  Object.assign(origin,{tier,alpha,visible:(key?.[1]||0)+(key?.[2]||0),low:key?.[2]||0,hidden:key?.[3]||0,own});
  return {origin,ref,q,deep,parent};
 }
 function leafPrior(c,A){
  const {origin,ref,q,deep,parent}=reference(c);
  const base=ref?mix(A.p,ref,.75):A.p;
  let major=base,raw;
  if(external){
   const f=byFamily(q);
   const wt=origin.alpha*.55;
   major=mix(base,f,wt);
   if(!ref)major=sum(f)?mix(A.p,f,.6):A.p;
   // El nivel nacional por subgrupo se ajusta después, con toda la sección (occupations).
   raw=q.slice();
  }else raw=jobs.map(k=>localSub[k]);
  major=mix(major,A.p,.025);
  return {c,origin,major,raw,deep,parent,backing:external?byFamily(q):null};
 }
function condition(rec,major){
  const a=rec.raw.slice(),s=byFamily(a);
  rec.unresolved=s.map((n,j)=>n===0&&major[j]>0);
  if(external){
   for(let f=0;f<9;f++)if(rec.unresolved[f])a[D.jobs.length+f]=1;
  }
  // No multiplicar una profesión heredada para cubrir toda una familia sin señal.
  if(external&&rec.origin.own){
   const evidence=byFamily(rec.deep);
   for(let f=0;f<9;f++){
    if(evidence[f]||!s[f]||!major[f])continue;
    const support=rec.backing[f];
    if(major[f]>support)a[D.jobs.length+f]=s[f]*(major[f]/support-1);
   }
  }
  const total=byFamily(a);
  return a.map((v,i)=>total[F[i]]?v*major[F[i]]/total[F[i]]:0);
 }
 // Cuotas de la sección que cumplen los totales de asalariados de Eurostat (ajustar.py).
 function occupations(s,base){
  const ad=D.adjust[y][g];
  if(ad.shares){const t=zeros(jobs.length);for(const [i,v] of ad.shares[s])t[i]=v;return norm(t)}
  const p=ad.major[s],own=byFamily(base),t=zeros(jobs.length),known=zeros(9),scaled=zeros(9);
  base.forEach((v,i)=>{
   if(!own[F[i]])return;
   t[i]=v/own[F[i]]*p[F[i]];
   if(i<D.jobs.length){known[F[i]]+=t[i];t[i]*=ad.factor[jobs[i].slice(0,2)];scaled[F[i]]+=t[i]}
  });
  for(let i=0;i<D.jobs.length;i++)if(scaled[F[i]])t[i]*=known[F[i]]/scaled[F[i]];
  own.forEach((v,f)=>{if(!v)t[D.jobs.length+f]=p[f]});
  return norm(t);
 }
 function sector(s){
  if(cache[s])return;
  const A=anchors[s]=anchor(s),leaves=[],tree={};
  function descend(c,w,approx){
   if(!children[c]){
    let z=leafPrior(c,A);z.mass=w;z.approx=approx;leaves.push(z);return;
   }
   const [weights,kind]=cellWeights(children[c]);
   tree[c]=weights;children[c].forEach((k,i)=>descend(k,w*weights[i],approx||kind!=='local'));
  }
  descend(s,1,false);
  const m=rake(leaves.map(z=>z.major),leaves.map(z=>z.mass),A.p);
  if(external){
   // Mantener el margen de la división, redistribuyendo solo entre sus ramas.
   const byDivision={};
   leaves.forEach((z,i)=>(byDivision[z.c.slice(0,3)]??=[]).push(i));
   for(const ids of Object.values(byDivision)){
    const w=norm(ids.map(i=>leaves[i].mass));
    if(ids.length<2||!sum(w))continue;
    const target=weighted(ids.map(i=>m[i]),w);
    const seed=ids.map(i=>{
     const z=leaves[i];
     return z.origin.own?mix(m[i],norm(byFamily(z.deep)),D.validation.within.extra*z.origin.alpha):m[i];
    });
    const v=rake(seed,w,target);
    ids.forEach((i,j)=>{m[i]=v[j]});
   }
  }
  leaves.forEach((z,i)=>{z.p=condition(z,m[i]);delete z.raw});
  if(external&&adjusted&&D.adjust){
   const w=leaves.map(z=>z.mass),target=occupations(s,weighted(leaves.map(z=>z.p),w));
   const fit=calibrate(leaves.map(z=>z.p),w,target);
   fit.rows.forEach((p,i)=>{leaves[i].p=p;leaves[i].origin.shared=fit.share});
   A.p=byFamily(target);
  }
  leaves.forEach(z=>{cache[z.c]=z});
  function combine(c){
   if(cache[c])return cache[c];
   const rows=children[c].map(combine),p=weighted(rows.map(x=>x.p),tree[c]);
   return cache[c]={c,p,approx:rows.some(z=>z.approx),mass:sum(rows.map(z=>z.mass)),count:sum(rows.map(z=>z.count||1)),direct:sum(rows.map(z=>z.direct??Number(!!z.origin.own))),origin:{aggregate:true}};
  }
  combine(s);
 }
 const clean=v=>v.every(n=>n!=null)&&sum(v)>0;
 function sizeInfo(c){
  const z=geo.size[c];
  let reference,weights;
  for(let k of parents(c)){
   for(let h of [...new Set([g,EU])]){
    const v=year.geo[h].size[k]?.map(row=>row[1][0]);
    if(v&&clean(v)){reference=h+' · '+k;weights=norm(v);break}
   }
   if(weights)break;
  }
  if(!weights&&clean(geo.econ)){weights=norm(geo.econ);reference=g+' · conjunto empresarial'}
  if(!weights){
   const pool=members.map(k=>year.geo[k].econ).filter(clean);
   weights=norm(weighted(pool,pool.map(()=>1)));reference='Países UE · conjunto empresarial';
  }
  return {z,weights,reference};
 }
 function sesMatrix(){
  const groups=[],refs=[];
  for(let i=0;i<4;i++){
   let a=D.ses[g][i];
   if(clean(a)){refs.push(g)}
   else if(clean(D.ses[EU][i])){a=D.ses[EU][i];refs.push(EU)}
   else {
    const pool=members.filter(k=>clean(D.ses[k][i]));
    a=weighted(pool.map(k=>D.ses[k][i]),pool.map(()=>1));refs.push(pool.join(', '));
   }
   groups.push(norm(a));
  }
  return {groups,refs};
 }
 const ses=sesMatrix();
 const officialEmpty=f=>!!f?.some(([n])=>n===0);
 const noFacts=[[null,''],[null,'']];
 // El cruce OIT es por establecimiento. La transferencia solo se usa si pasa la prueba externa.
 const details=D.iloSizes[y].map((rows,i)=>{
  const own=rows[g],pool=Object.values(rows).map(a=>a[1]);
  if(!own&&(!i||!transfer))return null;
  const table=own?own[1]:pool[0].map((_,j)=>weighted(pool.map(t=>norm(t[j])),pool.map(()=>1/pool.length)));
  return {rows:table,w:own?norm(table.map(sum)):norm(pool[0].map((_,j)=>sum(pool.map(t=>sum(t[j])/sum(t.map(sum)))))),
   source:'OIT · '+(own?g+' '+own[0]:'transferencia de '+Object.entries(rows).map(([k,a])=>k+' '+a[0]).join(', '))};
 });
 const big=[g,EU].find(h=>D.ses[h].slice(4).every(clean));
 const ownGeo=[g,EU].find(h=>year.geo[h].own.every(row=>row.every(([x,f])=>x>0&&!f.includes('u'))));
 const ownRatio=year.geo[ownGeo].own.map(row=>norm(row.map(([x])=>x)));
 function split(c,parent,base){
  const ids=bands[parent];
  let d=parent===4?{rows:D.ses[big].slice(4),w:norm(D.ses[big].slice(4).map(sum)),source:'SES 2022 · '+big}:details[parent-1];
  if(!d)return {values:ids.map(()=>base),source:'Perfil compartido · '+sizes[parent],w:null};
  let w=d.w,source=d.source;
  if(parent===2){
   outer:for(const k of parents(c))for(const h of new Set([g,EU])){
    const counts=year.geo[h].small[k]?.map(row=>row[1][0]);
    if(counts&&clean(counts)){w=norm(counts);source+=' · pesos SBS '+h+' '+k;break outer}
   }
  }
  if(parent===4)return {values:rake(d.rows,w,base),source,w};
  const skill=[0,0,0,1,1,1,1,1,2],totals=zeros(3);
  base.forEach((x,i)=>totals[skill[i]]+=x);
  const groups=rake(d.rows,w,totals);
  return {values:groups.map(a=>base.map((x,i)=>x?a[skill[i]]*x/totals[skill[i]]:0)),source,w};
 }
 function query(c,size=0){
  if(!year.names[c]||!Number.isInteger(size)||!sizes[size])throw Error('Actividad o tamaño no disponible');
  sector(c[0]);
  const r=cache[c],cached=sizeCache[c]??={info:sizeInfo(c),prior:byFamily(r.p),splits:{}};
  const {prior,info}=cached;
  let p=r.p,source='',facts=geo.act[c],parent=0,part=null;
  if(size){
   let target;
   if(size===13){
    source='LFS · cuenta propia sin asalariados · '+ownGeo+' '+(2024+y);
    target=norm(prior.map((x,i)=>x*ownRatio[0][i]/ownRatio[1][i]));
    facts=noFacts;
   }else{
    parent=size<=4?size:size<=7?1:size<=9?2:4;
    const fitted=cached.fitted??=rake(ses.groups,info.weights,prior);
    target=fitted[parent-1];source='SES 2022 · '+ses.refs[parent-1];
    facts=info.z?.[parent-1]??noFacts;
    if(size>4){
     const result=cached.splits[parent]??=split(c,parent,target);
     const j=bands[parent].indexOf(size);
     target=result.values[j];source=result.source;part=result.w?.[j]??null;
     facts=parent===2?geo.small[c]?.[j]??noFacts:noFacts;
    }
   }
   p=r.p.map((v,j)=>prior[F[j]]?v*target[F[j]]/prior[F[j]]:0);
  }
  const empty=parents(c).some(k=>officialEmpty(geo.act[k])||(parent&&officialEmpty(geo.size[k]?.[parent-1]))||(parent===2&&size>4&&officialEmpty(geo.small[k]?.[size-8])))||officialEmpty(facts);
  return {p,major:byFamily(p),prior,info,facts,r,anchor:anchors[c[0]],ses,empty,source,parent,part};
 }
 return {query,codes,jobs,children,byFamily,geo};
}
if(typeof module!=='undefined')module.exports={engine,EU,sizes,sum,bands,sizeFor,impact};
