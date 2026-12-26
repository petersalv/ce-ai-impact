# Sources and third-party notices

*AI & Work in Europe* combines official statistics and published research. The study selects, matches, rescales and models these data, so its results are not the results of the organisations below. None of them has reviewed or endorsed it.

The exact queries and files are listed in [Data & Sources](https://aiexposure.eu/project/data-and-sources/) and in the `*-sources.json` files of [`English/data`](English/data). The source files archived in [`model/`](model/README.md) keep these terms and are listed one by one, with their hashes, in [`SOURCES.csv`](model/SOURCES.csv).

Reports by the European Commission, Cognizant, Boston Consulting Group and OpenAI are linked there but not redistributed.

## Data

| Source | Used for | Terms |
| --- | --- | --- |
| Eurostat | Businesses, employment, earnings, taxes, benefits, housing | [Reuse with credit; changes must be stated](https://ec.europa.eu/eurostat/help/copyright-notice) |
| European Commission, AMECO | Population, labour market, GDP and public finances | [CC BY 4.0](https://commission.europa.eu/legal-notice_en) |
| European Commission, ESCO | Occupation titles and the link to O*NET | [Free reuse with acknowledgement](https://esco.ec.europa.eu/en/about-esco/faq) |
| European Central Bank | Housing loans and non-performing loans | [Free use with credit; changes must be stated](https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html) |
| European Banking Authority | Risk Dashboard, mortgage annex | [Reproduction authorised with credit](https://www.eba.europa.eu/legal-notice) |
| ILO, ILOSTAT | Employment by occupation and activity; ISCO-08 titles | [CC BY 4.0](https://www.ilo.org/rights-and-permissions) |
| ILO and NASK | Task descriptions and exposure scores | [CC BY 4.0](https://github.com/pgmyrek/2025_GenAI_scores_ISCO08) |
| Microsoft Research | AI applicability scores | [CC BY 4.0](https://github.com/microsoft/working-with-ai) |
| Anthropic Economic Index | Observed AI autonomy | [CC BY](https://huggingface.co/datasets/Anthropic/EconomicIndex) |
| O*NET | Occupation codes and titles | [CC BY 4.0](https://www.onetcenter.org/license_db.html) |
| UK Office for National Statistics | Occupation by industry; SOC 2020 coding index | [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) |
| Central Statistics Office, Ireland | NACE Rev. 2 to Rev. 2.1 correspondence | [CC BY 4.0](https://www.cso.ie/en/aboutus/whoweare/copyrightpolicy/) |
| Boletín Oficial del Estado, Spain | Official activity names (CNAE) | [Free reuse and redistribution with credit](https://www.boe.es/informacion/aviso_legal/index.php) |
| Natural Earth | Country outlines | [Public domain](https://www.naturalearthdata.com/about/terms-of-use/) |

## Required statements

- This publication uses the ESCO classification of the European Commission.
- Contains public sector information licensed under the Open Government Licence v3.0.
- Fuente de los datos: [Agencia Estatal Boletín Oficial del Estado](https://www.boe.es). The archived copies of Royal Decrees 475/2007 and 10/2025 are consolidated texts, for information only, last updated on 15 January 2025. Activity names taken from them are based on data from the Agencia Estatal Boletín Oficial del Estado.
- This project includes information from the O*NET database by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA), used under the CC BY 4.0 licence. O*NET® is a trademark of USDOL/ETA. The information has been modified. USDOL/ETA has not approved, endorsed or tested these modifications.
- Gmyrek, P., Berg, J., Kamiński, K., Konopczyński, F., Ładna, A., Nafradi, B., Rosłaniec, K. and Troszyński, M. (2025). *Generative AI and Jobs: A Refined Global Index of Occupational Exposure*. ILO Working Paper 140. Geneva: International Labour Office. © ILO. https://doi.org/10.54394/HETP0387. The scores have been adapted for this study.

## Fonts and software

- Inter, IBM Plex Mono and Source Serif 4 are distributed under the [SIL Open Font License 1.1](web/docs/fonts/README.md). The † glyph was copied between the subsets of each family.
- The website uses packages installed from npm, each under its own licence. GSAP has its own [standard licence](https://gsap.com/standard-license) and is not covered by the MIT licence of this repository. The 3D world uses [three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE), under the MIT licence.
- The islands and landmarks of *Walk Europe* are original models built in code.
