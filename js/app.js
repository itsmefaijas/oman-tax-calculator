import { calculateVat, checkOmanVatThreshold, VAT_COUNTRIES } from './vatCalculator.js';
import { calculateCorporateTax } from './corporateTax.js';

const byId = id => document.getElementById(id);
const forms = {
  vat: byId('vat-form'),
  corporate: byId('corporate-form'),
};
const tabs = [...document.querySelectorAll('[role="tab"]')];
const summaries = new Map();
const feedback = byId('feedback');
const printPanel = byId('print-summary');
const planningNote = 'Planning estimate. Confirm the applicable rules before filing.';
const thresholdText = { below: 'Below threshold', above: 'Above threshold', 'at-threshold': 'At threshold' };

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function selectTab(tab) {
  for (const candidate of tabs) {
    const selected = candidate === tab;
    candidate.setAttribute('aria-selected', String(selected));
    candidate.tabIndex = selected ? 0 : -1;
    byId(candidate.getAttribute('aria-controls')).hidden = !selected;
  }
  feedback.textContent = '';
  refreshPrintSummary();
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    const next = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectTab(tabs[next]);
    tabs[next].focus();
  });
});

function showError(id, message = '') {
  const region = byId(id);
  region.textContent = message;
  region.hidden = !message;
}

function showNotice(key, message) {
  byId(key + '-result').replaceChildren(element('p', message, 'notice'));
  setSummary(key);
}

function showResult(key, summary) {
  const hero = element('div', '', 'result-hero');
  hero.append(element('span', summary.headline[0]), element('strong', summary.headline[1]));
  const list = element('dl');
  for (const [label, value] of summary.rows) {
    const row = element('div');
    row.append(element('dt', label), element('dd', value));
    list.append(row);
  }
  const output = byId(key + '-result');
  output.replaceChildren(hero, list);
  if (summary.note) output.append(element('p', summary.note, 'result-note'));
  setSummary(key, summary);
}

function setSummary(key, summary) {
  if (summary) summaries.set(key, summary);
  else summaries.delete(key);
  document.querySelector('[data-copy="' + key + '"]').disabled = !summary;
  document.querySelector('[data-print="' + key + '"]').disabled = !summary;
  document.querySelector('[data-whatsapp="' + key + '"]').disabled = !summary;
  refreshPrintSummary();
}

function summaryText(key) {
  const s = summaries.get(key);
  if (!s) return '';
  const lines = [s.title, ...s.rows.map(row => row.join(' — '))];
  if (s.note) lines.push(s.note);
  if (key === 'vat' && !byId('registration-result').hidden) {
    lines.push('', 'Oman VAT registration check', byId('registration-result').textContent);
  }
  return [...lines, '', planningNote].join('\n');
}

function refreshPrintSummary() {
  const active = tabs.find(tab => tab.getAttribute('aria-selected') === 'true');
  if (!active) return;
  const key = active.id === 'vat-tab' ? 'vat' : 'corporate';
  const text = summaryText(key);
  printPanel.replaceChildren(element('h1', 'Oman Tax Calculator'), element('pre', text || 'Calculate an estimate to print a summary.'));
}

const vat = forms.vat.elements;
function syncVatControls() {
  const { currency, scale, standardRate } = VAT_COUNTRIES[vat.country.value];
  const calculating = standardRate !== null;
  byId('vat-currency').textContent = currency;
  vat.treatment.options[0].textContent = calculating ? 'Standard · ' + standardRate + '%' : 'VAT unavailable';
  vat.treatment.disabled = !calculating;
  vat.amount.disabled = !calculating;
  byId('vat-mode').disabled = !calculating;
  byId('vat-calculate').disabled = !calculating;
  byId('vat-hint').textContent = calculating
    ? (vat.mode.value === 'inclusive' ? 'Enter the gross amount including VAT. ' : 'Enter the net amount before VAT. ')
      + 'Use a decimal point and up to ' + scale + ' decimal places.'
    : 'VAT calculation is unavailable for this country.';
}

function renderVat() {
  showError('vat-error');
  syncVatControls();
  try {
    const data = calculateVat({
      amount: vat.amount.value, country: vat.country.value, mode: vat.mode.value, treatment: vat.treatment.value,
    });
    if (data.status === 'vat-not-implemented') {
      showNotice('vat', vat.country.selectedOptions[0].textContent + ' has no VAT implementation in this calculator.');
      return;
    }
    const money = amount => data.currency + ' ' + amount;
    const treatmentLabel = { standard: 'Standard', 'zero-rated': 'Zero-rated', exempt: 'Exempt' };
    showResult('vat', {
      title: vat.country.selectedOptions[0].textContent + ' VAT estimate',
      headline: ['Gross total', money(data.total)],
      rows: [
        ['Base amount (net)', money(data.base)], ['Treatment', treatmentLabel[data.treatment]],
        ['Rate', data.treatment === 'exempt' ? 'Exempt' : data.rate + '%'],
        ['VAT amount', money(data.vat)], ['Gross total', money(data.total)],
      ],
    });
  } catch (error) {
    showNotice('vat', 'Enter a valid amount to see the breakdown.');
    showError('vat-error', error.message);
    vat.amount.focus();
  }
}

