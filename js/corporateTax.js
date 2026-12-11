import { formatMoney, parseMoney, roundRatio } from './money.js';

/**
 * Basic Oman income-tax estimate. Supply only verified adjustments and losses.
 * Filing timing is returned as a month count, independent of any extensions.
 */
export function calculateCorporateTax({
  accountingProfit, addBacks = '0', eligibleLosses = '0',
  regime = 'standard', smallBusinessEligibilityConfirmed = false,
}) {
  if (regime !== 'standard' && regime !== 'small-business') throw new RangeError('Unknown Oman tax regime');
  if (regime === 'small-business' && smallBusinessEligibilityConfirmed !== true) {
    throw new RangeError('Confirm eligibility for the 3 percent regime before estimating');
  }
  const profit = parseMoney(accountingProfit, 3, 'Accounting profit', { allowNegative: true });
  const adjustments = parseMoney(addBacks, 3, 'Add-backs');
  const losses = parseMoney(eligibleLosses, 3, 'Eligible prior losses');
  const adjusted = profit + adjustments;
  const available = adjusted > 0n ? adjusted : 0n;
  const applied = losses < available ? losses : available;
  const taxable = available - applied;
  const rate = regime === 'standard' ? 15 : 3;

  return {
    currency: 'OMR', regime, rate, filingMonths: regime === 'standard' ? 4 : 3,
    adjustedProfit: formatMoney(adjusted, 3),
    lossApplied: formatMoney(applied, 3),
    unusedInputLosses: formatMoney(losses - applied, 3),
    taxableIncome: formatMoney(taxable, 3),
    estimatedTax: formatMoney(roundRatio(taxable * BigInt(rate), 100n), 3),
  };
}
