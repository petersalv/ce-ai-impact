# Education, occupation, unemployment benefits and government balance

## One employment shock

All identified employees in the 32 ISCO unit groups scoring strictly above 60 in the central case lose their jobs on 1 January 2027 and stay unemployed throughout the year. This adds the full shock to the Commission’s autumn 2026 forecast, which may already reflect some AI adoption. The calculation assigns no probability to this assumption.

## Education

Use the separate distributions of employed and unemployed people aged 15–74 in [Eurostat EDAT_LFS_9902](https://ec.europa.eu/eurostat/databrowser/view/edat_lfs_9902/default/table?lang=en) for 2025 to allocate their respective national baseline totals for 2027. Hold each level’s labour force, the sum of those two estimates, fixed when adding job losses to unemployment.

ISCED 0–2 covers education up to lower secondary, 3–4 covers upper secondary and post-secondary non-tertiary, and 5–8 covers tertiary including short-cycle programmes. Allocate losses within each ISCO major group using the 2025 education shares of all employed people aged 15 and over in [LFSA_EGISED](https://ec.europa.eu/eurostat/databrowser/view/lfsa_egised/default/table?lang=en). This assumes the same shares for employees in the affected occupations. Actual qualifications are unknown.

Retain suppressed cells and non-response differences as unassigned. Rescale known shares only when rounding would push the sum above the total. EU education rates use summed national counts. Assignment coverage measures completeness.

## Occupation

Group affected jobs by the first ISCO digit. The four groups overlap the education breakdown. Group 5 includes all service and sales workers at baseline, with losses only in unit group 5244. Groups 2–4 cannot be treated as counts of graduates.

Allocate baseline unemployment by [last occupation in 2025](https://ec.europa.eu/eurostat/databrowser/view/lfsa_ugpis/default/table?lang=en), covering work in the preceding eight years. Allocate baseline employment by current occupation in 2025. Unemployed people without a classifiable prior occupation fall outside the four groups. Divide group unemployment by the fixed sum of baseline employed and unemployed in that group. These are indicative rates. Use the published EU distribution for EU baselines to avoid summing suppressed cells, then sum national job losses.

Missing baseline unemployment or losses exceeding estimated resident employment make a rate unavailable. Luxembourg’s clerical group illustrates the country-of-employment versus residence mismatch. Keep its job losses. Ireland and Portugal lack some employment sections. Treat n/a as missing.

## Benefit expenditure

Divide 2024 [ESSPROS expenditure](https://ec.europa.eu/eurostat/databrowser/view/spr_exp_fun/default/table?lang=en) on periodic cash benefits for full unemployment (CASH_P_UNE_FULL, all schemes, with and without means testing) by [average unemployment](https://ec.europa.eu/eurostat/databrowser/view/une_rt_a/default/table?lang=en) aged 15–74. Convert millions of euros to euros first. Exclude partial unemployment, lump sums, training, early retirement and benefits in kind. Apply the 2027 price adjustment and multiply by the additional unemployed.

This average already reflects historical coverage, duration and payment levels. [Average recipient counts](https://ec.europa.eu/eurostat/databrowser/view/spr_ubr_ben/default/table?lang=en) (AAS) are available for only ten countries in 2024. [Self-reported benefit or assistance receipt](https://ec.europa.eu/eurostat/databrowser/view/lfsa_ugadra/default/table?lang=en) (UNE_BEN) covers people aged 15–74 unemployed for under twelve months in 2025. Both are comparisons. Applying coverage again would reduce costs twice.

ESSPROS and the Labour Force Survey cover different populations. Treat gross social protection spending as fully publicly funded. Actual eligibility, earnings, caps and duration may differ sharply in a shock of this size.

## General government

[AMECO](https://economy-finance.ec.europa.eu/economic-research-and-databases/economic-databases/ameco-database/download-annual-data-set-macro-economic-database-ameco_en) supplies 2027 nominal GDP (UVGD) and signed general government net lending or borrowing (UBLG). Multiply billions of euros by 1,000 to obtain millions. Check against the published balance as a percentage of GDP. Chapters 6 and 16 carry internal dates of 24 and 27 November 2026. Use the unadjusted balance.

Apply each country’s euro GDP deflator (PVGD) as the target-to-source index ratio, from 2024 for benefit costs and from 2025 for revenue. This approximates price changes. Wage growth and statutory uprating may differ.

Simulated balance = baseline balance − revenue lost − additional benefits. Deterioration in percentage points of GDP = 100 × (both costs combined) / fixed nominal GDP. Deficit = max(0, −balance). A surplus absorbs part of the shock before a deficit appears. Sum national euros and GDP before dividing. The gross reference excludes taxes on benefits. The interactive net case credits the estimated return on all additional benefits once, reducing borrowing and improving the signed balance by equal amounts. Both cases exclude changes in consumption, profits and output, and policy responses. Revenue coverage remains partial.

## Household income and public debt

The additional indicators use the same national job losses, cash expenditure, price factors and GDP. For households, subtract estimated net benefits from lost take-home pay for the fiscally valued population only. For debt, add the entire deterioration in the signed balance to the 2027 AMECO debt baseline. Household income losses are never added to public costs. Open the income and debt section for the full method and source observations.

## Checks and flags

The backtest applies deflator-adjusted 2023 spending per unemployed person to actual 2024 unemployment. Divide the difference from reported 2024 spending by reported spending. Compare the sum of national estimates to reported EU expenditure. The median national absolute percentage error is 10.23%. An ordinary year cannot validate an extreme shock.

Source flags may combine. Codes p, e, u, d and b mean provisional, estimated, low reliability, different definition and break in series. National limitations remain even without an EU flag. Round only for display.
