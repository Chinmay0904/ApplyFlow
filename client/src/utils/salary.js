import { CURRENCY_SYMBOLS } from './constants.js';

/**
 * Show a salary or stipend with its currency and pay period.
 * Records saved before currency/period existed show their text unchanged.
 */
export function formatSalary(application) {
  if (!application) return '';
  const amount = String(application.salary || '').trim();
  if (!amount) return '';

  const currency = application.salaryCurrency || '';
  const period = application.salaryPeriod || '';
  if (!currency && !period) return amount;

  const symbol = CURRENCY_SYMBOLS[currency] || '';
  const hasSymbol = symbol ? amount.startsWith(symbol) : false;
  const lowerAmount = amount.toLowerCase();
  const hasPeriod =
    Boolean(period) &&
    (lowerAmount.includes(period.toLowerCase()) || /\blpa\b/i.test(amount));

  const prefix = symbol && !hasSymbol ? symbol : '';
  const suffix = period && !hasPeriod ? ` ${period}` : '';
  return `${prefix}${amount}${suffix}`.trim();
}
