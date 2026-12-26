# Labour tax and contribution revenue

## Prices and scenarios

Aggregate revenue impacts on the page use 2027 prices. The country factor converts each national total before aggregation. Individual examples and the original revenue CSVs retain the 2025 tax basis. The interactive grid also values newly selected groups within the same tax schedule. The detailed sections below the grid describe the fixed reference.

## Selection and coverage

The central 2027 technology score (version 4.1) identifies 32 directly scored ISCO unit groups strictly above 60 before rounding. The workforce high-exposure share uses ≥60. No group scores exactly 60 in this snapshot. Assume every identified employee in the selected groups loses their job for twelve months without replacement or re-employment. The score selects groups and never scales revenue.

Use [Eurostat SBS 2024](https://ec.europa.eu/eurostat/databrowser/view/sbs_ovw_act/default/table?lang=en) employees (SAL_NR) in 17 non-overlapping business sections, restricting S to divisions 95 and 96. Exclude self-employed people without payroll, agriculture, public administration and other activities outside coverage. Preliminary 2025 data lack equivalent employee and wage detail.

Multiply employees in each section by national all-size occupation shares from workforce model 2.2 with UK detail enabled. The occupation mix is adjusted to Eurostat employee totals for each country. Leave unclassified employment unallocated. Sum countries for EU results.

## Gross wage per employee

Divide 2024 SBS wages (WAGE_MEUR × 1,000,000) by employees in the same scope. Update to 2025 using the national ratio of [Eurostat annual gross earnings](https://ec.europa.eu/eurostat/databrowser/view/earn_nt_net/default/table?lang=en) for a single childless person at 100% of the reference wage. Avoid linking across the 2024 series break to earlier years.

Multiply by the national ratio of ISCO major group to overall annual gross earnings in [SES 2022](https://ec.europa.eu/eurostat/databrowser/view/earn_ses22_28/default/table?lang=en), both sexes, all ages, employers with ten or more employees. Applying these ratios to smaller businesses assumes the same relative wages despite different survey coverage. Each major group (2, 3, 4 or 5) shares one wage per country across occupations, tenure, working hours and regions.

## Fiscal valuation

Use six Eurostat model households at 50, 67, 80, 100, 125 and 167% of the reference wage. These are illustrative cases. Take TAX, employee SOC and the implied employer contribution TOTAL − GRS. Subtracting net pay could include transfers. At 67%, dividing the sum by labour cost reproduces the [published tax wedge](https://ec.europa.eu/eurostat/databrowser/view/earn_nt_taxwedge/default/table?lang=en) at official precision in all 27 countries.

Between two gross wage anchors, interpolate each component linearly using the fraction of the interval covered. Sum the three components and multiply by affected employees. This approximates progressivity for one household type. Benefits, taxes on benefits, severance, consumption, company profits and subsequent economic effects are outside this calculation.

## Limitations and aggregation

Ireland lacks employee counts in B and D, Portugal in B and C. Leave these sections out. For Greece, Cyprus and Latvia the group 5 wage falls below the lowest case. Include 5244 in employment counts and leave its fiscal amount blank. Rounding can produce one-person differences between section sums and official totals. Even complete sections cover only identified occupations.

In revenue-detail.csv, section employees repeat for each occupation. Sum only scenario people and corresponding amounts. Use 2025 euros before display rounding.
