# Household disposable income and public debt

[Open the two indicators](../Budget.html#income-debt) · [Results by country](../data/income-debt.csv) · [Original observations](../data/income-debt-inputs.csv) · [Provenance](../data/income-debt-sources.json)

## Scope and timing

Use the same 2027 stress test as the unemployment and budget calculations. All employees identified in the 32 ISCO unit groups scoring strictly above 60 in the central case lose their jobs on 1 January and stay unemployed for twelve months. There is no re-employment, replacement hiring or change in nominal GDP. The calendar deliberately concentrates the effect in one year. Actual adoption may take longer. These are conditional estimates. The Commission supplies the debt baseline only.

Assign each job to its country of employment even where the worker lives elsewhere. This can particularly overstate the resident impact in Luxembourg. Keep Ireland’s missing sections B and D and Portugal’s B and C out of the estimates. The published numbers cover identified employment only. Amounts in the results table use millions of 2027 euros before display rounding.

## Household income loss

This indicator estimates the change in household disposable income through lost employee earnings and unemployment benefits. A positive amount is a loss. Its share of GDP measures economic scale. It does not measure a percentage fall in total household income or consumption. Household composition, other transfers, capital income, behavioural responses and changes in tax liabilities outside the employment model are unobserved.

For each country, multiply affected employees with a fiscal valuation by their ISCO major-group gross wage. Subtract the income tax and employee contributions from the revenue module. Employer contributions never enter employee take-home pay. Multiply the three 2025 components by the same national 2027-to-2025 AMECO euro GDP deflator ratio used for public revenue in the budget module.

For contact centre salespersons (5244) in Greece, Cyprus and Latvia, earnings fall below the lowest available fiscal case. Exclude these 5,702.17 estimated workers from wages and from benefits in the household calculation. Their jobs still count in unemployment and spending. This leaves 15,624,040.79 valued workers out of 15,629,742.96 simulated losses. Never interpret a missing tax estimate as zero tax.

Covered gross benefits = national additional gross expenditure × valued job losses / all simulated job losses. This assigns the same average cost as the budget module. Its 2024 ESSPROS expenditure per unemployed person already incorporates historical benefit coverage and duration and was converted to 2027 euros there. Do not apply a second coverage factor or price adjustment.

Estimate net benefits by multiplying covered gross benefits by the national [Eurostat ESSPROS net-to-gross percentage](https://ec.europa.eu/eurostat/databrowser/view/spr_net_func/default/table?lang=en) divided by 100. Use annual UNE, SPR, NSP_PC_GSP for 2023, the latest common year in the archived extract. Only Cyprus has a 2024 observation in that extract. Preserve provisional flags (p) for Denmark, Germany, Greece, Spain and Sweden. Use the published percentage directly. Rounded gross and net totals provide a separate consistency check.

The [Eurostat net module](https://ec.europa.eu/eurostat/web/social-protection/information-data) accounts for taxes and social contributions on benefits. The published percentage covers the entire unemployment function, including other benefits and benefits in kind. The budget uses periodic full unemployment cash benefits alone. Applying the broader share assumes similar effective deductions. The resulting net payment is a proxy. The ratio is not a wage replacement rate. Individual entitlements and benefit taxation can differ.

Household income loss = lost take-home pay − estimated net unemployment benefits. Divide by nominal GDP and multiply by 100 for the GDP share. Sum country amounts before division. The EU net share shown is weighted by covered gross spending. The published EU percentage in the input table is retained for comparison.

## General government gross debt

Use the [European Commission AMECO debt archive](https://economy-finance.ec.europa.eu/economic-research-and-databases/economic-databases/ameco-database/download-annual-data-set-macro-economic-database-ameco_en) dated 24 November 2026. Take the 2027 consolidated general government gross debt forecast under the excessive deficit procedure, ESA 2010. Convert UDGG 1.0.99.0 from billions to millions of euros. Check the ratio against UDGG 1.0.319.0 using the existing nominal GDP (UVGD). The national sums differ from the separately rounded EU debt figure by €0.01 million. Use national sums for the EU dashboard.

Additional borrowing = lost public revenue in 2027 prices + full additional gross unemployment expenditure. This equals the deterioration between the baseline and simulated government balances. Assume the entire difference is financed by borrowing, including reduced debt repayment in a country with a surplus. Use the change in the signed balance even if the country remains in surplus.

Simulated debt = baseline debt + additional borrowing. Divide each stock by the same GDP and multiply by 100. The increase in percentage points therefore equals the budget deterioration in percentage points. The existing deficit is already reflected in baseline debt. Exclude household losses, mortgage balances and any further addition of the forecast deficit.

The reference keeps gross benefits without fiscal recovery. The [scenario grid](Scenarios.md) also credits estimated deductions on the full benefit budget. It applies the national rate to all recipients in the calculation, including workers with no wage valuation. The narrower estimate used for household income remains separate. No incremental interest, changes in cash holdings or other stock-flow adjustments are simulated. The result measures a one-year financing assumption, without modelling debt sustainability.

## Verification and data

The model checks archived [AMECO chapter 18](../data/ameco18.zip) and [Eurostat JSON](../data/spr_net_func.json) against pinned SHA-256 digests, verifies the three upstream data files and checks published ratios against amounts allowing for rounding. A separate audit reconstructs take-home pay from the occupation CSV, benefit amounts from per-person expenditure and borrowing from the change in signed balances. All national sums reconcile with the EU results. Missing sections and missing fiscal cases remain visible in the results and panel.
