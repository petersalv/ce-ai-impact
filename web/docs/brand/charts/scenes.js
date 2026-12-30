/* eslint-disable */
/**
 * The eight animated charts of /project/charts/, drawn on a canvas as pure functions of time.
 * render-charts.mjs sets the figures (V, from data.json), opens scenes.html and captures the frames.
 */
const W=864,H=1080,M=56,INK='#091d2b',WARM='#ffbd7a',ICE='#7ddeff',TXT='#f8f7f2',MUT='#a9c4d0',DIM='#2b4a5c',LINE='#29485a';
const cv=document.getElementById('c');let g,S=1;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,p)=>a+(b-a)*p;
const io=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2,out=p=>1-Math.pow(1-p,3),back=p=>{const c=1.6;return 1+(c+1)*Math.pow(p-1,3)+c*Math.pow(p-1,2)};
const sg=(t,a,b,e=io)=>e(cl((t-a)/(b-a)));
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,p)=>{a=hex(a);b=hex(b);return'#'+a.map((v,i)=>Math.round(lerp(v,b[i],p)).toString(16).padStart(2,'0')).join('')};
// text: str uses *x* for warm italic
function tx(s,x,y,{f='400 24px IN',c=TXT,a=1,al='left',em=WARM}={}){if(a<=.01)return 0;g.save();g.globalAlpha=a;g.textBaseline='alphabetic';
 const parts=s.split('*').map((p,i)=>({p,i:i%2}));const it=q=>{g.font=(q.i&&f.includes('SS')?'italic ':'')+f};
 let w=0;parts.forEach(q=>{it(q);q.w=g.measureText(q.p).width;w+=q.w});let X=al=='right'?x-w:al=='center'?x-w/2:x;
 parts.forEach(q=>{it(q);g.fillStyle=q.i?em:c;g.fillText(q.p,X,y);X+=q.w});g.restore();return w}
function titles(t,T,list,size=64){ // list:[start,lines,sub]
 g.font=`600 100px SS`;list.forEach(q=>q[1].forEach(l=>{size=Math.min(size,(W-2*M)/g.measureText(l.replace(/\*/g,'')).width*98)}));
 list.forEach((q,i)=>{const s=q[0],e=i+1<list.length?list[i+1][0]:T-.45;const a=(i==0&&t<s+.01?1:i==0?1:sg(t,s,s+.35,out))*(1-sg(t,e-.25,e,p=>p));
  let al=i==0?Math.max(1-sg(t,e-.25,e,p=>p),sg(t,T-.4,T,p=>p)):a;const dy=i==0?0:(1-sg(t,s,s+.4,out))*14;
  q[1].forEach((l,j)=>tx(l,M,150+j*(size*1.1)+dy,{f:`600 ${size}px SS`,a:al}));
  (q[2]||[]).forEach((l,j)=>tx(l,M,150+q[1].length*size*1.1-8+j*34+dy,{f:'400 26px IN',c:MUT,a:al}))})}
function frame(n,src,note){g.fillStyle=INK;g.fillRect(0,0,W,H);
 tx('AI & WORK IN EUROPE',M,74,{f:'500 21px MO',c:ICE});tx(n,W-M,74,{f:'500 21px MO',c:MUT,al:'right'});
 g.fillStyle=LINE;g.fillRect(M,976,W-2*M,1.5);
 tx(note,M,1011,{f:'600 21px IN',c:TXT});tx(src,M,1043,{f:'400 19px IN',c:MUT});tx('aiexposure.eu',W-M,1043,{f:'600 25px IN',c:WARM,al:'right'})}
function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
const SRC='Eurostat, ILO, Microsoft, Anthropic · 22 Dec 2026';

