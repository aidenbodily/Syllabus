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