forms.vat.addEventListener('submit', event => {
  event.preventDefault();
  renderVat();
});
forms.vat.addEventListener('input', () => {
  syncVatControls();
  showError('vat-error');
  feedback.textContent = '';
  if (VAT_COUNTRIES[vat.country.value].standardRate === null) renderVat();
  else showNotice('vat', 'Calculate VAT to update the breakdown.');
});

const corporate = forms.corporate.elements;
function renderCorporate() {
  showError('corporate-error');
  try {
    const data = calculateCorporateTax({
      accountingProfit: corporate.accountingProfit.value,
      addBacks: corporate.addBacks.value.trim() || '0',
      eligibleLosses: corporate.eligibleLosses.value.trim() || '0',
      regime: corporate.regime.value,
      smallBusinessEligibilityConfirmed: corporate.confirmed.checked,
    });
    const money = amount => 'OMR ' + amount;
    showResult('corporate', {
      title: 'Oman corporate income tax estimate',
      headline: ['Estimated income tax', money(data.estimatedTax)],
      rows: [
        ['Adjusted profit', money(data.adjustedProfit)],
        ['Prior losses applied', money(data.lossApplied)],
        ['Unused input losses', money(data.unusedInputLosses)],
        ['Taxable income', money(data.taxableIncome)],
        ['Rate', data.rate + '%'],
        ['Estimated tax', money(data.estimatedTax)],
      ],
      note: 'Ordinary filing window: within ' + data.filingMonths + ' months after the end of the tax year.',
    });
  } catch (error) {
    showNotice('corporate', 'Review the tax inputs and calculate again.');
    showError('corporate-error', error.message);
    if (corporate.regime.value === 'small-business' && !corporate.confirmed.checked) corporate.confirmed.focus();
  }
}

forms.corporate.addEventListener('submit', event => {
  event.preventDefault();
  renderCorporate();
});
forms.corporate.addEventListener('input', () => {
  const small = corporate.regime.value === 'small-business';
  byId('eligibility').hidden = !small;
  if (!small) corporate.confirmed.checked = false;
  showError('corporate-error');
  feedback.textContent = '';
  showNotice('corporate', 'Calculate corporate tax to update the breakdown.');
});

const registrationForm = byId('registration-form');
const registrationResult = byId('registration-result');

registrationForm.addEventListener('input', () => {
  registrationResult.hidden = true;
  showError('registration-error');
  refreshPrintSummary();
});
registrationForm.addEventListener('submit', event => {
  event.preventDefault();
  showError('registration-error');
  try {
    const result = checkOmanVatThreshold(Object.fromEntries(new FormData(registrationForm)));
    const atThreshold = result.past === 'at-threshold' || result.future === 'at-threshold';
    const decision = result.exceedsThreshold
      ? 'A rolling total exceeds OMR 38,500. Confirm your registration obligation.'
      : atThreshold
        ? 'A rolling total equals OMR 38,500. Confirm your position with the Tax Authority.'
        : 'Both rolling totals are below OMR 38,500.';
    registrationResult.dataset.state = result.exceedsThreshold || atThreshold ? 'review' : 'below';
    registrationResult.textContent = 'Past: ' + thresholdText[result.past] + '. Projected: ' + thresholdText[result.future] + '. ' + decision;
    registrationResult.hidden = false;
  } catch (error) {
    registrationResult.hidden = true;
    showError('registration-error', error.message);
  }
  refreshPrintSummary();
});

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {}
  }
  const previous = document.activeElement;
  const temporary = element('textarea');
  temporary.value = text;
  temporary.readOnly = true;
  temporary.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  document.body.append(temporary);
  try {
    temporary.select();
    if (!document.execCommand('copy')) throw new Error('Clipboard unavailable');
  } finally {
    temporary.remove();
    previous?.focus();
  }
}

for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    try {
      await copyText(summaryText(button.dataset.copy));
      feedback.textContent = 'Summary copied.';
    } catch {
      feedback.textContent = 'Clipboard access was unavailable. Use Print to save a copy.';
    }
  });
}
for (const button of document.querySelectorAll('[data-print]')) {
  button.addEventListener('click', () => {
    refreshPrintSummary();
    window.print();
  });
}

renderVat();
renderCorporate();

for (const button of document.querySelectorAll('[data-whatsapp]')) {
  button.addEventListener('click', () => {
    const text = summaryText(button.dataset.whatsapp);
    if (!text) return;
    const shareUrl = new URL('https://wa.me/');
    shareUrl.searchParams.set('text', text);
    window.open(shareUrl.href, '_blank', 'noopener,noreferrer');
  });
}
