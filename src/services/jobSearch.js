// The browser sends search preferences only, never resumes or Firebase tokens.
export async function searchJobs(criteria, signal) {
  const params = new URLSearchParams({
    query: criteria.query,
    location: criteria.location,
    remote: String(criteria.remote),
    level: criteria.level,
    region: criteria.region || 'us',
  });
  if (criteria.skills?.length) params.set('skills', criteria.skills.join(','));
  const connectionError = () =>
    new Error('Could not reach job search. Check your connection and try again.');
  let response;
  try {
    response = await fetch(`/api/jobs?${params}`, {
      signal,
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw connectionError();
  }
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw new Error('Job search is unavailable on this host. The job API must be running.');
  let result;
  try {
    result = await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw connectionError();
  }
  if (!response.ok)
    throw new Error(
      typeof result.error === 'string' ? result.error : 'Job search failed. Try again.',
    );
  if (!Array.isArray(result.jobs) || !Array.isArray(result.sources))
    throw new Error('The job service returned an invalid response.');
  return result;
}

export async function warmJobSearch(signal) {
  const response = await fetch('/api/jobs/warm', { method: 'POST', signal });
  if (!response.ok) throw new Error('Background job download is unavailable.');
}
