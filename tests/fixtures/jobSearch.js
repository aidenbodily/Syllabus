// Only synthetic listings are used by browser tests; no live provider calls.
export const jobSearchResponse = {
  jobs: [
    {
      id: 'demo:intern',
      title: 'Software Engineering Intern',
      company: 'Northstar Labs',
      location: 'Remote · United States',
      remote: true,
      description: 'Build accessible React tools with a student team.',
      url: 'https://example.com/northstar/intern',
      level: 'internship',
      levelAdjustment: 35,
      educationLevel: 'undergraduate',
      educationAdjustment: 15,
      tags: ['React'],
      source: 'Demo employer board',
      sourceId: 'demo',
      reasons: ['Undergraduate internship prioritized'],
      deadline: '',
      publishedAt: '2026-11-04T00:00:00.000Z',
    },
  ],
  total: 1,
  searchedAt: '2026-11-04T00:00:00.000Z',
  sources: [
    {
      id: 'demo',
      label: 'Demo employer board',
      status: 'ok',
      count: 1,
      truncated: false,
      fetchedAt: '2026-11-04T00:00:00.000Z',
    },
  ],
};
