// Parse only the known seven-column public table. Markdown/HTML is never executed.
// Discovery-site links are excluded; an entry must provide an explicit Apply link.
export function parseKeryx(text) {
  const jobs = [];
  let columns = [];
  for (const line of text.split('\n').slice(0, 50000)) {
    if (!line.startsWith('|')) continue;
    const cells = line
      .split(/(?<!\\)\|/)
      .slice(1, -1)
      .map((value) => value.trim().replace(/\\\|/g, '|'));
    if (cells[0] === 'Company' && cells[1] === 'Role') {
      columns = cells;
      continue;
    }
    if (!columns.length || cells.length !== columns.length) continue;
    const apply = cells[columns.indexOf('Apply')] || '';
    const link = [...apply.matchAll(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g)].find((match) =>
      /^Apply\b/i.test(match[1]),
    );
    if (!link) continue;
    const posted = cells[columns.indexOf('Posted')];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(posted || '')) continue;
    jobs.push({
      company_name: cells[0],
      title: cells[1],
      locations: [cells[2]],
      url: link[2],
      date_posted: Date.parse(posted) / 1000,
      active: true,
      is_visible: true,
    });
  }
  return jobs;
}
