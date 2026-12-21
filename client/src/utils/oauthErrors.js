const OAUTH_ERROR_MESSAGES = {
  google_cancelled: 'Google sign-in was cancelled.',
  google_not_configured:
    'Google sign-in is not available on this server yet. Use email and password for now.',
  google_state: 'Your Google sign-in session expired. Please try again.',
  google_email_conflict: 'This email is already linked to a different Google account.',
  google_failed: 'Google sign-in failed. Please try again.',
};

export function getOAuthErrorMessage(code) {
  if (!code) return '';
  return OAUTH_ERROR_MESSAGES[code] || OAUTH_ERROR_MESSAGES.google_failed;
}
