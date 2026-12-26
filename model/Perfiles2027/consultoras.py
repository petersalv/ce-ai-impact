"""Fichas específicas y contraste independiente de familias profesionales."""
import csv, json, collections

def add_evidence(p,raw):
    refs={
     'bcg':['BCG · 2026','https://www.bcg.com/publications/2026/ai-will-reshape-more-jobs-than-it-replaces'],
     'mgi':['McKinsey Global Institute · 2026','https://www.mckinsey.com/mgi/our-research/Workforce-in-motion-Skills-and-pathways-to-future-jobs-in-the-United-States'],
     'forrester':['Forrester · 2026','https://www.forrester.com/blogs/how-ai-impacts-the-customer-service-job-market/'],
     'cog':['Cognizant · 2026','https://www.cognizant.com/en_us/insights/research/documents/new-work-new-world-2026-how-ai-is-reshaping-work_new.pdf']
    }
    # El signo es una interpretación ordinal. Las fuentes no publican estos coeficientes.
    def add(c,firm,sign,note,part):
        assert 'tasks' in p[c] and sign in [-1,0,1]
        assert firm not in p[c].get('studies',{})
        p[c].setdefault('studies',{})[firm]=[sign,note,part]
    for c,v in p.items():
        if 'bcg' in v:
            label=v['bcg']
            add(c,'bcg',{'sustitución':1,'divergencia':0}.get(label,-1),
                'El ejemplo de este puesto se clasifica como «'+label+'». La categoría de divergencia combina presión sobre puestos iniciales con continuidad de funciones avanzadas.',
                'Gráficos 5 y 6, pp. 10–14')
    add('4225','forrester',1,'En atención al cliente se prevé menor necesidad de representantes de entrada y más especialización. El vínculo SOC 43-4051 corresponde a ESCO 4225.1.','16 de julio, contratación y demanda')
    add('2330','mgi',-1,'En enseñanza secundaria se describe poca reducción de demanda por automatización y más tiempo de atención al alumnado.','Gráfico 14, panel 3')
    add('8332','mgi',-1,'Para conductores de camión pesado se mantienen la conducción y la manipulación de la carga. Los asistentes pueden reducir tareas de coordinación.','Gráfico 14, panel 4')
    add('5321','cog',-1,'La atención física y los procedimientos que exigen destreza dificultan sustituir al auxiliar de enfermería.','Página 25')
    add('5322','cog',-1,'Los cuidados personales requieren adaptación en tiempo real y trato directo. La correspondencia con los cuidados a domicilio es aproximada.','Página 25')
    add('7231','cog',-1,'En mecánica de automóviles, la IA ayuda al diagnóstico y a la documentación. La ejecución de reparaciones sigue dependiendo del mecánico.','Página 26')
    # Contraste separado. Selección de una sola familia SOC cuando el cruce no es ambiguo.
    titles=['Dirección','Negocios y finanzas','Informática y matemáticas','Arquitectura e ingeniería',
        'Ciencias naturales y sociales','Servicios comunitarios y sociales','Derecho','Docencia y bibliotecas',
        'Artes, deporte y medios','Profesiones sanitarias y técnicas','Apoyo sanitario','Protección',
        'Preparación y servicio de comida','Limpieza y mantenimiento de espacios','Servicios personales',
        'Ventas','Apoyo administrativo','Agricultura, pesca y silvicultura','Construcción y extracción',
        'Instalación, mantenimiento y reparación','Producción','Transporte y movimiento de materiales']
    families={str(11+2*i):[name,i+1,'superior' if i+1 in (1,2,3,4,5,6,7,8,9,16,17) else 'en la media' if i+1==10 else 'inferior'] for i,name in enumerate(titles)}
    assert list(families)[-1]=='53'
    links=collections.defaultdict(lambda:[set(),set()])
    e=json.loads((raw/'esco_11.json').read_bytes())
    codes={r['uri']:r['code'][:4] for r in e['_embedded']['results']}
    rows=list(csv.reader((raw/'esco.csv').read_text(encoding='utf-8-sig').splitlines(keepends=True)))
    assert rows[16][0]=='O*NET Id'
    for r in rows[17:]:
        c=r[3][-4:] if '/isco/' in r[3] else codes[r[3]]
        if c in p and 'tasks' in p[c] and r[-1] in ('exactMatch','exactISCO','closeMatch') and r[0][:2] in families:
            links[c][int(r[-1]=='closeMatch')].add(r[0][:7])
    for c,(exact,close) in links.items():
        soc=sorted(exact or close)
        if len(set(s[:2] for s in soc))==1:
            p[c]['comparison']=[soc[0][:2],'exacta' if exact else 'cercana',soc]
    return refs,families
