export type SurfacePolarity = 'ink' | 'paper';

export type DivergenceBand = 'far-below' | 'below' | 'near-eu' | 'above' | 'far-above';

export interface TerritoryCaveat {
  code:
    | 'missing_sections'
    | 'cross_border_workplace'
    | 'unvalued_isco_5244'
    | 'share_tie_2dp'
    | 'same_share_count_rank'
    | 'near_eu_benchmark'
    | 'eba_no_eu_row'
    | 'housing_arrears_includes_rent';
  label: string;
  detail: string;
}

export interface BusinessSectionRow {
  nace: string;
  activity: string;
  enterprises: number | null;
  shareOfEnterprisesPct: number | null;
  peopleEmployed: number | null;
  shareOfPeopleEmployedPct: number | null;
  includedEmployees: number | null;
  impliedMeanSize: number | null;
  enterprisesFlag: string | null;
  peopleFlag: string | null;
  missing: boolean;
}

export interface LfsMajorGroupShare {
  code: string;
  label: string;
  employedThousands: number | null;
  sharePct: number | null;
  flag: string | null;
}

export interface SectorOccupationShare {
  isco: string;
  name: string;
  exposureScore2027: number;
  shareOfSectorEmployeesPct: number;
  exposedEmployees: number;
}

export interface FirmSizeTierSummary {
  size: string;
  sectionsIncluded: number;
  missingSections: string | null;
  peopleEmployed: number | null;
  classifiedPct: number;
  meanExposurePoints: number;
  highExposureSharePct: number;
  coverageStatus: string;
}

export interface SensitivityCasePoint {
  advancePct: number;
  taskCut: number;
  exposureSharePct: number;
  exposedEmployees: number;
  euContributionPct: number;
  shareRank: number | null;
  countRank: number | null;
}

export interface ExposedOccupationBreakdownRow {
  isco: string;
  name: string;
  exposedEmployees: number;
  shareOfExposedPct: number;
  shareOfIncludedPct: number;
}

export interface ExposedSectorBreakdownRow {
  nace: string;
  activity: string;
  includedEmployees: number | null;
  exposedEmployees: number;
  sectorExposureRatePct: number | null;
  shareOfExposedPct: number;
  missing: boolean;
}

export interface PayInput {
  geo: string;
  major: string;
  employees: number;
  gross: number;
  tax: number;
  contributions: number;
  employer: number;
}

export interface LabourForecast {
  officialRate: number;
  unemployed: number;
  labourForce: number;
  employment: number;
  reconstructedRate: number;
}

export interface SectoralGapContribution {
  nace: string;
  activity: string;
  contributionPp: number;
  territoryComponentPct: number;
  euComponentPct: number;
}

export interface ShareTiePeer {
  geo: string;
  name: string;
  exposureSharePct: number;
  shareRank: number;
}

export interface PayGateResult {
  status: 'reconciled_2025_valued' | 'reference_only' | 'deferred_to_protection';
  reason: string;
  priceYear: 2025;
  workerBase: 'valued_exposed_employees';
  valuedEmployees: number;
  excludedUnvaluedEmployees: number;
  excludedIscoCodes: string[];
  hasUnvaluedExclusion: boolean;
  referenceMeanWage2025Eur: number | null;
  perValuedWorker2025Eur: {
    gross: number;
    netTakeHome: number;
    incomeTax: number;
    employeeContributions: number;
    employerContributionsOutsideGross: number;
  } | null;
}

