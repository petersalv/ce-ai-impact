'use strict';
// Browser and offline exports use the same accounting and monthly cohorts.
function simulate2027(model,geo,index,policy){
 const {adoption,displacement,returning,months,rollout}=policy;
 const starts=rollout===12?12:1, fraction=adoption*displacement/10000;
 let duration=0;
 for(let i=0;i<starts;i++){
  const remaining=12-i;
  duration+=(remaining-Math.max(0,remaining-months)*returning/100)/starts;
 }
 const scale=fraction*duration/12;
 const members=geo==='EU27_2020'?Object.values(model.members):[model.members[geo]];
 const {advance,cut,ids}=model.runs[index];
 const out={geo,advance_pct:advance,task_cut:cut,groups:ids.length,adoption_pct:adoption,
  displacement_pct:displacement,returning_pct:returning,months_out:months,rollout_months:starts};
 const add=(name,value)=>{out[name]=(out[name]??0)+value};
 for(const c of members){
  const [selected,valued,wage,revenue]=c.cases[index];
  const average=selected*scale, rise=100*average/c.labour;
  const benefits=c.cost*average/1e6;
  add('selected_employees',selected);
  add('displaced',selected*fraction);
  add('average_extra_unemployed',average);
  add('unvalued_average',Math.max(0,selected-valued)*scale);
  add('labour_force',c.labour);
  add('baseline_unemployed',c.unemployed);
  add('gdp_meur',c.gdp);
  add('baseline_balance_meur',c.balance);
  add('baseline_debt_meur',c.debt);
  add('revenue_lost_2025_meur',revenue*scale);
  add('revenue_lost_meur',revenue*c.factor*scale);
  add('benefits_meur',benefits);
  add('return_meur',benefits*(1-c.retention));
  add('household_income_loss_meur',(wage*c.factor-c.cost*valued*c.retention/1e6)*scale);
  // Apply the nonlinear bank response nationally, before aggregation.
  for(const [key,beta] of Object.entries(model.bank)){
   const pct=rise===0?c.npl:100/(1+(100/c.npl-1)*Math.exp(-beta*rise));
   add('npl_'+key+'_meur',c.loans*(pct-c.npl)/100);
  }
  add('beyond_bank_sample',Number(rise>model.maxBank));
  add('beyond_housing_sample',Number(rise>model.maxHousing));
 }
 const x=out, ratio=v=>100*v/x.gdp_meur;
 x.baseline_rate_pct=100*x.baseline_unemployed/x.labour_force;
 x.unemployment_rise_pp=100*x.average_extra_unemployed/x.labour_force;
 x.unemployment_pct=x.baseline_rate_pct+x.unemployment_rise_pp;
 x.average_employment=x.labour_force-x.baseline_unemployed-x.average_extra_unemployed;
 x.housing_arrears_pct=model.scope[geo].arrears+model.housing*x.unemployment_rise_pp;
 for(const mode of ['gross','net']){
  const extra=x.revenue_lost_meur+x.benefits_meur-(mode==='net'?x.return_meur:0);
  const balance=x.baseline_balance_meur-extra,debt=x.baseline_debt_meur+extra;
  x[mode+'_borrowing_meur']=extra;
  x[mode+'_balance_meur']=balance;
  x[mode+'_balance_pct']=ratio(balance);
  x[mode+'_deficit_pct']=Math.max(0,-ratio(balance));
  x[mode+'_debt_meur']=debt;
  x[mode+'_debt_pct']=ratio(debt);
 }
 return out;
}
function scenarioRows(model,policy){
 return Object.keys(model.scope).flatMap(g=>model.runs.map((r,i)=>simulate2027(model,g,i,policy)));
}
function scenarioCSV(rows){
 const keys=Object.keys(rows[0]);
 return [keys.join(';'),...rows.map(r=>keys.map(k=>r[k]).join(';'))].join('\r\n')+'\r\n';
}
if(typeof module!=='undefined') module.exports={simulate2027,scenarioRows,scenarioCSV};
