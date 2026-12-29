/* eslint-disable */
/**
 * The six animated charts of /project/charts/, drawn on a canvas as pure functions of time.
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

/* 2 not coders */
const s2=(()=>{const T=12.5,r=rng(3),N=625,A=[['of',438],['it',100],['ot',87]],D=[];const GA=2.399963;
 const ph=(k,c)=>[Math.cos(k*GA)*c*Math.sqrt(k+.5),Math.sin(k*GA)*c*Math.sqrt(k+.5)];
 const C={it:[675,428],ot:[690,748],of:[300,655]},c=10.9;let o=[...Array(N).keys()];for(let i=N-1;i;i--){const j=Math.floor(r()*(i+1));[o[i],o[j]]=[o[j],o[i]]}
 let k=0;A.forEach(([n,m])=>{for(let i=0;i<m;i++,k++){const a=ph(o[k],c),b=ph(i,c);D.push({n,i,ax:432+a[0],ay:640+a[1],bx:C[n][0]+b[0],by:C[n][1]+b[1],j:r()})}});
 const st={it:1.9,ot:3.7,of:4.9};
 return{T,draw(t){frame('EU-27',SRC,'Technical exposure, not a forecast of job losses');const e=sg(t,11.2,12.3);
  D.forEach(d=>{const s=st[d.n]+d.j*.5;const q=sg(t,s,s+1)*(1-sg(t,11.1+d.j*.3,12+d.j*.3));const x=lerp(d.ax-(d.n=='it'?0:132*sg(t,1.8,2.9)*(1-e)),d.bx,q),y=lerp(d.ay,d.by,q)-Math.sin(q*Math.PI)*26*d.j;
   let col=WARM;if(d.n=='it')col=mix(WARM,ICE,q);if(d.n=='ot')col=mix(WARM,'#6d93a5',q);
   if(d.n=='of'){const hl=sg(t,7.6+d.i*.0012,8+d.i*.0012)*(1-e);col=d.i<197?mix(WARM,'#fff3e2',hl):mix(WARM,'#b97a3c',hl)}
   dot(x,y,lerp(4.5,4.5,q),col)});
  const f=1-sg(t,11,11.3,p=>p),L=(k,s)=>sg(t,s,s+.4,out)*f;
  const la=L('it',3.05);tx('*16%*',C.it[0],594,{f:'600 60px SS',a:la,al:'center',em:ICE});tx('Software & IT',C.it[0],626,{f:'600 25px IN',a:la,al:'center'});
  const lb=L('ot',4.85);tx('*14%*',C.ot[0],906,{f:'600 60px SS',a:lb,al:'center',em:'#a9c4d0'});tx('Finance & others',C.ot[0],938,{f:'600 25px IN',a:lb,al:'center'});
  const lc=L('of',5.9);tx('*70%*',M,416,{f:'600 104px SS',a:lc});tx('Office & clerical',M+4,944,{f:'600 25px IN',a:lc*(1-sg(t,7.6,7.9)),al:'left'});
  const ld=L('g',8)*1;tx('White: general office clerks, 32%',M+4,944,{f:'600 25px IN',a:ld});
  titles(t,T,[[0,['Picture a job exposed to AI.','Did you picture a *coder?*'],['15.6m EU employees in highly exposed jobs. 1 dot = 25,000.']],
   [2,['Only 16% work','in software or IT.'],[]],
   [5.2,['*7 in 10* do office','and clerical work.'],['The quiet side of the AI debate.']],
   [7.7,['Nearly 1 in 3 is a','*general office clerk.*'],['About twice as many as all software and IT jobs.']]],60)}}})();

