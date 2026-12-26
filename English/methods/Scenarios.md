# How to compare the 2027 scenarios

[Open the stress test](../index.html#explorer) · [Full-year results](../data/scenarios.csv) · [Model inputs](../data/scenario-inputs.json) · [Selected occupations](../data/scenario-groups.csv) · [Employee weights and wages](../data/scenario-weights.csv)

## Read the grid

Choose a territory, an outcome and a cell. A row changes the assumed technical advance. A column changes the threshold for counting tasks. All nine cells share the current employment settings. The overview and four impact pages carry those settings through their direct links. Reset restores the extreme employment assumptions and the centre cell for the selected territory. Detailed tables below the explorer remain fixed to the reference case. Edits in the occupation and company tools stay local to those tools.

| 2027 technical advance | Threshold 45 | Threshold 50 | Threshold 55 |
| --- | --- | --- | --- |
| 0% | 18.59m | 14.81m | 4.52m |
| +7.5% | 20.93m | 15.63m | 13.43m |
| +15% | 26.33m | 20.86m | 16.56m |

These are EU employees in selected occupations before adoption. The extremes illustrate sensitivity to assumptions. They carry no probability weights. Each task enters coverage at or above the chosen threshold after applying technical advance. Each ISCO occupation enters the impact calculation strictly above 60 exposure points before rounding. Both thresholds remain discrete. Technology, adoption and displacement are separate assumptions.

## From people employed to lost jobs

Use the 2024 official business total for people employed, including working owners. Employee totals sum the national payroll populations. Available sections omit B and D in Ireland and B and C in Portugal. The occupation mix, adjusted to national employee totals, is applied to employees. Keep unidentified employees outside the shock. The central share for all people employed on the overview uses a different denominator and a threshold of at least 60.

For each country, multiply section employees by all-size workforce shares, with UK detail enabled. Sum the weights of selected ISCO groups. Multiply this count by the employee share at adopters and then by the displaced share there. Each displaced job represents one worker. All groups and countries use the same user-selected rates. No hiring offsets the initial loss. Commuting can bias national unemployment, especially in Luxembourg.

## Timing and re-employment

The reference assumes full adoption and displacement on 1 January and no return to work for twelve months. Monthly rollout assigns one twelfth of losses to the first day of each month. In every cohort the selected share returns after the specified number of full months at the previous wage and fiscal terms. Remaining workers stay unemployed through December. Only months inside 2027 count.

A cohort with T months left, return share r and delay d contributes T − r × max(0, T − d) months per worker. Divide total months by twelve to obtain average additional unemployment. With no returns, equal monthly cohorts contribute 6.5 months per worker. With January losses and half returning after six months, the average is nine months. A later return can fall outside 2027.

Keep the implied labour force fixed. Subtract average additional unemployment from baseline employment. Add it to the baseline unemployment count before dividing by the labour force. Wage losses, lost revenue and benefits follow the same time weights. Scaling historical average benefit spending by months is an approximation. Entitlement rules, exhaustion of benefits and duration-specific payments are outside the model.

## Revenue, households and public finances

Use the national 2025 tax and wage assumptions and convert the flows with each country’s AMECO GDP deflator ratio for 2027 versus 2025. All monetary output columns ending in meur are millions of 2027 euros except explicitly dated fields and mortgage balances. For wages outside the published fiscal schedule, omit both earnings and associated net benefits from household losses. Keep these workers in employment and gross spending. The coverage gap can grow when new occupational groups enter.

Household losses equal take-home earnings forgone less matched net benefits. The public budget covers all additional benefits. Gross borrowing equals labour revenue lost plus gross benefits. The alternative credits the estimated fiscal return on all additional benefits, using one minus each country’s 2023 [Eurostat net-to-gross share](https://ec.europa.eu/eurostat/databrowser/view/spr_net_func/default/table?lang=en) for the wider unemployment function. This proxy may differ from actual taxes and contributions on full unemployment payments.

For each case, subtract extra borrowing from the baseline balance and add it once to baseline debt. Divide by the same nominal GDP. A surplus first absorbs the shock before a deficit appears. EU ratios use sums of national amounts and denominators. In the reference case the fiscal return is €17,787.78 million on the whole budget, versus €17,787.42 million implied by the narrower household calculation. Do not add household losses to public borrowing.

## Housing sensitivity

Apply the annual average rise in unemployment to each national bank model on the logit scale. Apply the same lower or upper coefficient across countries and sum changes in euros on June 2026 housing loans. The endpoints of the coefficient’s 95% confidence interval give a sensitivity range for non-performing balances. A negative change is possible. The range excludes uncertainty about the shock and extrapolation. It is neither a prediction interval nor an estimate of final bank losses. Household arrears include rent and use the relevant national or EU baseline and a linear response.

## Reproduce a comparison

The interactive download includes the current employment assumptions for all nine technology combinations across 27 countries and the EU. The full-year CSV always uses the reference employment settings. Both use UTF-8, semicolons and decimal points. Keep ISCO codes as text. Use the groups file to select occupations and the weights file to reconstruct country totals. A blank wage or revenue indicates unavailable fiscal valuation. In the input JSON, each country’s cases follow the grid row by row. Each entry contains selected employees, valued employees, annual take-home pay and annual labour revenue in millions of 2025 euros for the last two fields.