/* 1 swarm */
const s1=(()=>{const T=12,U=50000,r=rng(7),D=[],base=900,bw=(W-2*M)/20;
 Object.keys(V.bins).map(Number).sort((a,b)=>a-b).forEach(b=>{const n=Math.round(V.bins[b]/U);for(let i=0;i<n;i++)D.push({b,hx:M+b*bw+4.8+(i%5)*7,hy:base-6-Math.floor(i/5)*7})});for(let i=0;i<134;i++)D.push({b:-1,hx:0,hy:0});
 const cols=68,p=(W-2*M)/cols,idx=D.map((_,i)=>i);for(let i=idx.length-1;i;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}
 D.forEach((d,i)=>{const k=idx[i];d.gx=M+p/2+(k%cols)*p;d.gy=375+Math.floor(k/cols)*p*1.13;d.j=r();d.hi=d.b>=15});
 return{T,draw(t){frame('EU-27',SRC,'Technical exposure, not a forecast of job losses');
  const thr=sg(t,4.5,5.3),rv=sg(t,5.2,5.8),bk=t>10.6;
  const ax=sg(t,2.4,3)*(1-sg(t,10.4,10.8));
  D.forEach(d=>{const st=1.4+d.b/20*1.3+d.j*.35;let q=sg(t,st,st+.95);const bs=10.55+d.j*.35;q*=1-sg(t,bs,bs+.85);
   const arc=Math.sin(q*Math.PI)*(d.j-.5)*50;const x=lerp(d.gx,d.hx,q)+arc,y=lerp(d.gy,d.hy,q);
   if(d.b<0){const a=1-sg(t,1.5+d.j*.6,2+d.j*.6)+sg(t,11+d.j*.4,11.7+d.j*.25);if(a>0)dot(d.gx,d.gy,3.6,mix(INK,ICE,cl(a)));return}
   let c;const fade=sg(t,11.5,11.95,p=>p);const ph=sg(t,5.2+(d.b-15)*.07,5.6+(d.b-15)*.07);
   if(d.hi)c=mix(mix(ICE,WARM,ph),ICE,fade);else c=mix(mix(ICE,'#35647a',rv),ICE,sg(t,10.8,11.9,p=>p));
   dot(x,y,lerp(3.6,3.1,q),c)});
  if(ax>0){g.globalAlpha=ax;g.fillStyle='#5d7f90';g.fillRect(M,base,W-2*M,2);g.globalAlpha=1;
   [0,20,40,60,80].forEach(v=>tx(''+v,M+v/4*bw,base+30,{f:'500 21px MO',c:v==60&&thr>.5?WARM:MUT,a:ax,al:v==0?'left':v==80?'right':'center'}));
   tx('AI exposure score, 0 to 100. Not shown: 6.7m employees without a score.',M,base+60,{f:'400 20px IN',c:MUT,a:ax})}
  if(thr>0&&ax>0){const x=M+15*bw;g.globalAlpha=ax;g.fillStyle=WARM;const hh=lerp(500*thr,225,sg(t,5.3,5.7));g.fillRect(x-1,base-hh,2.5,hh);g.globalAlpha=1}
  const h=sg(t,5.5,6,out)*(1-sg(t,10.35,10.6,p=>p));
  if(h>0){const X=W-M,sc=lerp(.85,1,sg(t,5.5,6.1,back));g.save();g.translate(X,520);g.scale(sc,sc);tx('*1 in 9*',0,0,{f:'600 132px SS',a:h,al:'right'});tx('employees in EU businesses',0,44,{f:'600 25px IN',a:h,al:'right'});g.restore();
   }
  titles(t,T,[[0,['How many Europeans work','in jobs highly exposed to AI?'],['Each dot is 50,000 employees in EU businesses.']],
   [1.7,['We scored 433 occupations','from 0 to 100.'],['Based on their tasks and how AI is used in them today.']],
   [5.2,['*15.6 million* people','work above the line.'],['More than everyone living in Belgium.']]],58)}}})();
function v0(x){return x/4}