/* 3 safety net */
const FL={};const s3=(()=>{const T=12,y1=395,y0=895,K=Object.keys(V.net).filter(k=>k!='EU').sort((a,b)=>V.net[b]-V.net[a]),cw=(W-2*M)/27,Y=v=>lerp(y0,y1,v/100),R=13;
 K.forEach(k=>{const im=new Image();im.src=`../../../node_modules/flag-icons/flags/1x1/${k=='EL'?'gr':k.toLowerCase()}.svg`;FL[k]=im});
 const flag=(k,x,y,r)=>{g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();g.drawImage(FL[k],x-r,y-r,2*r,2*r);g.restore();g.strokeStyle=INK;g.lineWidth=1;g.beginPath();g.arc(x,y,r,0,7);g.stroke()};
 return{T,draw(t){frame('EU-27','Eurostat, European Commission · 22 Dec 2026','Stress test, not a forecast. Averages, not entitlements');
  const back=sg(t,10.8,11.7),fin=sg(t,6.3,6.8,out)*(1-sg(t,10.5,10.8,p=>p));
  const la=1-sg(t,1.7,1.9,p=>p)*.65*(1-back);g.globalAlpha=la;g.fillStyle=TXT;g.fillRect(M,y1+R+1,W-2*M,2.5);g.globalAlpha=1;
  tx('€100 of lost pay',M,y1-24,{f:'600 23px IN',c:TXT});
  g.fillStyle='#5d7f90';g.fillRect(M,y0+R+1,W-2*M,2);tx('€0',M,y0+R+32,{f:'600 21px IN',c:MUT});
  const qa=1-sg(t,1.6,1.9,p=>p)+sg(t,11.5,11.95,p=>p);tx('€?',W/2,745,{f:'600 260px SS',al:'center',c:'#2a5367',a:cl(qa)});
  K.forEach((k,i)=>{const x=M+cw*(i+.5),v=V.net[k],yv=Y(v),s=1.9+i*.085,d=yv-y1,tf=.2+.75*Math.sqrt(d/500);let y,nd=0,land=t>=s+tf;
   if(t<s)y=y1;else if(!land)y=y1+d*Math.pow((t-s)/tf,2);else{const u=t-s-tf;nd=Math.max(-1,Math.exp(-4.2*u)*Math.sin(13*u))*(12+d*.045);if(u>1.5)nd=0;y=yv+(nd>0?Math.min(nd,y0+R-yv+6):nd*1.1)}
   y=lerp(y,y1,back);const on=sg(t,s-.2,s+.1)*(1-back),lit=(land?1:0)*(1-back);
   const h0=y0+R-(yv+R);if(on>0){g.fillStyle=mix(INK,land?'#1f6079':'#17384a',on);g.fillRect(x-cw/2+2,yv+R+2,cw-4,h0)}
   if(on>0){g.strokeStyle=mix(INK,ICE,on);g.lineWidth=3;g.beginPath();g.moveTo(x-cw/2+2,yv+R+1);g.quadraticCurveTo(x,yv+R+1+Math.max(0,nd)*2,x+cw/2-2,yv+R+1);g.stroke()}
   flag(k,x,y,R);
   if(land){const a=sg(t,s+tf+.3,s+tf+.6)*(1-sg(t,10.5,10.8,p=>p));tx(''+Math.round(v),x,yv-R-8,{f:'600 17px IN',al:'center',a,c:k=='RO'||k=='DE'?WARM:TXT})}});
  [['DE','Germany','€78'],['ES','Spain','€25'],['RO','Romania','€2']].forEach(([k,n,v],i)=>{const a=sg(t,6.3+i*.35,6.7+i*.35,out)*(1-sg(t,10.5,10.8,p=>p));if(a<=0)return;const y=478+i*74;g.save();g.globalAlpha=a;flag(k,440,y-17,22);g.restore();tx(n,478,y-5,{f:'600 32px IN',a});tx(v,W-M,y,{f:'600 60px SS',a,al:'right',c:WARM})});
  titles(t,T,[[0,['€100 of lost pay. How much','would benefits replace?'],['Stress test: highly exposed jobs vanish for a year.']],
   [2,['Same €100.','27 different safety nets.'],['Average net benefits per unemployed person.']],
   [6.3,['Same €100. *Germany* puts','back €78. *Romania*, €2.'],['Averages include people who get no benefits.','Germany includes means-tested support.']]],56)}}})();

