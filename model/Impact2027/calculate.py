"""2027 earnings and debt bridge. No refresh or interpolation of missing tax data."""
from pathlib import Path
import csv, hashlib, io, json, math, shutil, zipfile
from .fetch import urls

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'Impact2027/sources'
EU = 'EU27_2020'
PIN = {'ameco18.zip':'14d290e5378befc7c8647f43ef8fdc99257ed53b04fe122a37cb3cae7daf4fec',
       'spr_net_func.json':'a1e4155ae4f4747f75adc77d6fbdbc0fa96fe5d5c6b95468d487c3a2e53a3420'}
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def close(x,y,tol=1e-6):
    if not math.isclose(x,y,abs_tol=tol,rel_tol=1e-12):
        raise ValueError(f'Inconsistent values {x} and {y}')

def raw_file(module, ledger):
    key = module+'/datos.json'
    path = ROOT/key
    prov = json.loads((path.parent/'procedencia.json').read_bytes())
    expected = prov['sha256'][key] if 'sha256' in prov else prov[key]['sha256']
    ledger[key] = digest(path)
    if expected != ledger[key]:
        raise ValueError('Unverified upstream file '+key)
    return json.loads(path.read_bytes())

def net_cell(source, geo, indicator, year):
    filters = dict(freq='A', spfunc='UNE', spdeps='SPR', indic_sp=indicator, geo=geo, time=str(year))
    assert set(filters)==set(source['id'])
    index = 0
    for axis, size in zip(source['id'],source['size'],strict=True):
        index = index*size + source['dimension'][axis]['category']['index'][filters[axis]]
    return source['value'].get(str(index)),source.get('status',{}).get(str(index),'')