/* 2 three jobs: 433 occupations, 32 above the line, swollen to the people in them */
const s2=(()=>{const T=12.6,r=rng(9),NAME={4110:[['General','office clerks'],34],2512:[['Software','developers'],25],4311:[['Bookkeeping','clerks'],21],4225:[['Enquiry','clerks'],22],4312:[['Finance','clerks'],22],4313:[['Payroll','clerks'],21],2412:[['Financial','advisers'],18]};
 const J=V.jobs,sum=J.reduce((a,j)=>a+j[1],0),N=433,cell=i=>[432+Math.cos(i*2.399963)*13.7*Math.sqrt(i+.5),628+Math.sin(i*2.399963)*13.7*Math.sqrt(i+.5)],o=[...Array(N).keys()];
 for(let i=N-1;i;i--){const j=Math.floor(r()*(i+1));[o[i],o[j]]=[o[j],o[i]]}
 const B=J.map(([code,n],k)=>{const[gx,gy]=cell(o[k]);return{code,top:k<3,R:Math.max(3,Math.sqrt(n/sum*221000/Math.PI)),gx,gy,x:gx,y:gy,vx:0,vy:0}}),rest=o.slice(J.length).map((i)=>({p:cell(i),j:r()}));
 const t0=4.1,tSplit=6.7,tEnd=11,F=[],grow=(t,b)=>lerp(9,b.R,sg(t,t0,t0+1.5));
 for(let f=0;f<=(tEnd-t0)*25+2;f++){const t=t0+f/25,sp=t>tSplit;
  for(let q=0;q<4;q++){B.forEach(b=>{const cx=sp?(b.top?226:644):432,cy=612,k=cl((t-t0)/.8)*.006;b.vx=(b.vx+(cx-b.x)*k*(sp?1.5:.75))*.86;b.vy=(b.vy+(cy-b.y)*k*(sp?.8:1.5))*.86;b.x+=b.vx;b.y+=b.vy});
   for(let it=0;it<6;it++)for(let i=0;i<B.length;i++){const a=B[i];for(let j=i+1;j<B.length;j++){const b=B[j];if(t>tSplit+1&&a.top!=b.top)continue;const ra=grow(t,a),rb=grow(t,b);let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,m=ra+rb+3-d;if(m>0){const wa=rb*rb/(ra*ra+rb*rb);dx/=d;dy/=d;a.x-=dx*m*wa;a.y-=dy*m*wa;b.x+=dx*m*(1-wa);b.y+=dy*m*(1-wa)}}
    const R=grow(t,a);a.x=cl(a.x,M+R,W-M-R);a.y=cl(a.y,322+R,900-R)}}
  F.push(B.map(b=>[b.x,b.y]))}
 return{T,draw(t){frame('EU-27',SRC,'Technical exposure, not a forecast of job losses');
  const e=sg(t,11.05,12.1),pick=sg(t,2,2.7),f=1-sg(t,10.85,11.1,p=>p),hot=sg(t,tSplit,tSplit+.7)*(1-e),base='#5fa3bd';
  rest.forEach(d=>{const s=t0-.5+d.j*.8,q=sg(t,s,s+.5)*(1-sg(t,11.4+d.j*.4,12+d.j*.4));dot(...d.p,lerp(lerp(8,5,pick*(1-e)),0,q),mix(base,'#24475a',pick*(1-e)))});
  [...B].reverse().forEach(b=>{const i=B.indexOf(b);let x=b.gx,y=b.gy,R=lerp(8,9,pick)+Math.sin(Math.PI*sg(t,2+i*.03,2.5+i*.03))*5;
   if(t>t0){const k=Math.min(F.length-1,(Math.min(t,tEnd)-t0)*25),a=F[Math.floor(k)][i],c=F[Math.ceil(k)][i],w=k%1;x=lerp(a[0],c[0],w);y=lerp(a[1],c[1],w);R=grow(t,b)}
   x=lerp(x,b.gx,e);y=lerp(y,b.gy,e);R=lerp(R,8,e);
   dot(x,y,R,mix(b.top?mix(base,WARM,pick):mix(mix(base,WARM,pick),'#2f647b',hot),base,e));
   const L=NAME[b.code];if(L){const a=sg(t,5.7+i*.07,6.1+i*.07,out)*f,s=L[1],n=i<3?3:2,h=s*1.12;const top=y-(n-1)*h/2+s*.34-(i<3?s*.25:0),c=b.top?INK:mix(INK,TXT,hot);
    L[0].forEach((l,q)=>tx(l,x,top+q*h,{f:`600 ${s}px IN`,c,a,al:'center'}));if(i<3)tx(Math.round(J[i][1]/sum*100)+'%',x,top+2*h+s*.5,{f:`600 ${s*1.65}px SS`,c,a,al:'center'})}});
  const s=sg(t,7.5,7.9,out)*f;tx('*3 jobs: 51%*',226,952,{f:'600 40px SS',a:s,al:'center'});tx('Other 29: 49%',644,952,{f:'600 40px SS',a:s,al:'center',c:MUT});
  titles(t,T,[[0,['Which jobs are most','exposed to AI?'],['We scored 433 occupations. Each dot is one of them.']],
   [2,['Only *32* count as','highly exposed.'],['They score above 60 out of 100.']],
   [4.2,['*15.6 million* employees','work in those 32.'],['The bigger the circle, the more people.']],
   [6.8,['Half of them do one','of just *three jobs.*'],['Share of EU employees in highly exposed occupations.']]],62)}}})();