/* 4 graduates */
const s4=(()=>{const T=12.4,r=rng(11),cw=(W-2*M)/25,F=[],ord=[...Array(100).keys()];for(let i=99;i;i--){const j=Math.floor(r()*(i+1));[ord[i],ord[j]]=[ord[j],ord[i]]}
 // the people who fall: first 4 already out, next 8 in the stress test
 const out4=ord.slice(0,4),ex=ord.slice(4,12);
 const man=(x,y,a,c,h=1)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.arc(0,-21,6.6,0,7);g.fill();g.beginPath();g.roundRect(-8,-12,16,34,[8,8,4,4]);g.fill();g.restore()};
 const G=i=>[M+cw*(i%25+.5),372+Math.floor(i/25)*66],slot=k=>[M+cw*(k+.5)*1.0,732];
 return{T,draw(t){frame('EU-27','Eurostat, European Commission · 22 Dec 2026','Stress test, not a forecast. Education split is estimated');
  const back=sg(t,11.2,12.2),f=1-sg(t,10.9,11.2,p=>p);
  for(let i=0;i<100;i++){const[x,y]=G(i);const k4=out4.indexOf(i),k=ex.indexOf(i);
   if(k4>=0||k>=0){g.globalAlpha=k4>=0?1:sg(t,3+k*.24,3.2+k*.24)*(1-back);g.strokeStyle='#355a6d';g.lineWidth=1.5;g.setLineDash([3,4]);g.beginPath();g.roundRect(x-9,y-27,18,50,9);g.stroke();g.setLineDash([]);g.globalAlpha=1}
   if(k4>=0){const[a,b]=slot(k4);man(a,b,0,WARM);continue}
   if(k<0){man(x,y,0,ICE);continue}
   const st=3+k*.24,u=cl((t-st)/.85),[a,b]=slot(4+k);let X=x,Y=y,A=0,c=ICE;
   if(t>=st){const lean=cl((t-st)/.22);if(u<1){const q=cl((t-st-.12)/.73);X=lerp(x,a,q);Y=lerp(y,b,q*q)-Math.sin(q*Math.PI)*18;A=(x<a?1:-1)*(lean*.5+q*5.78);c=mix(ICE,WARM,q)}else{const v=t-st-.85;X=a;Y=b-Math.abs(Math.sin(v*11))*13*Math.exp(-6*v);c=WARM}}
   if(back>0){X=lerp(X,x,back);Y=lerp(Y,y,back);c=mix(WARM,ICE,back)}F[k]=[X,Y,A,c]}
  F.forEach(q=>t>=0&&man(...q));
  g.fillStyle='#5d7f90';g.fillRect(M,760,W-2*M,2);
  const n=4+ex.filter((_,k)=>t>=3+k*.24+.85).length,nn=back>.5?4:n;
  tx('Out of work',M,674,{f:'600 25px IN',c:WARM});tx('in every 100 graduates',W-M,664,{f:'600 25px IN',c:MUT,al:'right'});
  const pz=n>4&&back==0?Math.exp(-7*((t-3-.85)%.24+ (t>5.6?1:0))):0;
  g.save();g.translate(W-M,752);g.scale(1+pz*.05,1+pz*.05);tx('*'+nn+'*',0,0,{f:'600 100px SS',al:'right'});g.restore();
  const l=(s0,x,h,v,c)=>{const e=sg(t,s0,s0+.4,out)*f;tx(h,x,808,{f:'600 23px IN',c:TXT,a:e});tx(v[0],x,866,{f:'600 56px SS',c,a:e});tx(v[1],x,906,{f:'400 23px IN',c:MUT,a:e})};
  [['Low education','12.1%',M,'#a9c4d0'],['Medium education','5.8%',M+270,ICE],['Graduates','4.1%',M+540,WARM]].forEach(([h,v,x,c])=>{const a=cl(1-sg(t,5.8,6.1,p=>p)+sg(t,11.9,12.35,p=>p));tx(h,x,808,{f:'600 23px IN',a});tx(v,x,866,{f:'600 56px SS',c,a});if(x==M)tx('Unemployment rate, 2027 forecast',M,906,{f:'400 23px IN',c:MUT,a})});
  l(6.2,M,'Low education',['×1.3','12.1% → 15.2%'],'#a9c4d0');l(6.6,M+270,'Medium education',['×2.3','5.8% → 13.2%'],ICE);l(7,M+540,'Graduates',['×3.0','4.1% → 12.2%'],WARM);
  tx('Unemployment rate: 2027 forecast → stress test',M,950,{f:'400 21px IN',c:MUT,a:sg(t,6.2,6.6)*f});
  titles(t,T,[[0,['A degree protects you','from unemployment.'],['2027 forecast: 4 in every 100 EU graduates out of work.']],
   [2.1,['What if every job highly','exposed to AI vanished?'],['One year without work for 15.6 million people.']],
   [5.9,['Graduates’ unemployment','would *triple.*'],['No other education group would be hit as hard.']]],58)}}})();

/* 5 tasks */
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

const SC=[s1,s2,s3,s4,s5,s6];
window.init=async s=>{S=s;cv.width=W*s;cv.height=H*s;g=cv.getContext('2d');await Promise.all(['600 20px SS','italic 600 20px SS','400 20px IN','600 20px IN','500 20px MO'].map(f=>document.fonts.load(f,'A€×→')));await Promise.all(Object.values(FL).map(i=>i.decode()));return SC.map(s=>s.T)};
window.draw=(n,t)=>{g.setTransform(S,0,0,S,0,0);g.globalAlpha=1;SC[n].draw(t);};
window.shot=(n,t)=>{draw(n,t);return cv.toDataURL('image/png').slice(22)};
