# AI and European businesses · EU-27

[Open the dashboard](index.html) · [Integrity review](Integrity.md) · [Classification dictionary](data/classification-labels.csv) · [Audit counts](checks.json)

English edition reviewed on 22 December 2026. It replaces the edition of 18 December: occupations now add up to the employees Eurostat reports in each country and two-digit occupational group. See the [composition method](methods/Workforce.md). Open the HTML files locally with JavaScript enabled. Keep the data and methods folders beside them. External source links require internet access. This edition uses the archived project snapshot.

## Where to start

The [AI Vulnerability Ranking](index.html#vulnerability) compares all 27 member states by national exposure rate, exposed employee count or contribution to total EU exposure. Use Rank by to switch between views. Select a country on the map or in the table to compare it with the EU benchmark. [Central ranking](data/vulnerability-central.csv) · [Nine cases](data/vulnerability.csv) · [Definitions and coverage](methods/Vulnerability.md).

Choose a territory and select a cell in the [interactive stress test](index.html#explorer). Compare nine technology assumptions under the same adoption, displacement, timing and re-employment settings. Follow the links between impact pages to keep the selection. Download the current settings and results for all 252 cases or use the [full-year CSV](data/scenarios.csv). See the [scenario method](methods/Scenarios.md) for formulas and coverage.

| View | What it answers | Method |
| --- | --- | --- |
| [Overview](index.html) | How does exposure vary by country, year and business size? | [Coverage and weighting](methods/Workforce.md) |
| [Enterprises and employment](Employment.html) | Which activities and people are covered? | [Eurostat series](methods/Employment.md) |
| [Workforce](Workforce.html) | What mix of occupations might a business have? | [Composition model 2.2](methods/Workforce.md) |
| [Occupations](Occupations.html) | Which tasks and evidence drive each score? | [Exposure model 4.1](methods/Occupations.md) |
| [Revenue](Revenue.html) | How much labour tax and contribution income is at risk? | [Wages and valuation](methods/Revenue.md) |
| [Unemployment](Unemployment.html) | What would happen to the 2027 unemployment rate? | [Labour force arithmetic](methods/Unemployment.md) |
| [Benefits and government balance](Budget.html) | Who is affected and what is the budget effect? | [Education, occupation and expenditure](methods/Budget.md) |
| [Household income and public debt](Budget.html#income-debt) | How much take-home income is lost after benefits and what debt would finance the budget impact? | [Income and debt calculations](methods/IncomeDebt.md) |
| [Mortgage risk](Mortgages.html) | How sensitive are loan balances and arrears to unemployment? | [Bank and household models](methods/Mortgages.md) |

## Interpreting the stress test

The official employment and economic series provide inputs. Occupational shares, technology scores and simulated impacts are project estimates. A higher score means greater technical exposure. It does not give a dismissal probability. The impact grid recalculates the nine published combinations. Custom edits in the occupation explorer remain local.

The fixed reference calculation assumes all identified employees in the 32 ISCO unit groups scoring above 60 in the central case lose their jobs for the whole of 2027 and stay in the labour force. This gives 15.63 million additional unemployed people across the EU-27. The reconstructed unemployment rate rises from 6.15% to 13.15%, a change of 7.00 percentage points before rounding. The Commission baseline alone is a forecast. This extreme shock is an assumption.

The simulation adds €216.03 billion of benefits and €318.15 billion of lost revenue in 2027 prices. Holding GDP fixed, the government deficit rises from 3.70% to 6.31% of GDP. The corresponding €301.99 billion at 2025 prices is shown for reconciliation. Count this loss once.

The estimated household income loss is €229.99 billion, or 1.12% of EU GDP, after estimated net benefits. The estimate covers the workers with a fiscal valuation. Net benefit amounts use the broader 2023 unemployment function as a proxy. Financing the €534.18 billion budget deterioration entirely through borrowing raises general government debt from 84.74% to 87.36% of GDP. Household losses do not add to borrowing. See the [country results](data/income-debt.csv) and [input observations](data/income-debt-inputs.csv).

Crediting estimated taxes and contributions on benefits reduces additional borrowing to €516.39 billion and debt to 87.27% of GDP. This alternative uses a proxy for the wider unemployment function.

The change in equivalent non-performing balances ranges from −€16.71 billion to +€142.00 billion under the bank coefficient sensitivity test. The central value is +€37.27 billion. The coefficient is uncertain, the unemployment shock exceeds the historical range and actual bank losses depend on recoveries. Housing arrears include rent. See [limitations and checks](Integrity.md).

## Data conventions

Project CSVs use UTF-8, semicolons and decimal points. Import classification and geography codes as text to preserve leading zeroes, suffixes and dots. Original ECB and AMECO files retain their native formats. Blank means missing or inapplicable. Zero is a reported or calculated value. Amounts ending in eur use euros and meur uses millions of euros. Percentage points are labelled pp. Use full-precision values before rounding.

NACE classifies the enterprise’s activity. ISCO-08 classifies an occupation. ESCO identifies a more specific occupation. ISCED classifies education. SOC and O*NET provide bridge classifications. Link by classification, revision and code. ISCO 2166 covers graphic and multimedia designers. ESCO 2166.9 identifies graphic designer. Its lab evidence can differ from its parent while its task list remains shared.

The overview uses official EU series where available. Impact totals sum national counts and amounts before calculating rates. Never add an EU row to its members, parent activities to descendants, or an education breakdown to an occupation breakdown of the same job losses.

## Data and provenance

The [2024](data/workforce-2024.zip) and [2025](data/workforce-2025.zip) archives contain one file per member state and one EU file, plus a column dictionary. Other files are grouped by name under data. [ISCO](data/exposure-isco.csv) and [ESCO](data/exposure-esco.csv) cover the default technology assumptions. [Selected occupations](data/exposure-high.csv), [the SOC crosswalk](data/soc-isco.csv) and [a Spanish real estate example](data/revenue-real-estate-example.csv) support closer inspection.

Source manifests for [workforce](data/workforce-sources.json), [exposure](data/exposure-sources.json), [revenue](data/revenue-sources.json), [unemployment](data/unemployment-sources.json), [benefits](data/budget-sources.json) and [mortgages](data/mortgage-sources.json) retain original identifiers. Some links are rolling releases. The code and sources that produce these files are in the model folder of the public repository. [File checksums](SHA256SUMS.txt) identify this edition.