/* 5 safety net: 27 rows of fifty €2 dots; what benefits would not replace falls away */
const FL={};const s3=(()=>{const T=12.8,K=Object.keys(V.net).filter(k=>k!='EU'),R=[...K].sort((a,b)=>V.net[b]-V.net[a]),A=[...K].sort((a,b)=>a.localeCompare(b)),r=rng(4),y0=338,ph=21.7,pw=14.35,X0=92;
 const BIG=[['DE','Germany'],['FR','France'],['NL','Netherlands'],['IT','Italy'],['ES','Spain'],['EL','Greece'],['PL','Poland'],['RO','Romania']],bh=71;
 K.forEach(k=>{const im=new Image();im.src=`../../../node_modules/flag-icons/flags/1x1/${k=='EL'?'gr':k.toLowerCase()}.svg`;FL[k]=im});
 const flag=(k,x,y,q,a)=>{if(a<=.01)return;g.save();g.globalAlpha=a;g.beginPath();g.arc(x,y,q,0,7);g.clip();g.drawImage(FL[k],x-q,y-q,2*q,2*q);g.restore()};
 const D={};K.forEach(k=>D[k]=[...Array(50)].map((_,i)=>({j:r(),v:(r()-.5)*90,keep:i<Math.round(V.net[k]/2)})));
 return{T,draw(t){frame('EU-27','Eurostat, European Commission · 22 Dec 2026','Stress test, not a forecast. Averages, not entitlements');
  const back=sg(t,11.5,12.5),f=1-sg(t,11.3,11.55,p=>p),half=sg(t,5.7,6.2)*(1-sg(t,8.1,8.4)),zoom=sg(t,8.4,9.4)*(1-back);
  [...K].reverse().forEach(k=>{const a=A.indexOf(k),b=R.indexOf(k),n=BIG.findIndex(q=>q[0]==k),so=sg(t,4.3+b*.018,5.2+b*.018)*(1-back),z=n<0?0:zoom;
   const Y=lerp(y0+lerp(a,b,so)*ph,y0+34+n*bh,z),al=n<0?1-sg(t,8.2,8.6)+sg(t,12,12.5):1;if(al<=.01)return;
   const only=half*(k=='DE'?0:1);flag(k,lerp(M+10,M+58,z),Y,lerp(9.5,20,z),al*(1-only*.55));
   D[k].forEach((d,i)=>{const x=lerp(X0+i*pw+pw/2,362+Math.floor(i/2)*15,z),y=Y+lerp(0,i%2?7.5:-7.5,z),st=2.1+(1-i/50)*1.1+d.j*.7,u=t-st;let c=k=='DE'?mix(ICE,WARM,sg(t,5.7,6.1)*(1-back)):mix(ICE,'#3f7389',only);if(z>0)c=mix(c,WARM,z);
    if(d.keep||u<=0){g.globalAlpha=al;dot(x,y,lerp(5.1,6,z),mix(c,ICE,back));g.globalAlpha=1;return}
    if(back<=0&&u<1.25&&Y-40*u+620*u*u<966){g.globalAlpha=1-cl((u-.8)/.45);dot(x+d.v*u,Y-40*u+620*u*u,5.1,ICE);g.globalAlpha=1}
    const ho=n<0?sg(t,8.2,8.5):0;if(u>.1){g.globalAlpha=(1-ho)*.9*(1-back);dot(x,y,lerp(1.5,1.8,z),'#4a7386');g.globalAlpha=1}
    if(back>0)dot(x,y,5.1*sg(t,11.7+d.j*.5,12.1+d.j*.5),ICE)});
   if(z>0){const a=sg(t,9+n*.09,9.35+n*.09,out)*f;tx(''+(b+1),M+24,Y+8,{f:'500 23px MO',c:MUT,a,al:'right'});tx(BIG[n][1],M+90,Y+10,{f:'600 29px IN',a});tx('€'+Math.round(V.net[k]),W-M,Y+15,{f:'600 48px SS',c:WARM,a,al:'right'})}});
  if(half>0){const x=X0+25*pw;g.globalAlpha=half;g.fillStyle=TXT;g.fillRect(x-1,y0-12,2,ph*27);g.globalAlpha=1;tx('€50, half',x+12,y0+ph*4+7,{f:'600 25px IN',a:half});tx('€78',X0+V.net.DE/100*50*pw+12,y0+10,{f:'600 34px SS',c:WARM,a:half})}
  tx('Averages include people who get no benefits. Germany includes means-tested aid.',M,957,{f:'400 19px IN',c:MUT,a:sg(t,5.5,5.9)*f});
  titles(t,T,[[0,['You lose €100 of pay. How much','would benefits *give back?*'],['Each row is an EU country. Each dot is €2.']],
   [2.1,['If highly exposed jobs vanished,','*this* is what would come back.'],['Average net benefits per unemployed person, one year.']],
   [5.7,['Only *Germany* would give','back more than half.'],['Of every €100 of lost take-home pay.']],
   [8.5,['Germany €78. Spain €25.','*Romania €2.*'],['18 of the 27 countries would give back €25 or less.']]],58)}}})();

