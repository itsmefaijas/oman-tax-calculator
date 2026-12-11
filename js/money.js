/** Parse a plain decimal string into exact currency minor units. */
export function parseMoney(value, scale, label, { allowNegative = false } = {}) {
  const match = typeof value === 'string' && /^(-?)(\d{1,15})(?:\.(\d+))?$/.exec(value.trim());
  if (!match || (match[1] && !allowNegative) || (match[3]?.length ?? 0) > scale) {
    throw new RangeError(`${label} must be a decimal amount with at most ${scale} fractional digits`);
  }
  const magnitude = BigInt(match[2] + (match[3] ?? '').padEnd(scale, '0'));
  return match[1] ? -magnitude : magnitude;
}

export function formatMoney(units, scale) {
  const sign = units < 0n ? '-' : '';
  const digits = (units < 0n ? -units : units).toString().padStart(scale + 1, '0');
  return `${sign}${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}

/** Round a nonnegative ratio to the nearest minor unit, with ties rounded up. */
export function roundRatio(numerator, denominator) {
  return (2n * numerator + denominator) / (2n * denominator);
}
