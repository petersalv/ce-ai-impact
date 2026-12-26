'use strict';
// A national ratio is computed before employment policy assumptions are applied.
function rankCountries(model,index,policy,view='relative'){
 const simulate=typeof module==='undefined'?simulate2027:require('./scenarios.js').simulate2027;
 const eu='EU27_2020';
 const members=Object.keys(model.members);
 const counts=Object.fromEntries(members.map(g=>[g,model.members[g].cases.map(c=>c[0])]));
 counts[eu]=model.runs.map((_,i)=>members.reduce((n,g)=>n+counts[g][i],0));
 const shares={},contributions={};
 for(const g of [eu,...members]){
  shares[g]=counts[g].map(n=>100*n/model.scope[g].included);
  contributions[g]=counts[g].map((n,i)=>g===eu?100:100*n/counts[eu][i]);
 }
 // The EU denominator is common across countries within a case.
 const order=view==='relative'?shares:counts;
 const sorted=members.slice().sort((a,b)=>order[b][index]-order[a][index]||a.localeCompare(b));
 const rank=(values,g)=>g===eu?'':1+members.filter(k=>values[k][index]>values[g][index]).length;
 return [eu,...sorted].map(g=>{
  const x=simulate(model,g,index,policy),s=model.scope[g],v=shares[g][index];
  return {geo:g,country:s.name,advance_pct:x.advance_pct,task_cut:x.task_cut,
   rank:rank(shares,g),
   vulnerability_pct:v,eu_gap_pp:v-shares[eu][index],
   central_pct:shares[g][4],minimum_pct:Math.min(...shares[g]),maximum_pct:Math.max(...shares[g]),
   included_employees:s.included,selected_employees:x.selected_employees,
   classified_pct:100*s.classified/s.included,missing_sections:s.missing,
   mean_exposure_points:s.mean_points[index],
   adoption_pct:x.adoption_pct,displacement_pct:x.displacement_pct,returning_pct:x.returning_pct,
   months_out:x.months_out,rollout_months:x.rollout_months,
   displaced:x.displaced,average_extra_unemployed:x.average_extra_unemployed,
   unemployment_rise_pp:x.unemployment_rise_pp,
   gross_deterioration_pp:100*x.gross_borrowing_meur/x.gdp_meur,
   net_deterioration_pp:100*x.net_borrowing_meur/x.gdp_meur,
   household_loss_pct_gdp:100*x.household_income_loss_meur/x.gdp_meur,
   npl_low_meur:x.npl_low_meur,npl_high_meur:x.npl_high_meur,
   unvalued_average:x.unvalued_average,beyond_bank_sample:x.beyond_bank_sample,
   count_rank:rank(counts,g),eu_contribution_pct:contributions[g][index],contribution_rank:rank(counts,g),
   central_employees:counts[g][4],minimum_employees:Math.min(...counts[g]),maximum_employees:Math.max(...counts[g]),
   central_contribution_pct:contributions[g][4],minimum_contribution_pct:Math.min(...contributions[g]),
   maximum_contribution_pct:Math.max(...contributions[g]),ranking_view:view,display_rank:rank(order,g)};
 });
}
function rankingCSV(rows){
 const quote=v=>typeof v==='string'&&/[;"\r\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':v;
 const keys=Object.keys(rows[0]);
 return [keys.join(';'),...rows.map(r=>keys.map(k=>quote(r[k])).join(';'))].join('\r\n')+'\r\n';
}
if(typeof module!=='undefined')module.exports={rankCountries,rankingCSV};