/* 4 degree: three tanks, one per education level; the jobs above them rain in and lift the rate */
const s4=(()=>{const T=13.2,r=rng(21),tw=220,gap=46,yb=884,u=32,E=V.education,C=['#a9c4d0',ICE,WARM],X=i=>M+i*(tw+gap),Y=v=>yb-v*u,D=[];
 E.forEach((q,i)=>{const n=Math.round(q.people/1e5);for(let k=0;k<n;k++){const inRow=Math.min(15,n-Math.floor(k/15)*15);D.push({i,k,n,x:X(i)+tw/2+(k%15-(inRow-1)/2)*14,y:326+Math.floor(k/15)*14,s:3.5+(k/n)*2.2+r()*.35})}});
 const fall=d=>Math.sqrt(2*(Y(E[d.i].base+(E[d.i].stress-E[d.i].base)*d.k/d.n)-d.y)/1500);
 const st=D.map(d=>({...d,hit:d.s+fall(d)}));
 const level=(i,t)=>{const q=E[i],L=st.filter(d=>d.i==i);return q.base+(q.stress-q.base)*L.reduce((a,d)=>a+sg(t,d.hit,d.hit+.35,out),0)/L.length};
 return{T,draw(t){frame('EU-27','Eurostat, European Commission · 22 Dec 2026','Stress test, not a forecast. Education split is estimated');
  const back=sg(t,11.9,12.9),f=1-sg(t,11.7,11.95,p=>p),v=E.map((q,i)=>lerp(level(i,t),q.base,back));
  const rough=sg(t,3.9,4.4)*(1-sg(t,6.2,8.2,p=>p))+back*(1-back)*2;
  E.forEach((q,i)=>{const x=X(i),s=Y(v[i]),W0=2*Math.PI*t/T,wv=a=>(2.2+rough*7*(i?1:.45))*Math.sin(a*.045+W0*9+i)+(1+rough*4)*Math.sin(a*.083-W0*13+i*2);
   g.fillStyle='#0f2a3a';g.beginPath();g.roundRect(x,350,tw,yb-350,[0,0,16,16]);g.fill();
   g.save();g.beginPath();g.roundRect(x,300,tw,yb-300,[0,0,16,16]);g.clip();
   [[mix(INK,C[i],.55),-9,40],[C[i],0,0]].forEach(([c,dy,sh])=>{g.fillStyle=c;g.beginPath();g.moveTo(x,yb);for(let a=0;a<=tw;a+=4)g.lineTo(x+a,s+dy+wv(a+sh));g.lineTo(x+tw,yb);g.fill()});g.restore();
   tx(v[i].toFixed(1)+'%',x+tw/2,s+(i==1?104:76),{f:'600 58px SS',c:INK,al:'center'});
   tx(['Low education','Medium education','Graduates'][i],x+tw/2,yb+36,{f:'600 25px IN',al:'center'})});
  st.forEach(d=>{const a=sg(t,2.3+d.k*.008,2.6+d.k*.008,out)*(1-back);if(a<=0||t>d.hit+.4)return;const w=t-d.s,c='#fff3e2';
   if(w<0)dot(d.x,d.y,5*a,c);else if(t<d.hit)dot(d.x,d.y+750*w*w,5,c);else{const q=(t-d.hit)/.4,s=Y(v[d.i])-6;[-1,1].forEach(m=>dot(d.x+m*22*q,s-70*q*(1-q),3*(1-q),c))}});
  // the gap between low education and graduates, before and after
  const gapAt=(a,lo,hi,l,c)=>{if(a<=0)return;const yl=Y(lo),yh=Y(hi),x=X(2)+52;g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=2.5;g.setLineDash([7,6]);g.beginPath();g.moveTo(X(0)+tw,yh);g.lineTo(lerp(X(0)+tw,X(2)+tw,a),yh);g.stroke();g.setLineDash([]);
   g.beginPath();g.moveTo(x,yh+4);g.lineTo(x,yl-16);g.moveTo(x-8,yl-25);g.lineTo(x,yl-15);g.lineTo(x+8,yl-25);g.stroke();g.globalAlpha=1;tx(l,x+16,(yh+yl)/2+6,{f:'600 27px IN',c,a})};
  gapAt(cl(1-sg(t,2.1,2.4,p=>p)+sg(t,12.75,13.15,p=>p)),E[2].base,E[0].base,'8 points',TXT);gapAt(sg(t,9.3,9.9)*f,E[2].stress,E[0].stress,'3 points',TXT);
  const sm=sg(t,7,7.7)*(1-sg(t,9,9.3));if(sm>0){const y=Y(E[0].base);g.globalAlpha=sm;g.strokeStyle=TXT;g.lineWidth=3;g.setLineDash([8,6]);g.beginPath();g.moveTo(X(0),y);g.lineTo(lerp(X(0),X(2)+tw,sm),y);g.stroke();g.setLineDash([]);g.globalAlpha=1}
  tx('Unemployment rate. Low education: lower secondary school or less.',M,957,{f:'400 20px IN',c:MUT});
  titles(t,T,[[0,['Graduates have the lowest','unemployment rate.'],['EU unemployment rate by education, 2027 forecast.']],
   [2.2,['Now remove every job','highly exposed to AI.'],['15.6 million jobs, for one year. 1 dot = 100,000.']],
   [6.9,['Graduates would end up where','*low education* started.'],['12.2% out of work. Low education started at 12.1%.']],
   [9.2,['The gap with low education','would shrink from 8 points to *3.*'],['In unemployment rates, 2027 forecast against stress test.']]],60)}}})();

/* 3 tasks */
const s5=(()=>{const T=12.8,J=[['Software developer',6,8],['Nurse',0,10],['Bookkeeping clerk',5,5],['Electrician',0,8],['Journalist',7,10],['Lawyer',1,10],['Office clerk',7,8],['Shop assistant',2,5],['Accountant',4,8]];
 const srt=J.map((j,i)=>i).sort((a,b)=>J[b][1]/J[b][2]-J[a][1]/J[a][2]||J[a][2]-J[b][2]),rk=[];srt.forEach((i,k)=>rk[i]=k);
 const y0=352,rh=66,sq=34,gp=6,x0=318;
 return{T:12.8,draw(t){frame('EU-27','ILO–NASK task scores, 2027 case · 22 Dec 2026','Technical exposure, not a forecast of job losses');
  const bx=lerp(x0-30,W+40,sg(t,2.2,4.6,p=>p)),beam=t>2.2&&t<4.6,so=(i)=>sg(t,5+i*.07,6+i*.07),e=sg(t,11.5,12.4),off=1-sg(t,11.4,11.9,p=>p);
  J.forEach((j,i)=>{const p=so(i)*(1-e),y=y0+lerp(i,rk[i],p)*rh,fr=j[1]/j[2];
   const fo=i==1||i==6?1:1-.62*sg(t,5.9,6.3)*(1-sg(t,8.2,8.5));tx(j[0],M,y+26,{f:'600 25px IN',c:TXT,a:fo});
   for(let n=0;n<j[2];n++){const x=x0+n*(sq+gp),lit=n<j[1],on=lit?cl((bx-x-sq/2)/40)*off:0,sw=beam?cl(1-Math.abs(bx-x-sq/2)/60):0;
    const pop=1+(lit&&beam?Math.max(0,1-Math.abs(bx-x-60)/70)*.18:0),s=sq*pop,c=on>0?mix('#1c3b4d',WARM,on):mix('#1c3b4d','#4f7f95',sw*.8);
    g.fillStyle=fo<1?mix(INK,c,lerp(.35,1,(fo-.38)/.62)):c;g.beginPath();g.roundRect(x+(sq-s)/2,y+(sq-s)/2,s,s,6);g.fill()}
   const a=sg(t,4.5,4.9)*off*fo;tx(j[1]+'/'+j[2],W-M,y+27,{f:'600 26px IN',c:fr>=.5?WARM:MUT,a,al:'right'})});
  if(beam){g.fillStyle=ICE;g.globalAlpha=.9;g.fillRect(bx-1.5,y0-18,3,rh*9+6);g.globalAlpha=1}
  titles(t,T,[[0,['AI doesn’t do jobs.','It does *tasks.*'],['Each square is one task of the job.']],
   [2.1,['So we checked them','one by one.'],['Lit squares: tasks AI could technically help with.']],
   [5.1,['Office clerk: *7 of 8.*','Nurse: *0 of 10.*'],['Tasks AI could technically help with.']],
   [8.4,['How many of *yours*','could AI help with?'],['Look up your job at aiexposure.eu']]],62)}}})();