def generate(target,country):
    if not __debug__:raise RuntimeError('Assertions required')
    assert all(digest(SRC/name)==v for name,v in PIN.items())
    ledger={}
    fiscal = raw_file('Fiscal',ledger)
    labour = raw_file('Paro2027',ledger)['paises']
    budget = raw_file('Social2027',ledger)['paises']
    members = fiscal['countries']
    assert len(members)==27 and set(members)|{EU}==labour.keys()==budget.keys()
    assert len(fiscal['profiles'])==32 and all(v['pts']>60 for v in fiscal['profiles'].values())
    with zipfile.ZipFile(SRC/'ameco18.zip') as archive:
        assert archive.testzip() is None and archive.getinfo('AMECO18.TXT').date_time[:3]==(2026,11,24)
        ameco={}
        for row in csv.DictReader(io.StringIO(archive.read('AMECO18.TXT').decode('latin1')),delimiter=';'):
            if row['CODE'].endswith('.UDGG'):
                assert row['CODE'] not in ameco
                ameco[row['CODE']]=row
    net = json.loads((SRC/'spr_net_func.json').read_bytes())
    indicator='NSP_PC_GSP'
    assert [g for g in members if net_cell(net,g,indicator,2024)[0] is not None]==['CY']
    rows, trace = {}, []
    for g in [*members,EU]:
        b,l = budget[g],labour[g]
        prefix = l['ameco']+'.1.0.'
        amount,ratio = [ameco[prefix+unit+'.0.UDGG'] for unit in ('99','319')]
        assert 'EUR' in amount['UNIT'] and 'Percentage of GDP' in ratio['UNIT']
        reported=float(amount['2027'])*1000
        gdp=b['pib_meur']
        close(100*reported/gdp,float(ratio['2027']),0.0001)
        cells=[net_cell(net,g,i,2023) for i in ('GSP_MIO_EUR','NSP_MIO_EUR',indicator)]
        gross,after,rate=[v for v,flag in cells]
        assert 0<rate<=100 and 0<after<=gross
        # Both published amounts and the percentage are rounded to two decimals.
        assert 100*(after-.005)/(gross+.005)-.005 <= rate <= 100*(after+.005)/(gross-.005)+.005
        flags=''.join(sorted(set(''.join(f for _,f in cells))))
        trace.append(dict(geo=g,ameco_code=amount['CODE'],debt_2027_billion_eur=amount['2027'],
            ameco_ratio_code=ratio['CODE'],debt_2027_pct_gdp=ratio['2027'],
            une_gross_2023_meur=gross,une_net_2023_meur=after,une_net_pct_gross_2023=rate,
            une_gross_flag=cells[0][1],une_net_flag=cells[1][1],une_rate_flag=cells[2][1]))
        if g!=EU:
            a=members[g]
            assert a['by'].keys()==fiscal['profiles'].keys()
            close(a['n'],b['nuevos']); close(a['n'],l['nuevos_parados'])
            close(a['n']-a['base'],b['sin_valor_fiscal'])
            assert 0<a['base']<=a['n']+1e-7
            scale=b['factor_25_27']/1e6
            items=[(job,x,a['families'][job[0]]) for job,x in a['by'].items()]
            close(math.fsum(x['n']*fam['pay'] for _,x,fam in items),l['masa_bruta_eur_2025'],.01)
            for job,x,fam in items:
                if x['base']==0 and x['n']>0:
                    assert job=='5244' and g in ('EL','CY','LV') and x['tax'] is None
                else:close(x['n'],x['base'])
            values=dict(valued_people=a['base'],gross_wages_meur=math.fsum(x['base']*fam['pay'] for _,x,fam in items)*scale,
                employee_tax_meur=a['tax']*scale,employee_contributions_meur=a['worker']*scale,
                covered_gross_benefits_meur=b['prestaciones_meur']*a['base']/a['n'],baseline_debt_meur=reported)
            close((a['tax']+a['worker']+a['firm'])*scale,b['recaudacion_perdida_meur'])
            values['estimated_net_benefits_meur']=values['covered_gross_benefits_meur']*rate/100
        else:
            values={k:math.fsum(r[k] for r in rows.values()) for k in values}
            close(values['baseline_debt_meur'],reported,.15)
            rate=100*values['estimated_net_benefits_meur']/values['covered_gross_benefits_meur']
            flags=''.join(sorted(set(''.join(r['net_source_flags'] for r in rows.values()))))
        wage=values['gross_wages_meur']-values['employee_tax_meur']-values['employee_contributions_meur']
        loss=wage-values['estimated_net_benefits_meur']
        extra=b['deterioro_meur']
        close(extra,b['saldo_base_meur']-b['saldo_simulado_meur'])
        close(extra,b['prestaciones_meur']+b['recaudacion_perdida_meur'])
        debt=values['baseline_debt_meur']
        close(extra*100/gdp,b['deterioro_pp'])
        rows[g]=dict(geo=g,country=country[g],year=2027,gdp_meur=gdp,additional_unemployed=b['nuevos'],
            excluded_people=b['sin_valor_fiscal'],**values,net_wages_meur=wage,benefit_retention_pct=rate,
            household_income_loss_meur=loss,income_loss_pct_gdp=100*loss/gdp,
            additional_borrowing_meur=extra,simulated_debt_meur=debt+extra,baseline_debt_pct_gdp=100*debt/gdp,
            simulated_debt_pct_gdp=100*(debt+extra)/gdp,debt_change_pp=100*extra/gdp,
            net_source_flags=flags,missing_sections=l['secciones_ausentes'].replace('Irlanda','Ireland'))
    for k in ['household_income_loss_meur','additional_borrowing_meur','simulated_debt_meur']:
        close(rows[EU][k],math.fsum(rows[g][k] for g in members))
    for name in PIN:shutil.copyfile(SRC/name,target/name)
    for name,records in [('income-debt.csv',list(rows.values())),('income-debt-inputs.csv',trace)]:
        with (target/name).open('w',encoding='utf-8-sig',newline='') as f:
            writer=csv.DictWriter(f,fieldnames=records[0].keys(),delimiter=';')
            writer.writeheader();writer.writerows(records)
    meta=dict(urls=urls,source_sha256=PIN,upstream_sha256=ledger,ameco_edition='2026-11-24',
        eurostat_updated=net['updated'],net_filter='A.UNE.SPR.NSP_PC_GSP, 2023',coverage_2024=['CY'],
        convention='National rates applied to matched gross spending. EU is the sum of national amounts.',
        output_sha256={k:digest(target/k) for k in ('income-debt.csv','income-debt-inputs.csv')})
    (target/'income-debt-sources.json').write_text(json.dumps(meta,indent=2),encoding='utf8',newline='\n')
    return rows