export interface TerritoryBundle {
  /** Eurostat geo code as string ('EU27_2020', 'ES', 'EL', ...) */
  geo: string;
  /** Canonical lowercase route slug ('eu-27', 'es', 'el', ...) */
  slug: string;
  /** Official English territory name */
  name: string;
  /** True only for EU27_2020 benchmark */
  isEu: boolean;
  /** Opening — 2024 SBS business economy totals */
  opening: {
    enterprises2024: number;
    peopleEmployed2024: number;
    officialEmployees2024: number;
    includedEmployees: number;
    coverageGapEmployees: number;
    sectionsIncluded: number;
    missingSections: string | null;
    excludedSectors: string | null;
  };
  /** Ch. 01 — Businesses (17 NACE sections, top-5 spotlight + full table) */
  businesses: {
    spotlightNaceCodes: string[];
    detail: Array<{ code: string; activity: string; firms: number | null; people: number | null }>;
    sections: BusinessSectionRow[];
  };
  /** Ch. 02 — People & tasks (ICT section distribution + size tiers + ISCO 2512 ref) */
  peopleAndTasks: {
    sectorMix: Array<{ code: string; name: string; share: number }>;
    sectorUnclassified: number;
    spotlightSectorNace: string;
    spotlightSectorName: string;
    spotlightSectorEmployees: number | null;
    classifiedPct: number;
    unclassifiedPct: number;
    lfsMajorGroups: LfsMajorGroupShare[];
    topExposedOccupationsInSector: SectorOccupationShare[];
    sizeTiers: FirmSizeTierSummary[];
    illustrativeOccupationCode: '2512';
  };
  /** Ch. 03 — Exposure (central case + 9-case sensitivity + occupation/sector breakdowns) */
  exposure: {
    officialEmployees2024: number;
    includedEmployees: number;
    coverageGapEmployees: number;
    exposedEmployees: number;
    exposureSharePct: number;
    classifiedPct: number;
    meanExposurePoints: number;
    sensitivitySharePct: {
      min: number;
      central: number;
      max: number;
    };
    sensitivityEmployees: {
      min: number;
      central: number;
      max: number;
    };
    sensitivityCases: SensitivityCasePoint[];
    byOccupation: ExposedOccupationBreakdownRow[];
    bySector: ExposedSectorBreakdownRow[];
  };
  /** Ch. 04 — Across Europe (dual ranks, EU contribution, divergence band, gap decomposition) */
  acrossEurope: {
    exposureSharePct: number;
    euGapPp: number;
    divergenceBand: DivergenceBand;
    shareRank: number | null;
    countRank: number | null;
    contributionRank: number | null;
    euContributionPct: number;
    isSameShareAndCountRank: boolean;
    isNearEuBenchmark: boolean;
    shareTiePeers: ShareTiePeer[];
    sectoralGapDecomposition: {
      topThree: SectoralGapContribution[];
      otherSectorsPp: number;
      netGapPp: number;
      allSections: SectoralGapContribution[];
    };
  };
  /** Ch. 05 — Pay & social protection (reconciled 2025€ per-worker pay gate + observed 2024/2025 protection) */
  payAndProtection: {
    payGate: PayGateResult;
    payInputs: PayInput[];
    education: Array<{ geo: string; level: string; thousands: number | null; flag: string | null }>;
    unemployed2024: number;
    coverageFlag: string | null;
    spendingFlag: string | null;
    unemploymentFlag: string | null;
    recipientFlag: string | null;
    shortTermBenefitCoveragePct2025: number | null;
    expenditureMeur2024: number | null;
    eurosPerUnemployed2024: number | null;
    beneficiaries2024: {
      availableInTenCountrySet: boolean;
      averageRecipients: number | null;
      eurosPerRecipient: number | null;
    };
  };
  /** Ch. 06 — Households & public finances (strictly observed / forecast baselines; ZERO simulations) */
  householdsAndFinances: {
    housingArrearsPct2025: number | null;
    arrearsFlag: string | null;
    gdpMeur: number;
    debtMeur: number;
    balanceMeur: number;
    labour: LabourForecast;
    housingArrearsIncludesRent: true;
    ownersWithLoanPct: number | null;
    ebaMortgageNplBaselinePct: number | null;
    ebaOneDecimalTranscriptionCaveat: true;
    housingLoansJun2026Meur: number | null;
    forecastGrossDebtPctGdp2027: number | null;
    forecastPublicBalancePctGdp2027: number | null;
    amecoEditionDate: '2026-11-24';
  };
  /** Territory-specific caveats */
  caveats: TerritoryCaveat[];
  /** Exact unrounded EvidencePanel calculation & parameter references */
  evidence: {
    formulaInputs: {
      exposedEmployees: number;
      includedEmployees: number;
      officialEmployees2024: number;
      euExposureSharePct: number;
      centralAdvancePct: number;
      centralTaskCut: number;
      thresholdStrictAbove: number;
      highExposureGroupCount: number;
    };
    sourceIds: string[];
  };
}

/**
 * Compact territory index entry used in eu-summary.json dual-rank table and navigation.
 */
