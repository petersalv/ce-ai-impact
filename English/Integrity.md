# Integrity review · 22 December 2026

[Guide](README.md) · [Machine-readable results](checks.json) · [Release hashes](SHA256SUMS.txt)

## What was checked

The 16 existing reference checks passed, covering source calculations, panels, exports, composition validation and archive reconciliation. The workforce tests cover 970,592 combinations in the two model modes. The English publication adds independent checks against the stored inputs.

| Check | Coverage |
| --- | --- |
| ISCO names and tasks | 427 unit group titles and 3,265 task records compared with the archived ILO workbook. Nine other names checked against the ISCO directory. |
| ESCO | 3,039 English preferred labels checked by code against ESCO 1.2.1. |
| NACE | 889 official names in 2024 and 347 in 2025 checked against separate Eurostat dictionaries. Two project aggregates restrict other services to divisions 95 and 96. |
| National occupation totals | For each country, year and major group, employees by two-digit ISCO group compared with Eurostat after conversion with ILO ratios. Largest difference below one part in a billion. |
| Workforce archives | 348,880 rows in 2024 and 136,416 in 2025. All 442 share fields per row checked against the source, including blanks and decimal conversion. |
| Other published tables | 27 project tables and 78,076 rows checked for row length, numeric values and missing cells. Raw source attachments use their original conventions. |
| Interactive scenarios | 252 full-year results checked against occupation weights, national fiscal factors, housing responses and EU sums. Controls tested for zero displacement, timing, partial adoption and re-employment. |
| Vulnerability ranking | Nine rankings checked against employee counts and EU denominators. Central mean scores reconciled with the 2024 workforce overview. Checked map coverage, geography selection, sensitivity ranges and economic effects. |
| Interfaces | Eight pages checked with Node.js using a simulated document. Tests exercise navigation targets, country changes, ten workforce examples, all 27 × 32 fiscal records and occupation exports under all three default technology assumptions. |
| Cross-module totals | Job losses, rates, revenue conversion, spending, government balances and equivalent mortgage amounts reconciled across national and EU results. |
| Income and public debt | Two additional tables with 28 rows each. Reconstructed take-home wages from the occupation export, matched benefit coverage, compared AMECO debt ratios and reconciled additional borrowing with the change in signed balances. Both country selectors and the new sorting options are tested. |

The tests check arithmetic and consistency with local snapshots. They cannot establish forecast accuracy, causal effects, pixel-level browser rendering or the correctness of every upstream observation. The source vintages were retained. No live refresh was performed.

## Translation decisions

Many original sources already contained English names. The earlier reader interface selected Spanish display labels, including project abbreviations. This edition retrieves the English names by code. The dictionary records the classification and reference. Task text comes from the source workbook. Descriptions of the model, interface labels, assumptions, examples and comments are project wording. Source identifiers are preserved so that references remain traceable.

The workforce share labelled high or critical uses ≥60. The employee shock uses >60. No central ISCO score equals 60 here. Both select the same 32 groups in this release. Neither rule converts the score itself to a percentage of jobs lost.

## Known limitations

The detailed [income and public debt estimates](methods/IncomeDebt.md) retain the full-year reference. The [interactive cases](methods/Scenarios.md) vary the shock and compare gross spending with a fiscal return on all benefits. Net payments use a proxy from the broader unemployment function in 2023. The gross case preserves the original budget convention. Income excludes the same 5,702 unvalued people on both sides. The full balance deterioration is assumed to translate into debt at fixed GDP.

- 2025 business data are preliminary and use another NACE revision. Use 2024 employee counts in the stress test.
- Employment is assigned by workplace, unemployment by residence. Luxembourg is especially sensitive. Its incompatible clerical rate is suppressed while losses remain included.
- Missing employment sections in Ireland (B, D) and Portugal (B, C) remain missing. Wage estimates for 5244 in Greece, Cyprus and Latvia fall outside the tax range. Their workers count in unemployment and spending.
- Coverage measures how much employment can be classified. It cannot certify occupational accuracy. National totals by two-digit occupational group follow Eurostat. The split into four-digit occupations and inherited task scores are approximations.
- The 2024 benefit backtest has a 10.23% median absolute national percentage error. Spending per unemployed person differs from payment per recipient. Only ten countries have comparable average recipient counts for that year.
- EBA mortgage ratios are transcribed to one decimal place. The original PDF could not be archived in the source snapshot. The included transcription cannot independently prove the source values. Six countries use a bank coefficient estimated from other countries. The estimate can include a zero effect.
- An NPL balance includes outstanding principal. Housing arrears cover mortgage or rent. Neither indicator counts foreclosures or measures final bank losses.
