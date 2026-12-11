import { formatMoney, parseMoney, roundRatio } from './money.js';

export const VAT_COUNTRIES = Object.freeze(Object.fromEntries([
  ['OM', 'OMR', 3, 5],
  ['AE', 'AED', 2, 5],
  ['BH', 'BHD', 3, 10],
  ['SA', 'SAR', 2, 15],
  ['QA', 'QAR', 2, null],
  ['KW', 'KWD', 3, null],
].map(([code, currency, scale, standardRate]) => [
  code, Object.freeze({ currency, scale, standardRate }),
])));

/**
 * Estimate VAT on one amount. The caller chooses the applicable tax treatment.
 * Amounts in and out are decimal strings in the market's currency.
 */
export function calculateVat({ amount, country = 'OM', mode = 'exclusive', treatment = 'standard' }) {
  if (!Object.hasOwn(VAT_COUNTRIES, country)) throw new RangeError('Unknown VAT country');
  if (mode !== 'exclusive' && mode !== 'inclusive') throw new RangeError('Unknown VAT mode');
  if (!['standard', 'zero-rated', 'exempt'].includes(treatment)) {
    throw new RangeError('Unknown VAT treatment');
  }
  const { currency, scale, standardRate } = VAT_COUNTRIES[country];
  if (standardRate === null) return { country, currency, status: 'vat-not-implemented' };

  const input = parseMoney(amount, scale, 'Amount');
  const rate = treatment === 'standard' ? standardRate : 0;
  const vat = roundRatio(input * BigInt(rate), BigInt(mode === 'inclusive' ? 100 + rate : 100));
  const base = mode === 'inclusive' ? input - vat : input;
  return {
    status: 'calculated', country, currency, treatment, rate,
    base: formatMoney(base, scale),
    vat: formatMoney(vat, scale),
    total: formatMoney(base + vat, scale),
  };
}

/** Compare user-computed eligible supplies for both rolling 12-month periods. */
export function checkOmanVatThreshold({ past12Months, next12Months }) {
  const threshold = 38_500_000n;
  function compare(value, label) {
    const units = parseMoney(value, 3, label);
    if (units === threshold) return 'at-threshold';
    return units > threshold ? 'above' : 'below';
  }
  const past = compare(past12Months, 'Past supplies');
  const future = compare(next12Months, 'Projected supplies');
  return { currency: 'OMR', threshold: '38500.000', past, future,
    exceedsThreshold: past === 'above' || future === 'above' };
}
