import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateVat, checkOmanVatThreshold } from '../js/vatCalculator.js';
import { calculateCorporateTax } from '../js/corporateTax.js';

test('Oman exclusive and inclusive estimates agree for the same invoice', () => {
  const net = calculateVat({ amount: '100.000' });
  const gross = calculateVat({ amount: '105.000', mode: 'inclusive' });
  assert.deepEqual(net, gross);
  assert.deepEqual([gross.base, gross.vat, gross.total], ['100.000', '5.000', '105.000']);
});

test('rates and precision follow the selected currency', () => {
  for (const [country, vat] of [['AE', '5.00'], ['BH', '10.000'], ['SA', '15.00']]) {
    assert.equal(calculateVat({ amount: '100', country }).vat, vat);
  }
});

test('half-unit ties round up and inclusive components reconcile', () => {
  assert.equal(calculateVat({ amount: '0.010' }).vat, '0.001');
  const result = calculateVat({ amount: '0.011', mode: 'inclusive' });
  assert.deepEqual([result.base, result.vat, result.total], ['0.010', '0.001', '0.011']);
});

test('zero-rated, exempt and countries without VAT stay distinct', () => {
  for (const treatment of ['zero-rated', 'exempt']) {
    const result = calculateVat({ amount: '12', treatment });
    assert.equal(result.treatment, treatment);
    assert.equal(result.vat, '0.000');
  }
  for (const country of ['QA', 'KW']) {
    assert.equal(calculateVat({ country, amount: '12' }).status, 'vat-not-implemented');
  }
});

test('invalid VAT decimal precision, signs, and country are rejected', () => {
  for (const amount of ['1e3', '-1', '1.0001', 'Infinity', '']) {
    assert.throws(() => calculateVat({ amount }), RangeError);
  }
  assert.throws(() => calculateVat({ amount: '1', country: 'constructor' }), RangeError);
});

test('registration helper distinguishes equality from exceeding either window', () => {
  const result = checkOmanVatThreshold({ past12Months: '38500', next12Months: '38500.001' });
  assert.deepEqual([result.past, result.future, result.exceedsThreshold], ['at-threshold', 'above', true]);
  assert.equal(checkOmanVatThreshold({ past12Months: '38499.999', next12Months: '38500' }).exceedsThreshold, false);
});

test('corporate tax reconciles gross adjustments, eligible losses and due amount', () => {
  const result = calculateCorporateTax({ accountingProfit: '10000', addBacks: '500', eligibleLosses: '1000' });
  assert.deepEqual([result.adjustedProfit, result.taxableIncome, result.estimatedTax, result.filingMonths],
    ['10500.000', '9500.000', '1425.000', 4]);
});

test('3 percent estimate requires acknowledgement and returns a three-month reminder', () => {
  const inputs = { accountingProfit: '10000', regime: 'small-business' };
  assert.throws(() => calculateCorporateTax(inputs), RangeError);
  const result = calculateCorporateTax({ ...inputs, smallBusinessEligibilityConfirmed: true });
  assert.deepEqual([result.estimatedTax, result.filingMonths], ['300.000', 3]);
});

test('losses cannot lower current taxable income below zero', () => {
  const result = calculateCorporateTax({ accountingProfit: '20', eligibleLosses: '50' });
  assert.deepEqual([result.lossApplied, result.unusedInputLosses, result.estimatedTax],
    ['20.000', '30.000', '0.000']);
  const negative = calculateCorporateTax({ accountingProfit: '-100', addBacks: '10', eligibleLosses: '50' });
  assert.deepEqual([negative.adjustedProfit, negative.lossApplied, negative.taxableIncome],
    ['-90.000', '0.000', '0.000']);
  assert.throws(() => calculateCorporateTax({ accountingProfit: '1', eligibleLosses: '-1' }), RangeError);
});
