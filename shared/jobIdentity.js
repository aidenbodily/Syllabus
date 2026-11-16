// One public posting can have many source URLs. Preserve distinct requisitions;
// employer/title similarity alone does not prove two vacancies are duplicates.
export function jobPostingKey(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return '';
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
  const host = url.hostname;
  const parts = url.pathname.split('/').filter(Boolean);
  const board = /^[a-z0-9_-]{1,100}$/i;
  if (['boards.greenhouse.io', 'job-boards.greenhouse.io'].includes(host)) {
    const name = parts[1] === 'jobs' ? parts[0] : url.searchParams.get('for');
    const id = parts[1] === 'jobs' ? parts[2] : url.searchParams.get('token');
    if (board.test(name || '') && /^\d+$/.test(id || ''))
      return `greenhouse:${name.toLowerCase()}:${id}`;
  }
  if (
    host === 'jobs.smartrecruiters.com' &&
    board.test(parts[0] || '') &&
    /^\d+(?:-|$)/.test(parts[1] || '')
  )
    return `smartrecruiters:${parts[0].toLowerCase()}:${parts[1].match(/^\d+/)[0]}`;
  if (
    ['jobs.lever.co', 'jobs.eu.lever.co', 'jobs.ashbyhq.com'].includes(host) &&
    board.test(parts[0] || '') &&
    /^[a-f0-9-]{36}$/i.test(parts[1] || '')
  )
    return `${host}:${parts[0].toLowerCase()}:${parts[1].toLowerCase()}`;
  if (/\.myworkdayjobs\.com$/.test(host) && parts.includes('job')) {
    const id = parts.at(-1)?.match(/_([a-z0-9]+(?:-\d+)?)$/i)?.[1];
    if (id) return `workday:${host}:${id.toLowerCase()}`;
  }
  if (/\.oraclecloud\.com$/.test(host)) {
    const i = parts.indexOf('job');
    if (i >= 0 && /^\d+$/.test(parts[i + 1] || '')) return `oracle:${host}:${parts[i + 1]}`;
  }
  if (host === 'go.vansh.nyc' && /^\/[a-z0-9]{1,20}$/i.test(url.pathname))
    return `vansh:${url.pathname}`;
  for (const key of [...url.searchParams.keys()])
    if (/^utm_|^gh_src$|^ref$/.test(key)) url.searchParams.delete(key);
  url.hash = '';
  return url.href.replace(/\/$/, '');
}
