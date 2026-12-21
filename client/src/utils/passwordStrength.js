const LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const TONES = ['', 'weak', 'fair', 'good', 'strong'];

/**
 * Simple, transparent password strength score from 1 to 4.
 */
export function getPasswordStrength(password = '') {
  if (!password) return { score: 0, label: '', tone: '' };

  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.length < 8) score = Math.min(score, 1);
  score = Math.max(1, Math.min(4, score));

  return { score, label: LABELS[score], tone: TONES[score] };
}
