# Workforce composition by business activity

Version 2.2. EU-27. Reference review on 22 December 2026.

## What a share means

An 8% share means about 80 of every 1,000 people employed in comparable businesses. It cannot tell us whether any particular enterprise employs a person in that role. Businesses are classified by principal activity. Structural business statistics (SBS) include employees and self-employed people in the market business economy. Labour surveys cover residents and can include public employment, especially in education and health. Agriculture, public administration and membership organisations are among the activities outside the business scope.

## Classification and evidence

[2024 SBS](https://ec.europa.eu/eurostat/databrowser/view/sbs_ovw_act/default/table?lang=en) covers 17 sections, 80 divisions, 246 groups and 547 classes under NACE Rev. 2. Two branches stop above class level. Use annual 2024 EU-LFS section shares. [Preliminary 2025 SBS](https://ec.europa.eu/eurostat/databrowser/view/sbs_ovw_actn21/default/table?lang=en) covers 18 sections, 79 divisions and 251 groups under Rev. 2.1. Three divisions stop above group level. Use the first three quarters of 2026 for matching LFS sections, requiring all three observations. Different classifications and periods preclude a direct growth comparison.

S in 2024 and T in 2025 cover divisions 95 and 96 only. The LFS sections are broader. National totals use 40 civilian two-digit ISCO groups. The 433 civilian four-digit groups include six with inherited scores. Across EU classes in 2024, 421 groups receive positive shares. Codes 1xx to 9xx retain unclassified employment by major group.

[ILOSTAT](https://ilostat.ilo.org/data/bulk/) EMP_TEMP_SEX_OCU_EC2_NB_A links ISIC Rev. 4 divisions to nine civilian groups. Select one source per country and the latest available year from 2023 through the reference year. Pool Austria, Cyprus, Czechia, France, Greece, Portugal and Slovakia. Give U-flagged observations half weight. Surveys can overlap with Eurostat.

UK Annual Population Survey detail covers July 2023 to June 2024 and April 2025 to March 2026, supplemented by calendar-year division tables. Do not add overlapping samples. SIC 2007 matches NACE Rev. 2 through four digits. Map 2025 groups via the Irish CSO class crosswalk. Divide old classes evenly across distinct new groups and use the union of original ILO divisions.

The 411 civilian SOC codes are distributed by job-title index frequencies in soc-isco.csv. Title frequencies can differ from employment shares. The ONS index sends generic office titles to ISCO 4419, which ISCO-08 reserves for specific tasks such as correspondence, advertising, press cuttings and directories. Those generic titles move to ISCO 4110, general office clerks. Within SIC 7430 only, assign SOC 3412 to ISCO 2643 for translation and interpreting. Outside that cell the usual weights apply. UK information is Crown copyright under the [Open Government Licence v3](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

## Calculation

Normalise the nine civilian LFS groups. Allocate positive national residual employment to missing groups using the EU pattern. Blend the completed vector with the EU distribution. National weight equals the share with reported civilian groups, capped at one. Use the EU when the total is missing.

Blend pooled and national ILO division distributions. National weight = N / (N + 50), with N in thousands. Average multiple original divisions equally. Combine 75% of this reference with 25% of the section, retaining the section alone without a match.

Give shaded numeric UK cells half weight. Ignore asterisks and dashes. Shrink class shares towards the division using α = N / (N + 2,500), where N is weighted UK employment in people. Use a similarly smoothed 2024 group when necessary. Use 0.55 × α for the initial UK component of major groups and blend in 2.5% of the section at the end.

Use iterative proportional fitting to recover section shares, weighting terminal branches by SBS employment. For missing weights use EU structure scaled to observed siblings, then available national totals or a mean fallback. This estimates weights only. Keep missing published counts blank.

With UK detail, blend terminal groups with their own class observations using 0.75 × α and recalibrate to the previous division margins. Where a class has observations but none for a particular major group, cap assignment to identified occupations in that group at its earlier mixed share. Keep excess employment unclassified.

Adjust each country to the number of employees in every two-digit ISCO group. [Eurostat](https://ec.europa.eu/eurostat/databrowser/view/lfsa_egai2d/default/table?lang=en) publishes these groups for everyone in employment. Convert them to employees with the ratio between two ILOSTAT series, EES_TEES and EMP_TEMP, by two-digit group (SEX_OC2) and by section and major group (ECO_OCU), for 2024. Two-digit ratios for Slovakia use 2023. Where a country has no ratio, as for Malta’s two-digit groups, use the pooled ratio of the countries with both series.

The adjustment covers the whole economy, with UK division patterns for the activities outside the business scope. Within each major group, iterative proportional fitting finds the factor for each two-digit group that reproduces the national total while leaving the nine major groups of every section unchanged. Unclassified employment stays fixed. Complete unpublished groups from the EU pattern. The split of each two-digit group into four-digit occupations still follows UK patterns.

A second fit carries the resulting section shares to the terminal branches. Where the branches cannot add up to them, each branch takes 1% of its mix from the section. This happens in 23 sections in 2024, mostly other services. EU shares average the 27 countries, weighted by section employees in 2024 and people employed in 2025. The 2025 view combines 2025 two-digit totals with the 2024 ratios. The EU-only view uses ILO divisions and two-digit national shares without this adjustment. Aggregate descendants by employment.

## Enterprise size and staffing

Use [SES 2022](https://ec.europa.eu/eurostat/databrowser/view/earn_ses22_03/default/table?lang=en) employee distributions by major group and size. Prefer complete national vectors, then the EU or a pool of complete countries. Pool bands from 250. SES counts employees from one and SBS covers people employed from zero. Industry differences may influence apparent size effects.

Use complete employment weights from SBS size tables, combining 10–19 and 20–49 only when both exist. Search national and EU vectors at each activity level, working upwards to the overall economy. Calibrate four size distributions back to the combined mix while retaining within-group proportions. Activity hierarchy reconciliation applies to the all-size view.

Count each working owner and employee once. Exclude outsourced functions. Expected people = workforce × share. A value of 0.3 means three people across ten comparable businesses on average.

ILOSTAT EMP_TEMP_SEX_OCU_EST_NB_A provides establishment patterns for Austria, Poland and Slovakia, including 2023 for Slovakia. For 1, 2–4 and 5–9 people, adjust blocks ISCO 1–3, 4–8 and 9 within those countries only. Elsewhere inherit the micro band. For 10–19 and 20–49 use equal-country averages if national data are missing and transfer is enabled. Use a complete SBS weight pair or the establishment employment share. Establishments may belong to multi-site enterprises.

For a sole self-employed worker without employees, multiply all-size group shares by the same-year ratio of self-employed to overall occupational distributions and normalise. Prefer complete positive national vectors without low-reliability flags, otherwise the EU. This replaces the micro adjustment. Multiple working owners use the relevant headcount band. The separate 2024 business demography comparison uses employees as the size basis.

## Exposure and checks

Use central version 4.1 scores. Divide weighted points by scored employment. High or critical shares use total included employment and unrounded scores ≥60. Report coverage and inherited shares separately. Exclude zero-employment cases from composition assignment.

Of 547 classes, 352 have UK data, 113 inherit group and division detail, 77 inherit division detail and five retain only broad groups. In 2025 the corresponding counts are 224 mapped groups, 22 division references and five without finer detail. Sparse samples limit precision.

Before the national adjustment, holding out ILO countries in turn gave mean total variation distances over 311 country-division pairs of 22.67% using the section, 13.42% using EU detail and 12.76% with UK detail. On 163 held-out UK classes smoothing reduced mean summed squared error from 0.0772 to 0.0651, while total variation rose from 29.58% to 32.41%. Transferring micro patterns worsened validation errors in both years and was dropped. These tests cannot establish the true staffing of individual firms.

The reference tests cover 970,592 combinations across both modes. Published archives contain 14 overlapping views per activity and geography in the default mode. Use only one hierarchy level and one size view at a time.