/* 3 industries: 27 countries on one axis; zoom out and the industries shoot past them */
const s7=(()=>{const T=12.8,S=[['K','Finance'],['J','Tech and media'],['M','Professional services'],['L','Real estate'],['G','Retail and wholesale'],['C','Manufacturing'],['F','Construction'],['Q','Health and care'],['I','Hotels and restaurants']],K=Object.keys(V.countries).sort((a,b)=>V.countries[a]-V.countries[b]),yb=905,B0=462,bh=49;
 const flag=(k,x,y,q,a=1)=>{g.save();g.globalAlpha=a;g.beginPath();g.arc(x,y,q,0,7);g.clip();g.drawImage(FL[k],x-q,y-q,2*q,2*q);g.restore()};
 // swarm rows: each flag takes the first free one; zoomed out, five rows by turns
 const rows=(px,q)=>{const P=[];K.forEach(k=>{const x=V.countries[k]*px;let n=0;while(P.some(p=>p.n==n&&Math.abs(p.x-x)<2*q+3))n++;P.push({k,x,n})});return P.map(p=>p.n)},wide=rows(752/16.4,21);
 return{T,draw(t){frame('EU-27',SRC,'Technical exposure, not a forecast of job losses');
  const back=sg(t,11.4,12.4),f=1-sg(t,11.2,11.5,p=>p),z=sg(t,2.5,4)*(1-back),mx=lerp(16.4,58.5,z),X=v=>M+v*752/mx;
  const ax=lerp(760,yb,z);
  (z<.5?[0,5,10,15]:[0,10,20,30,40,50]).forEach(v=>{const a=Math.abs(z-.5)*2;if(X(v)>W-M+2)return;g.globalAlpha=a*.55;g.fillStyle=LINE;g.fillRect(X(v)-.75,lerp(420,330,z),1.5,ax-lerp(420,330,z));g.globalAlpha=1;tx(v+'%',X(v),ax+30,{f:'500 21px MO',c:MUT,a,al:v?'center':'left'})});
  g.fillStyle='#5d7f90';g.fillRect(M,ax,W-2*M,2);
  const lo=X(V.countries[K[0]]),hi=X(V.countries[K[26]]),bd=sg(t,3.8,4.4)*(1-back);
  if(bd>0){g.globalAlpha=bd*.9;g.fillStyle='#17384a';g.fillRect(lo-10,332,hi-lo+20,yb-332);g.globalAlpha=1}
  K.forEach((k,i)=>{const x=X(V.countries[k]),q=lerp(21,9.5,z),hop=Math.abs(Math.sin(t*2.4+i*.7))*3*(1-z);flag(k,x,lerp(730-wide[i]*47-hop,432-(i%5)*21,z),q)});
  const la=cl(1-sg(t,2.3,2.6,p=>p)+sg(t,12.3,12.75,p=>p));tx('Lithuania 7%',lo-24,820,{f:'600 25px IN',a:la});tx('Luxembourg 15%',W-M,820,{f:'600 25px IN',a:la,al:'right'});
  tx('27 countries: 7% to 15%',hi+22,424,{f:'600 25px IN',a:sg(t,4,4.4)*f});
  S.forEach(([c,n],i)=>{const v=V.sectors[c],s=4.6+(S.length-1-i)*.2,p=sg(t,s,s+1.1,q=>1+(1.9)*Math.pow(q-1,3)+.9*Math.pow(q-1,2))*(1-back),y=B0+i*bh,w=Math.max(0,p)*v*752/58.5;if(t<s||p<=.001)return;
   const top=i==0,end=i==S.length-1,hot=sg(t,7.2,7.7)*(1-back),col=mix(ICE,top||end?WARM:'#3f7389',hot);g.fillStyle=col;g.beginPath();g.roundRect(M,y,Math.max(3,w),33,[0,7,7,0]);g.fill();
   const a=sg(t,s+.5,s+.9)*f,inn=v>30;tx(n,inn?M+14:M+w+14,y+25,{f:'600 24px IN',a,c:inn?(top?INK:mix(INK,TXT,hot)):TXT});tx(Math.round(v)+'%',inn?M+w+12:W-M,y+26,{f:'600 30px SS',a,al:inn?'left':'right',c:top||end?mix(TXT,WARM,hot):TXT})});
  titles(t,T,[[0,['Which country is the','most exposed to AI?'],['Share of employees in highly exposed jobs.']],
   [2.5,['Now zoom out and look','at your *industry.*'],['Same measure, same scale. 9 of 17 industries shown.']],
   [7.1,['Finance *52%.* Hotels and','restaurants *3%.*'],['Your industry says more than your country.']]],62)}}})();

