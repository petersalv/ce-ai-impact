# The model behind the figures

This folder holds the code and the archived sources that produce the data in [`English/data`](../English/data). You can run it from start to finish without downloading anything else.

## Repeat the study

You need Python 3.10 to 3.13, Node.js 22 or later and [Git LFS](https://git-lfs.com/). The pinned libraries have no ready-made packages for Python 3.14.

```bash
git lfs install
git clone https://github.com/petersalv/ce-ai-impact.git
cd ce-ai-impact
git lfs pull
cd model
python -m pip install -r requirements.txt
python run.py
```

It takes five to ten minutes and writes only inside this folder. At the end it compares its results in `output/data` with the published edition and lists any file that differs. `python run.py --compare` repeats only the comparison.

Git LFS downloads the two published workforce archives (251 MB). They are used only in the comparison. Without them the calculation still runs, and the comparison reports those two files as not downloaded.

The comparison accepts differences beyond the ninth significant digit, because the libraries used for the mortgage regressions vary slightly between computers. The occupation tables must match exactly, byte for byte. It skips the `*-sources.json` files, which record the hashes of intermediate files.

## Where the occupation matrix is

`run.py` writes it to `output/data/workforce-2024.zip` and `workforce-2025.zip`. The published copies are in [`English/data`](../English/data). Each archive has one table per country and one for the EU. Each row is an activity and business size, and the columns `pct_1111`, `pct_1112` and so on give the percentage in each four-digit ISCO-08 occupation. `columns.csv` names them.

The 2024 percentages for all sizes refer to employees. To get numbers of employees, multiply them by `employees` in `revenue-sections.csv`, not by `persons_employed` in the same table, which also counts the self-employed. This gives the 11.31% of the study when added up over the 27 countries and the occupations that score above 60.

## What each part does

They run in this order. The code comments and folder names are in Spanish, the working language of the study.

| Folder | Result | Method |
| --- | --- | --- |
| `Datos y metodología Eurostat` | Businesses and employment by activity and country | [Employment](../English/methods/Employment.md) |
| `IA2027`, `Perfiles2027` | Exposure score of each occupation | [Occupations](../English/methods/Occupations.md) |
| `Composicion` | Mix of occupations in each activity, country and business size, matched to Eurostat's national totals | [Workforce](../English/methods/Workforce.md) |
| `Fiscal` | Pay, taxes and contributions of the exposed employees | [Revenue](../English/methods/Revenue.md) |
| `Paro2027` | Unemployment in the 2027 exercise | [Unemployment](../English/methods/Unemployment.md) |
| `Social2027` | Education, benefits and public balance | [Budget](../English/methods/Budget.md) |
| `Hipotecas` | Mortgages and housing arrears | [Mortgages](../English/methods/Mortgages.md) |
| `Tools`, `Impact2027` | English tables, household income, public debt, the nine cases and the ranking | [Scenarios](../English/methods/Scenarios.md), [Vulnerability](../English/methods/Vulnerability.md) |

To test another assumption, start with the options in `Perfiles2027/motor.js`: the advance in AI capability and the score at which a task counts as exposed. Some checks expect the published values and will stop the run when a result changes.

## Sources

[`SOURCES.csv`](SOURCES.csv) lists every source file with its publisher, address and SHA-256 hash. The terms of each publisher are in [NOTICE.md](../NOTICE.md).

The archived files are the ones the study used. The scripts called `obtener`, `descargar`, `descarga` and `fetch` show how they were requested. The same addresses may now return newer figures, which would change the results.

## What cannot be repeated from here

- **EBA mortgage ratios.** They were typed by hand from the EBA Risk Dashboard into `Hipotecas/fuentes/eba.csv`. The PDF is not archived and has no hash, so check those figures against the EBA's own document.
- **Four reports**, by the European Commission, Cognizant, Boston Consulting Group and OpenAI. They are linked with the hash of the copy that was read, not included. The labels and figures taken from them are written in `Perfiles2027`.
- **The earlier results of the ten example businesses.** They come from the edition of 18 December 2026 and are kept in `Composicion/ejemplos_previos.json`.
- **The offline dashboard** in `English/`. This folder rebuilds its data, not its pages.
