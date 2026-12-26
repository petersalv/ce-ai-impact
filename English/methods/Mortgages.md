# Mortgage credit risk and housing arrears

## Reading the range

Under the full-year central shock, the EU sensitivity range runs from −€16.71 billion to +€142.00 billion. The central estimate is +€37.27 billion. The endpoints come from the bank coefficient alone. The interactive version uses the chosen annual average unemployment increase in each country.

## A common measure across 27 countries

The [ECB balance sheet series](https://data-api.ecb.europa.eu/service/data/BSI/M..N.A.A22.A.1.U6.2250.Z01.E?startPeriod=2026-06&endPeriod=2026-06&format=csvdata) reports end-June 2026 loans for house purchase in millions of euros. BSI item A22 covers domestic households and non-profit institutions serving households, all currencies and maturities, monetary financial institutions excluding central banks. All 27 observations carry status A. Exclude euro area aggregate U2.

Equivalent additional non-performing balance = ECB outstanding loans × simulated percentage-point change / 100. ECB loans are classified by purpose. EBA portfolios refer to mortgages in a bank sample. Transferring the change between these populations is an assumption. Hold outstanding balances constant. Exclude provisions, recoveries, bank losses and regulatory capital.

Sum the 27 amounts and weight the EU rate change by ECB balances. For sensitivity, apply the same coefficient endpoint throughout before summing. Consolidated EBA portfolios may overlap across countries. No EU-27 EBA baseline rate is reported.

## Starting point and shock

Apply a single annual change to the stated reference in each chart using the unemployment increase in percentage points. Hold other factors fixed. There is no modelled path from observation dates to 2027. Employment is assigned by workplace, with cross-border bias and missing sections in Ireland and Portugal. Banks may lend across borders.

The starting ratio is the share of gross household mortgage amounts classified as non-performing in the [EBA Q2 2026 dashboard](https://eba.europa.eu/sites/default/files/2026-09/26394108-1837-4b5b-bce2-fba1d3c574b1/EBA%20Dashboard%20-%20Q2%202026.pdf). The project transcribed mortgage columns from the statistical annex to one decimal place. The server rejected archival of the PDF. The local transcription includes both versions of March figures from the first two quarters. Spain, Greece and Latvia differ across editions. Only June 2026 enters the baseline.

An [NPL](https://www.bankingsupervision.europa.eu/about/banking-supervision-explained/html/npl.en.html) may involve unlikely repayment or more than 90 days past due. The measure includes outstanding principal. One percentage point equals €10 million per €1 billion of loans. It cannot be read as unpaid instalments, ultimate losses, foreclosures or a household count.

## Bank model

Match quarterly [ECB supervisory statistics](https://data.ecb.europa.eu/data/datasets/SUP), I7006, household sector S14, real estate collateral and ALL supervised institutions, with seasonally adjusted [Eurostat unemployment](https://ec.europa.eu/eurostat/databrowser/view/une_rt_q/default/table?lang=en) for both sexes aged 15–74. The ECB sample differs from the EBA sample, particularly in Cyprus. Six countries receive a coefficient estimated elsewhere.

Use 420 valid four-quarter changes in 21 countries from Q2 2020 through Q2 2026. Regress changes in log odds of non-performance. Given starting percentage p and unemployment increase d in points, final percentage = 100 × p × exp(β × d) / (100 − p + p × exp(β × d)). Subtract p for the change. The functional form matters. In a direct linear specification, removing Greece reverses the sign.

## Household arrears

[EU-SILC](https://ec.europa.eu/eurostat/databrowser/view/ilc_mdes06/default/table?lang=en) measures people in households reporting late mortgage or rent payments for financial reasons over twelve months. Use 405 annual changes in 27 countries from 2010 through 2025, matched to annual unemployment. Add β × d to the 2025 percentage. For the EU use the published EU starting percentage and EU unemployment change. Tenure code OWN_L covers the entire population. Rent cannot be separated here. The data do not identify how many affected workers share a mortgage.

## Uncertainty

Both regressions use year-on-year differences, ordinary least squares, country and period fixed effects, equal observation weights, country-clustered CR1 errors and a t distribution with countries minus one degrees of freedom. Apply only the incremental unemployment effect. Refit leaving out each country and excluding pairs with series breaks (b). A p flag indicates provisional data.

Interest rates, support measures, loan sales and composition changes may influence both series. Non-performance can fall as unemployment rises. Coefficient intervals exclude labour forecast error, baseline uncertainty and extrapolation. They establish neither causality nor prediction limits.
