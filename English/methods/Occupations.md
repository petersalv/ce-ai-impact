# Occupational exposure to generative AI in 2027

Version 4.1. Evidence reviewed on 17 December 2026.

## Meaning and calculation

This project score summarises the technical reach of generative AI and software agents across tasks. Physical duties remain in scope without adding robotics capability. A score of 70 says nothing directly about the percentage of work replaced or the probability of losing a job. The baseline combines evidence from different dates.

On a 0–100 scale, exposure = 0.30 × mean ILO task score + 0.15 × rescaled Microsoft applicability + 0.35 × task coverage + 0.20 × autonomy. Technical capability accounts for 45 points. Task coverage is the percentage of equally weighted tasks meeting the default 50-point threshold. Six of ten contribute 21 points. Uniform time data are unavailable. The task mean and coverage share a source and are correlated.

Autonomy = (mean available October channel score − 1) × 25. This maps observed interaction scores from 1–5 to 0–100. It cannot measure day-long unsupervised work. Missing weights revert to the ILO task mean. Without either lab measure the mean accounts for 65 points and coverage 35. This can move scores in either direction. The capability column normalises the active capability weights.

As a diagnostic, remove autonomy from the 310 directly scored groups with observations in the central case. Reassigning its weight to the advanced ILO mean lowers the unweighted average by 1.00 point, with increases in 106 groups. The effect for groups without observations is unknown. This test leaves all published scores unchanged.

Weights, thresholds and bands are project choices without predictive calibration. Use unrounded scores. Residual starts at 0, low at 20, moderate at 40, high at 60 and critical at 80. Each band ends just below the next boundary. A critical human task may remain even in a highly exposed occupation.

## Technology assumptions

Compare relative capability changes of 0%, 7.5% and 15%. The December 2026 Anthropic report discusses an unweighted panel of about 650 people. October perceptions of autonomous task performance were 44.2%. In April they had anticipated 50.8% for April 2027. The ratio 50.8 / 44.2 − 1 motivates the approximate scale of the high case. The central value halves it. Transferring these perceptions to task scores is a project assumption.

Multiply each ILO task score and Microsoft equivalent by 1 + progress / 100, cap at 100 and recalculate coverage. Keep October autonomy fixed. Test thresholds five points below and above the selection. Small task lists can change bands abruptly. Panel controls change local calculations only. The downstream stress test always uses the published central case.

## Evidence

The [ILO and NASK task repository](https://github.com/pgmyrek/2025_GenAI_scores_ISCO08) supplies 3,265 tasks in 427 ISCO-08 unit groups, including 3,219 predicted and 46 reconciled scores. The ILO gradients use task means and dispersion. The 13 G4 and 38 G3 groups remain separately filterable.

Microsoft applicability comes from 2024 Copilot conversations. Map each ISCO median’s rank to the corresponding quantile of ILO means across 359 shared groups. Use average ranks for ties and linear interpolation. This preserves order while changing distances. Disabling close matches leaves the reference scale fixed.

Anthropic ai_autonomy_mean uses global level-0 SOC records. For each channel and month, take the median across specialties per six-digit SOC and then across SOCs per ISCO group. Weight the available channels equally, grouping chat and Cowork together and treating the API separately. Display April, July and October 2026. Use only October in the score. Privacy rules and sparse observations can cause gaps. Global usage may differ from European usage.

The separate observed exposure measure based on 2025 usage receives zero weight. The December 2026 revision changed 91 of 756 SOC values relative to March. Both are retained for comparison. Consultancy examples, GDPval, OpenAI case notes and task benchmarks supply context only. No validated conversion to occupational score points is available.

## Occupations and specialties

The O*NET crosswalk uses ESCO 1.1.0, with 273 exact and 86 close group matches after review. Prefer exact matches and use close matches only when necessary. ISCO 2514 uses computing proxy 15-1251. ESCO 2514.4 uses numerical control reference 51-9162 with the broader group tasks.

The catalogue contains 3,039 ESCO 1.2.1 occupations. Match the European occupation URI to a unique exact O*NET mapping with direct ISCO tasks, a six-digit SOC present in Microsoft and Anthropic exposure data, and the full occupation code for autonomy lookup. A total of 473 specialties receive their own lab references. All retain parent tasks. For example, ESCO 2166.9 is graphic designer, associated with 27-1024.00. ISCO 2166 covers graphic and multimedia designers and supplies ten tasks including animation.

Civilian groups 1439, 3139, 3435, 5249, 7319 and 8189 inherit simple means from directly scored peers under the same three-digit prefix. The three armed forces groups remain unscored. Never add child occupations to their parents.

## Examples and sensitivity

Where baseline tasks fall on both sides of 50, allocate 40%, 60% or 80% of time to the upper block. Split time equally within each block. Recalculate the task mean and coverage only. The three-person design example fixes all staff to ESCO 2166.9. The ten-person restaurant uses Spanish 2024 I5610 shares, size 10–19, the three-country establishment pattern and UK detail. Madrid uses the national reference.

Graphic-Design-Bench, MirrorCode and WMT26 appear in relevant records. Their coverage is limited to tested tasks. SWE-Bench Pro was excluded following the cited audit. Full downloads contain three rows per code at default settings. The high-exposure extract contains direct central scores of at least 60. Interactive downloads reflect active filters and assumptions.
