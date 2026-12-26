/**
 * British English formatting and territory-code helpers for The Report.
 * Preserves null (missing/inapplicable) distinctly from 0 (real zero).
 */

const EN_GB = 'en-GB';

const intFormatter = new Intl.NumberFormat(EN_GB, {
  maximumFractionDigits: 0,
});

const twoDecimalFormatter = new Intl.NumberFormat(EN_GB, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const oneDecimalFormatter = new Intl.NumberFormat(EN_GB, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const threeDecimalFormatter = new Intl.NumberFormat(EN_GB, {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

export function formatNullable<T>(
  value: T | null | undefined,
  formatter: (v: T) => string,
  missingLabel = 'Not available',
): string {
  if (value === null || value === undefined) {
    return missingLabel;
  }
  if (typeof value === 'number' && Number.isNaN(value)) {
    return missingLabel;
  }
  return formatter(value);
}

export function formatCount(value: number | null | undefined, decimals = 0): string {
  return formatNullable(value, (v) => {
    if (decimals === 0) {
      return intFormatter.format(Math.round(v));
    }
    return new Intl.NumberFormat(EN_GB, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(v);
  });
}

export function formatCompactCount(value: number | null | undefined): string {
  return formatNullable(value, (v) => {
    const abs = Math.abs(v);
    if (abs >= 1_000_000) {
      return `${twoDecimalFormatter.format(v / 1_000_000)}m`;
    }
    if (abs >= 10_000) {
      return `${oneDecimalFormatter.format(v / 1_000)}k`;
    }
    return intFormatter.format(Math.round(v));
  });
}

export function formatEur(value: number | null | undefined, decimals = 0): string {
  return formatNullable(value, (v) => {
    const sign = v < 0 ? '−' : '';
    const formatted = formatCount(Math.abs(v), decimals);
    return `${sign}€${formatted}`;
  });
}

export function formatEurCompactFromMeur(valueMeur: number | null | undefined): string {
  return formatNullable(valueMeur, (v) => {
    const sign = v < 0 ? '−' : '';
    const abs = Math.abs(v);
    if (abs >= 1_000) {
      return `${sign}€${twoDecimalFormatter.format(abs / 1_000)}bn`;
    }
    return `${sign}€${oneDecimalFormatter.format(abs)}m`;
  });
}

export function formatPercent(value: number | null | undefined, decimals: 1 | 2 | 3 = 2): string {
  return formatNullable(value, (v) => {
    const fmt =
      decimals === 1
        ? oneDecimalFormatter
        : decimals === 3
          ? threeDecimalFormatter
          : twoDecimalFormatter;
    return `${fmt.format(v)}%`;
  });
}

export function formatSignedPp(value: number | null | undefined, decimals: 2 | 3 = 2): string {
  return formatNullable(value, (v) => {
    const fmt = decimals === 3 ? threeDecimalFormatter : twoDecimalFormatter;
    if (v === 0) {
      return `${fmt.format(0)} pp`;
    }
    const sign = v > 0 ? '+' : '−';
    return `${sign}${fmt.format(Math.abs(v))} pp`;
  });
}

export function formatOrdinal(rank: number | null | undefined): string {
  return formatNullable(rank, (r) => {
    const mod100 = r % 100;
    if (mod100 >= 11 && mod100 <= 13) {
      return `${r}th`;
    }
    const mod10 = r % 10;
    if (mod10 === 1) return `${r}st`;
    if (mod10 === 2) return `${r}nd`;
    if (mod10 === 3) return `${r}rd`;
    return `${r}th`;
  });
}

/**
 * Normalises a territory code or URL slug to the canonical lowercase report slug.
 * - 'EU27_2020', 'eu27', 'eu-27' -> 'eu-27'
 * - 'GR', 'gr' -> 'el' (Eurostat code for Greece)
 */
export function normalizeGeoSlug(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'eu27_2020' || cleaned === 'eu27' || cleaned === 'eu-27' || cleaned === 'eu') {
    return 'eu-27';
  }
  if (cleaned === 'gr') {
    return 'el';
  }
  return cleaned;
}

/**
 * Explains the ranks of two countries that show the same share at two decimals.
 */
export function formatShareTieNote(
  primaryName: string,
  primaryPct: number,
  primaryRank: number,
  peerName: string,
  peerPct: number,
  peerRank: number,
): string | null {
  if (twoDecimalFormatter.format(primaryPct) !== twoDecimalFormatter.format(peerPct)) {
    return null;
  }
  return `${primaryName} (${formatPercent(primaryPct, 3)}, ${formatOrdinal(primaryRank)}) and ${peerName} (${formatPercent(peerPct, 3)}, ${formatOrdinal(peerRank)}) both round to ${formatPercent(primaryPct, 2)}; ranking uses unrounded values.`;
}

export function formatSignedPercent(value: number | null | undefined, decimals: 1 | 2 = 2): string {
  return formatNullable(value, (v) => {
    if (v === 0) {
      return formatPercent(0, decimals);
    }
    const sign = v > 0 ? '+' : '−';
    return `${sign}${formatPercent(Math.abs(v), decimals)}`;
  });
}

/** Exact value for calculation views: grouped digits, at most six decimals, true minus sign. */
export function formatExact(value: number | null | undefined, maxDecimals = 6): string {
  return formatNullable(value, (v) => {
    const text = new Intl.NumberFormat(EN_GB, { maximumFractionDigits: maxDecimals }).format(
      Math.abs(v),
    );
    return v < 0 ? `−${text}` : text;
  });
}

/** Territory name as it reads inside a sentence, with an article where English needs one. */
export function placeName(name: string, capitalised = false): string {
  if (name !== 'Netherlands') return name;
  return capitalised ? 'The Netherlands' : 'the Netherlands';
}

/** Message kept on screen when the next report cannot be reached. */
export function formatNetworkErrorFallback(territoryName: string): string {
  return `We couldn't load ${placeName(territoryName)}. Try again.`;
}

/** Possessive territory name: “Spain’s”, “the Netherlands’”. */
export function possessiveName(name: string, capitalised = false): string {
  const place = placeName(name, capitalised);
  return name === 'Netherlands' ? `${place}’` : `${place}’s`;
}

export function formatCoveragePercent(value: number | null | undefined): string {
  return formatNullable(value, (v) => {
    if (Number.isInteger(v)) {
      return `${formatCount(v)}%`;
    }
    return formatPercent(v, 1);
  });
}