/* 5 nine tests: the crowd breathes with the assumptions; a core never switches off */
const s8=(()=>{const T=13.2,U=50000,N=Math.round(Math.max(...V.cases)/U),C=Math.round(V.core/U),cx=322,cy=634,c=11.4,P=[...Array(N)].map((_,i)=>[cx+Math.cos(i*2.399963)*c*Math.sqrt(i+.5),cy+Math.sin(i*2.399963)*c*Math.sqrt(i+.5)]);
 const ord=[4,0,1,2,3,5,7,8,6],A=['no progress','+7.5%','+15%'],Q=[45,50,55],t0=2.5,dt=.62,te=t0+dt*8;
 const cnt=t=>{let v=V.cases[ord[0]];for(let i=1;i<9;i++)v=lerp(v,V.cases[ord[i]],sg(t,t0+(i-1)*dt,t0+(i-1)*dt+.3));return v};
 return{T,draw(t){frame('EU-27',SRC,'Technical exposure, not a forecast of job losses');
  const back=sg(t,11.9,12.8),f=1-sg(t,11.7,12,p=>p),core=sg(t,7.6,8.4)*(1-back),v=lerp(lerp(cnt(t),V.core,core),V.cases[4],back),L=v/U,step=t<t0?0:Math.min(8,1+Math.floor((t-t0)/dt)),k=back>.5?4:ord[step];
  P.forEach(([x,y],i)=>{const on=cl((L-i)/14+.5),inC=i<C,hot=inC?sg(t,7.4+i*.004,7.9+i*.004)*(1-back):0;let R=lerp(2.1,4.5,on);if(inC)R+=hot*1.1+Math.sin(t*5-i*.12)*.5*hot;dot(x,y,R,inC?mix(ICE,WARM,hot):mix('#23495c',ICE,on))});
  const a1=1-sg(t,7.5,7.8,p=>p)+sg(t,12.5,13,p=>p),rx=606;
  tx((v/1e6).toFixed(1)+'m',W-M,470,{f:'600 74px SS',a:cl(a1),al:'right'});tx('employees',W-M,504,{f:'400 24px IN',c:MUT,a:cl(a1),al:'right'});
  const all=sg(t,7.6,8.1)*(1-back);for(let i=0;i<9;i++){const x=W-M-154+(i%3)*66,y=570+Math.floor(i/3)*66-all*0,lit=i==k?1:0;const vis=1-sg(t,8.2,8.5)+sg(t,12.4,12.9);if(vis<=0)continue;g.globalAlpha=cl(vis);g.fillStyle=mix(mix('#17384a',ICE,lit),WARM,all);g.beginPath();g.roundRect(x-22,y-22,50,50,10);g.fill();g.globalAlpha=1}
  tx('AI by 2027:',W-M,794,{f:'400 22px IN',c:MUT,a:cl(a1),al:'right'});tx(A[Math.floor(k/3)],W-M,822,{f:'600 24px IN',a:cl(a1),al:'right'});tx('A task counts from:',W-M,866,{f:'400 22px IN',c:MUT,a:cl(a1),al:'right'});tx(Q[k%3]+' of 100',W-M,894,{f:'600 24px IN',a:cl(a1),al:'right'});
  const names=['Bookkeeping','Finance clerks','Web developers','Bank tellers','Data entry','and 8 more'];tx('13 occupations',rx,470,{f:'600 26px IN',c:WARM,a:sg(t,8.5,8.9)*f});names.forEach((n,i)=>tx(n,rx,518+i*44,{f:'600 26px IN',a:sg(t,8.7+i*.12,9.05+i*.12)*f,c:i==5?MUT:TXT}));
  titles(t,T,[[0,['15.6 million is an estimate.','How *solid* is it?'],['Employees in highly exposed jobs. 1 dot = 50,000.']],
   [2.3,['So we changed our two','key assumptions.'],['How fast AI improves and when a task counts.']],
   [7.5,['*4.5 million* stay highly','exposed in all nine tests.'],['The total moves between 4.5 and 26.3 million.']]],60)}}})();

