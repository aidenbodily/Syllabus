// Show known error codes, never raw provider messages or account details.
export function recordLoadError(error, collectionName) {
  const code = typeof error?.code === 'string' ? error.code.replace(/^firestore\//, '') : '';
  const prefix = `Could not load your ${collectionName}.`;
  switch (code) {
    case 'permission-denied':
      return `${prefix} Firebase denied access (permission-denied). The project owner needs to check Firestore access rules.`;
    case 'unauthenticated':
      return `${prefix} Sign out and sign in again (unauthenticated).`;
    case 'unavailable':
    case 'deadline-exceeded':
      return `${prefix} Firebase could not be reached (${code}). Check your connection and retry.`;
    case 'failed-precondition':
    case 'not-found':
      return `${prefix} The Firebase database needs a setup check (${code}). Contact the project owner.`;
    default:
      return `${prefix} Check your connection and retry.`;
  }
}

export function recordSaveError(error, collectionName) {
  const code = typeof error?.code === 'string' ? error.code.replace(/^firestore\//, '') : '';
  if (!code && /^(Enter|Choose|Use|The )/.test(error?.message || '')) return error.message;
  const prefix = `Could not save your ${collectionName}.`;
  switch (code) {
    case 'record-conflict':
      return 'This record changed in another tab. Reload it before saving.';
    case 'permission-denied':
      return `${prefix} Firebase denied access. Check your account and try again.`;
    case 'unauthenticated':
      return `${prefix} Sign out and sign in again, then retry.`;
    case 'unavailable':
    case 'deadline-exceeded':
      return `${prefix} Check your connection and retry.`;
    default:
      return `${prefix} Check your connection and retry.`;
  }
}
