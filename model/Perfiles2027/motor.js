'use strict';
// Ensayos de avance tecnológico relativo. Las etiquetas se aplican sin redondear.
const defaults=[{name:'Sin avance',advance:0},{name:'Central',advance:7.5},{name:'Alto',advance:15}];
const options={cut:50,close:true,labs:true};
const sum=(a,f=x=>x)=>a.reduce((t,x,i)=>t+f(x,i),0);
const mean=a=>sum(a)/a.length;
const clamp=x=>Math.min(1,Math.max(0,x));
const levels=['Residual','Baja','Moderada','Alta','Crítica'];
const level=x=>x==null?'Sin estimación':levels[Math.min(4,Math.floor(x*5))];
function median(xs){
 const s=xs.filter(Number.isFinite).sort((a,b)=>a-b),n=s.length;
 return n?(s[(n-1)>>1]+s[n>>1])/2:null;
}
function applyEvidence(D,ref){
 const profs={...D.profs};
 for(const [c,lab] of Object.entries(ref.labs))profs[c]={...profs[c],lab};
 return {...D,profs,specialLabs:ref.special,reviewed:true};
}
function profileFor(D,code){
 const p=D.profs[code.slice(0,4)],lab=D.specialLabs?.[code];
 return lab?{...p,lab}:p;
}
function resultFor(state,code){
 return state.special[code]??state.by[code.slice(0,4)];
}
function assess(p,r,params,opt,weights=null){
 if(weights&&(!Array.isArray(weights)||weights.length!==p.tasks.length||weights.some(w=>!Number.isFinite(w)||w<0)||Math.abs(sum(weights)-1)>1e-9))throw Error('Revisa el reparto de tiempo.');
 const active=!!r.wL,l=active?p.lab:null,source=Object.values(l?.autonomy||{});
 const get=(product,month)=>median(source.map(x=>x[product+'_2026-'+month]));
 const obs=['04','07','10'].map(t=>[get('claude_ai',t),get('1p_api',t)]);
 const current=obs[2].filter(Number.isFinite);
 const autonomy=current.length?(mean(current)-1)/4:null;
 // La cuota máxima de laboratorios se reserva primero a autonomía, el resto a capacidad.
 const aw=autonomy==null?0:Math.min(.2,r.wL);
 const mw=active?Math.min(.15,Math.max(0,r.wL-.20)):0;
 const iw=.45-mw+(.2-aw);
 const parts=(advance,cut=opt.cut)=>{
  const progress=1+advance/100;
  const tasks=p.tasks.map(([v])=>clamp(v*progress));
  const ilo=weights?sum(tasks,(v,i)=>v*weights[i]):mean(tasks),ms=l?clamp(l.msScale*progress):0;
  const reached=tasks.filter(v=>v>=cut/100).length;
  const coverage=weights?clamp(sum(tasks,(v,i)=>v>=cut/100?weights[i]:0)):reached/tasks.length;
  const capability=(iw*ilo+mw*ms)/(iw+mw);
  const score=clamp(iw*ilo+mw*ms+.35*coverage+aw*(autonomy??0));
  return {score,capability,coverage,reached,ilo,ms};
 };
 const before=parts(0),after=parts(params.advance);
 const evidence=!active?'Solo OIT':!current.length?'Sin autonomía':l.grade!=='exacta'||l.soc.length>1?'Cruce aproximado o múltiple':current.length===2?'Dos canales y cruce único':'Un canal';
 return {lo:parts(params.advance,opt.cut+5).score,hi:parts(params.advance,opt.cut-5).score,risk0:before.score,risk:after.score,cap:after.capability,cover:after.coverage,
    hit:after.reached,cover0:before.coverage,advancedILO:after.ilo,advancedMS:l?after.ms:null,
    aw,mw,iw,autonomy,obs,evidence,grad:p.grad};
}

function makeModel(D){
 if(!D.reviewed)D=applyEvidence(D,require('./evidencia.json'));
 const entries=Object.entries(D.profs).filter(([,p])=>p.tasks);
 function estimate(code,params,opt=options,weights=null){
  const p=profileFor(D,code);
  const active=p.lab&&opt.labs&&(p.lab.grade==='exacta'||opt.close);
  const fields=assess(p,{wL:active ? .35 : 0},params,opt,weights);
  return {c:code.slice(0,4),kind:'directa',...fields};
 }
 function run(params,opt=options){
  if(!Number.isFinite(params.advance)||params.advance<0||params.advance>50||
     !Number.isFinite(opt.cut)||opt.cut<30||opt.cut>80)throw Error('Revisa el avance y el umbral.');
  const by={};
  for(const [c] of entries)by[c]=estimate(c,params,opt);
  const special=Object.fromEntries(Object.keys(D.specialLabs).map(code=>[code,estimate(code,params,opt)]));
  for(const [c,p] of Object.entries(D.profs))if(!p.tasks){
   const r=by[c]={c,kind:'sin estimación',evidence:'Sin estimación'};
   if(p.refs?.length){
    r.kind='heredada';r.evidence='Referencia superior';
    for(const k of ['risk0','risk','cap','cover','cover0','lo','hi'])r[k]=mean(p.refs.map(k0=>by[k0][k]));
   }
  }
  for(const r of [...Object.values(by),...Object.values(special)]){
   r.level=level(r.risk);
   if(r.risk==null)continue;
   r.change=r.risk-r.risk0;
   r.stable=level(r.lo)===level(r.hi);
  }
  const direct=entries.map(([c])=>by[c]);
  const counts=levels.map(l=>direct.filter(r=>r.level===l).length);
  return {by,special,counts,summary:{direct:direct.length,high:counts[3]+counts[4],
   stableHigh:direct.filter(r=>r.lo>=.6).length,
   crosses:direct.filter(r=>r.risk0<.6&&r.risk>=.6).length,
   autonomy:direct.filter(r=>r.autonomy!=null).length}};
 }
 function testTime(code,params,opt,share){
  const p=profileFor(D,code);
  const selected=p.tasks.map(([v])=>v>=.5),n=selected.filter(Boolean).length,m=selected.length-n;
  if(!n||!m)return null;
  const w=selected.map(t=>t?share/n:(1-share)/m);
  return estimate(code,params,opt,w);
 }
 return {run,entries,testTime};
}
if(typeof module!=='undefined')module.exports={makeModel,defaults,options,applyEvidence,level,levels,profileFor,resultFor};