/* 6 two budgets */
const s6=(()=>{const T=13.4,r=rng(5),n=20,p=17.2,y0=410,HX=M+4,GX=W-M-n*p+4,D=[];
 const pos=(x,i)=>[x+(i%n)*p+4,y0+Math.floor(i/n)*p];
 for(let i=0;i<428;i++)D.push({s:'h',i,p:pos(HX,i),j:r(),v:(r()-.5)*60});for(let i=0;i<318;i++)D.push({s:'g',i,p:pos(GX,i),j:r(),v:(r()-.5)*60});
 const B=[];for(let i=0;i<216;i++)B.push({i,a:pos(GX,318+i),b:i<198?pos(HX,i):null,j:r()});
 return{T,draw(t){frame('EU-27','Eurostat, European Commission · 22 Dec 2026','Stress test, not a forecast. Do not add the two losses');
  const back=t>12.1,f=1-sg(t,11.9,12.15,p=>p);
  const hole=(x,y,a,c='#34596c')=>{g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=1.6;g.beginPath();g.arc(x,y,4.9,0,7);g.stroke();g.globalAlpha=1};
  D.forEach(d=>{const st=2.3+d.j*.9+Math.floor(d.i/n)*-.012,u=t-st,rb=sg(t,12.15+d.j*.5,12.6+d.j*.5);const[x,y]=d.p;
   if(u>0&&rb<1)hole(x,y,1,d.s=='h'?'#3f6a80':'#3f6a80');
   if(u<=0)dot(x,y,6,ICE);else if(rb>0)dot(x,y,6*rb,ICE);else{const Y=y+520*u*u*1.5;if(Y<968)dot(x+d.v*u,Y,6,ICE)}});
  B.forEach(q=>{const st=5.1+q.i/216*1.5+q.j*.25,u=sg(t,st,st+.9),h=sg(t,st,st+.15)*(f);
   if(h>0)hole(...q.a,h,'#b9824c');
   if(t<st||f==0)return;const[x,y]=q.a;if(!q.b){const e=1-u;if(e>.02)dot(x-u*150,y-u*60,6*e,WARM);return}
   const[a,b]=q.b;const c=WARM;g.globalAlpha=f;dot(lerp(x,a,u),lerp(y,b,u)-Math.sin(u*Math.PI)*70,6,c);g.globalAlpha=1});
  tx('Households',HX-4,y0-28,{f:'600 27px IN'});tx('Governments',GX-4,y0-28,{f:'600 27px IN'});
  const L=(x,list)=>list.forEach(([a,b,v,s,c])=>{const k=(a==0?1-sg(t,b-.2,b,p=>p)+sg(t,12.9,13.35,p=>p):sg(t,a,a+.35,out)*(1-sg(t,b-.2,b,p=>p)));tx(v,x-4,x==HX?862:930-0,{f:'600 54px SS',c,a:cl(k)});tx(s,x-4,x==HX?894:960,{f:'400 21px IN',c:MUT,a:cl(k)})});
  const hh=[[0,2.6,'€428bn','take-home pay a year',TXT],[3.4,5.3,'−€428bn','all of it gone',TXT],[7.2,12.1,'−€230bn','after €198bn in net benefits',WARM]];
  const gg=[[0,2.6,'€318bn','tax and contributions',TXT],[3.4,5.3,'−€318bn','all of it gone',TXT],[7.6,12.1,'−€534bn','with €216bn in benefits',WARM]];
  const LL=(x,list,yy)=>list.forEach(([a,b,v,s,c])=>{const k=a==0?1-sg(t,b-.2,b,p=>p)+sg(t,12.9,13.35,p=>p):sg(t,a,a+.35,out)*(1-sg(t,b-.2,b,p=>p));tx(v,x-4,yy,{f:'600 54px SS',c,a:cl(k)});tx(s,x-4,yy+31,{f:'400 21px IN',c:MUT,a:cl(k)})});
  LL(HX,hh,918);LL(GX,gg,918);
  titles(t,T,[[0,['Every salary feeds','*two* budgets.'],['1 dot = €1bn a year from highly exposed EU jobs.']],
   [2.2,['Now switch those','salaries off for a year.'],['15.6 million jobs. No new ones.']],
   [4.9,['Governments step in','with benefits.'],['Just as their tax income shrinks.']],
   [7.4,['One lost salary.','*Two* holes to fill.'],['Benefits count in both budgets.']]],62)}}})();

const SC=[s1,s2,s7,s5,s8,s4,s3,s6];
window.init=async s=>{S=s;cv.width=W*s;cv.height=H*s;g=cv.getContext('2d');await Promise.all(['600 20px SS','italic 600 20px SS','400 20px IN','600 20px IN','500 20px MO'].map(f=>document.fonts.load(f,'A€×→')));await Promise.all(Object.values(FL).map(i=>i.decode()));return SC.map(s=>s.T)};
window.draw=(n,t)=>{g.setTransform(S,0,0,S,0,0);g.globalAlpha=1;SC[n].draw(t);};
window.shot=(n,t)=>{draw(n,t);return cv.toDataURL('image/png').slice(22)};