export interface TerritoryRankEntry {
  geo: string;
  slug: string;
  name: string;
  exposureSharePct: number;
  exposedEmployees: number;
  includedEmployees: number;
  euGapPp: number;
  divergenceBand: DivergenceBand;
  shareRank: number;
  countRank: number;
  contributionRank: number;
  euContributionPct: number;
  missingSections: string | null;
  isSameShareAndCountRank: boolean;
  isNearEuBenchmark: boolean;
}

export interface IscoUnitGroupRecord {
  code: string;
  name: string;
  exposureScore2027: number | null;
  band: string;
  iscoType: 'direct' | 'inherited' | 'unscored';
  taskCoveragePct: number | null;
  exposedTasks: number | null;
  totalTasks: number | null;
  sensitivityMin: number | null;
  sensitivityMax: number | null;
  isHighExposure: boolean;
}

export interface GroundedTaskItem {
  index: number;
  shortLabel: string;
  description: string;
  baseScore100: number;
  centralScore100: number;
  passesThreshold: boolean;
  sourceTag: 'predicted' | 'reconciled';
}

/** An occupation the reader can follow in Chapter 02. */
export interface IllustrativeOccupation {
  code: '4110' | '2512';
  components: Array<{ label: string; score: number; weight: number }>;
  name: string;
  exposureScore2027: number;
  exposedTasks: number;
  totalTasks: number;
  taskCoveragePct: number;
  provenance: string;
  tasks: GroundedTaskItem[];
}

export interface OccupationsCatalog {
  snapshotDate: string;
  centralAdvancePct: number;
  centralTaskCut: number;
  thresholdStrictAbove: number;
  counts: {
    totalUnitGroups: number;
    directScored: number;
    inheritedScored: number;
    unscoredArmedForces: number;
    highExposureCentral: number;
  };
  unitGroups: IscoUnitGroupRecord[];
  /** The first one is shown until the reader picks the other. */
  illustrativeOccupations: IllustrativeOccupation[];
}

export interface MethodDocumentRef {
  id: string;
  filename: string;
  relativePath: string;
  title: string;
  sha256: string;
}

export interface OfficialSourceModule {
  id: string;
  filename: string;
  relativePath: string;
  sha256: string;
  dates: Record<string, string>;
  urls: Record<string, string>;
}

export interface SourcesCatalog {
  snapshotDate: string;
  methods: MethodDocumentRef[];
  sourceModules: OfficialSourceModule[];
}

export interface AtlasGeometry {
  projection: string;
  centerLonLat: [number, number];
  viewBox: string;
  provenance: string;
  memberStates: Record<string, string>;
}

export interface EuSummary {
  context: { benefit: number | null; arrears: number | null };
  snapshotDate: string;
  centralCase: {
    advancePct: number;
    taskCut: number;
    thresholdStrictAbove: number;
    highExposureOccupationCount: number;
  };
  headline: {
    enterprises2024: number;
    peopleEmployed2024: number;
    officialEmployees2024: number;
    includedEmployees: number;
    exposedEmployees: number;
    exposureSharePct: number;
    topThreeContributionPct: number;
    topThreeCodes: string[];
  };
  sensitivityBounds: {
    minSharePct: number;
    centralSharePct: number;
    maxSharePct: number;
    minEmployees: number;
    centralEmployees: number;
    maxEmployees: number;
    cases: SensitivityCasePoint[];
  };
  iscoCoverage: {
    totalUnitGroups: number;
    directScored: number;
    inheritedScored: number;
    unscoredArmedForces: number;
    highExposureCentral: number;
  };
  memberStateRankings: TerritoryRankEntry[];
}

export interface VerifiedSourceFile {
  relativePath: string;
  sha256: string;
  expectedRows: number | null;
  actualRows: number | null;
}

export interface DataManifest {
  generatedAt: string;
  snapshotDate: string;
  englishChecksPassed: number;
  countriesCount: number;
  verifiedFiles: VerifiedSourceFile[];
  reconciliation: {
    sumIncludedEmployees: number;
    euIncludedEmployees: number;
    sumExposedEmployees: number;
    euExposedEmployees: number;
    sumEuContributionPct: number;
    spainSharePct: number;
    spainExposedEmployees: number;
    spainShareRank: number;
    spainCountRank: number;
    greeceCode: string;
    qa09TerritoriesVerified: number;
    payGateStatus: PayGateResult['status'];
  };
  bundleSizesGzBytes: {
    maxTerritoryGzBytes: number;
    maxTerritorySlug: string;
    territories: Record<string, number>;
  };
  denylistVerifiedClean: boolean;
}
