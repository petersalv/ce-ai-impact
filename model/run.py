"""Rebuild the study's figures from the archived sources.

    python run.py              rebuild everything, about ten minutes
    python run.py --compare    only compare output/data with the published edition

Needs Python 3.10 to 3.13 with requirements.txt, and Node.js 22 or later.
The comparison also needs the two workforce archives, which Git LFS downloads.
Nothing is downloaded. Every result is written inside this folder.
"""
import csv, io, json, math, os, subprocess, sys, time, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PUBLISHED = ROOT.parent / 'English' / 'data'
OUTPUT = ROOT / 'output' / 'data'
EUROSTAT = 'Datos y metodología Eurostat'

STEPS = [
    ('Business and employment statistics', [f'{EUROSTAT}/preparar.py', f'{EUROSTAT}/pruebas.cjs']),
    ('Exposure of each occupation', ['IA2027/preparar.py', 'Perfiles2027/preparar.py',
        'Perfiles2027/evidencia.py', 'Perfiles2027/publicar.cjs']),
    ('Occupations in each activity and country', ['Composicion/referencias.py', 'Composicion/preparar.py',
        'Composicion/extraer_asalariados.py', 'Composicion/semilla.cjs', 'Composicion/ajustar.py',
        'Perfiles2027/publicar.cjs', 'Perfiles2027/verificar.cjs', 'Composicion/validar_paises.cjs',
        'Composicion/pruebas.cjs', 'Composicion/ejemplos.cjs', 'Composicion/publicar.cjs',
        'Composicion/exportar.cjs', 'Composicion/empaquetar.py', 'Composicion/resumen.cjs',
        'Composicion/comprobar_medias.py']),
    ('Pay, taxes and contributions', ['Fiscal/composicion.cjs', 'Fiscal/calcular.py', 'Fiscal/validar.py',
        'Fiscal/ejemplo.cjs']),
    ('Unemployment', ['Paro2027/calcular.py', 'Paro2027/validar.py']),
    ('Education, benefits and public balance', ['Social2027/calcular.py', 'Social2027/validar.py']),
    ('Mortgages and housing arrears', ['Hipotecas/calcular.py', 'Hipotecas/validar.py']),
    ('English edition', ['Tools/labels.py', 'Tools/tables.py', 'Tools/matrix.py', 'Tools/verify_matrix.py',
        'Impact2027']),
]


def run(step):
    if step.endswith('.cjs'):
        command = ['node', step]
    elif step.endswith('.py'):
        command = [sys.executable, '-B', '-X', 'utf8', step]
    else:
        command = [sys.executable, '-B', '-X', 'utf8', '-m', step]
    start = time.time()
    done = subprocess.run(command, cwd=ROOT, capture_output=True)
    print(f'  {step}  {time.time() - start:.0f} s', flush=True)
    if done.returncode:
        sys.exit((done.stdout + done.stderr).decode('utf8', 'replace')[-3000:])


def number(text):
    try:
        return float(text)
    except ValueError:
        return None


def same_value(a, b):
    if a == b:
        return True
    x, y = number(a), number(b)
    # Linear algebra libraries differ in the last digits.
    return x is not None and y is not None and math.isclose(x, y, rel_tol=1e-9, abs_tol=1e-9)


def same_table(a, b):
    if a == b:
        return True
    left, right = (list(csv.reader(io.StringIO(t.decode('utf-8-sig')), delimiter=';')) for t in (a, b))
    return len(left) == len(right) and all(
        len(r) == len(s) and all(map(same_value, r, s)) for r, s in zip(left, right))


def same_json(a, b):
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same_json(a[k], b[k]) for k in a)
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(map(same_json, a, b))
    if isinstance(a, float) or isinstance(b, float):
        return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)
    return a == b


def same_file(new, old):
    if new.name.startswith('workforce-20'):
        with zipfile.ZipFile(new) as a, zipfile.ZipFile(old) as b:
            tables = sorted(n for n in a.namelist() if n.endswith('.csv'))
            return tables == sorted(n for n in b.namelist() if n.endswith('.csv')) and all(
                a.read(n) == b.read(n) for n in tables)
    a, b = new.read_bytes(), old.read_bytes()
    if new.suffix == '.csv':
        return same_table(a, b)
    if new.suffix == '.json':
        return same_json(json.loads(a), json.loads(b))
    return a == b


def not_downloaded(path):
    """True if Git LFS has left a short text pointer in place of the file."""
    with path.open('rb') as f:
        return f.read(40).startswith(b'version https://git-lfs')


def compare():
    # The source lists hold the hashes of intermediate files, which change with the line endings.
    names = sorted(p.name for p in OUTPUT.iterdir() if not p.name.endswith('-sources.json'))
    different = []
    for name in names:
        old = PUBLISHED / name
        if not old.exists():
            different.append(f'{name}: not in the published edition')
        elif not_downloaded(old):
            different.append(f'{name}: not compared. Run "git lfs pull" and then "python run.py --compare"')
        elif not same_file(OUTPUT / name, old):
            different.append(f'{name}: different')
    print(f'\n{len(names) - len(different)} of {len(names)} files match English/data.')
    if different:
        sys.exit('\n'.join(different))


if __name__ == '__main__':
    if '--compare' not in sys.argv:
        os.environ['PYTHONDONTWRITEBYTECODE'] = '1'
        (ROOT / 'Tools' / 'reference').mkdir(exist_ok=True)
        if any(map(not_downloaded, PUBLISHED.glob('workforce-20*.zip'))):
            print('The published workforce archives are not downloaded. Run "git lfs pull" to compare them.\n', flush=True)
        for title, steps in STEPS:
            print(title, flush=True)
            for step in steps:
                run(step)
    compare()
