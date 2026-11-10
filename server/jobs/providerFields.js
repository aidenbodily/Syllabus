// Convert extra provider shapes before common text, URL and location validation.
function municipalDeadline(value) {
  const match = /^(\d{2})-([A-Z]{3})-(\d{4})$/.exec(String(value || '').toUpperCase());
  if (!match) return '';
  const month = [
    'JAN',
    'FEB',
    'MAR',
    'APR',
    'MAY',
    'JUN',
    'JUL',
    'AUG',
    'SEP',
    'OCT',
    'NOV',
    'DEC',
  ].indexOf(match[2]);
  if (month < 0) return '';
  const date = new Date(Date.UTC(Number(match[3]), month, Number(match[1])));
  return date.getUTCMonth() === month && date.getUTCDate() === Number(match[1])
    ? date.toISOString()
    : '';
}

export function providerFields(source, item, now = Date.now()) {
  if (!item || typeof item !== 'object') return item;
  if (source.type === 'community' || source.type === 'keryx') {
    const posted = Number(item.date_posted) * 1000;
    // Annual student lists can retain stale records marked active for years.
    if (
      item.active !== true ||
      item.is_visible !== true ||
      !Number.isFinite(posted) ||
      posted < now - 365 * 86400000 ||
      posted > now + 86400000
    )
      return null;
    return {
      id: item.id,
      title: item.title,
      companyName: item.company_name,
      location: Array.isArray(item.locations)
        ? item.locations.filter((x) => typeof x === 'string').join('; ')
        : '',
      jobUrl: item.url,
      publishedAt: posted,
      employmentType: 'Internship',
      sourceUrl:
        source.type === 'keryx'
          ? 'https://github.com/GodlyDonuts/keryx'
          : 'https://github.com/vanshb03/Summer2027-Internships',
      description: '',
      detailsLimited: true,
    };
  }
  if (source.type === 'nyc') {
    if (item.posting_type !== 'External' || !/^\d{1,10}$/.test(String(item.job_id || '')))
      return null;
    return {
      id: item.job_id,
      title: item.business_title,
      companyName: item.agency,
      // Keep the supplied address; do not guess a borough from a street name.
      location: [item.work_location || 'NYC agency', 'United States'].join('; '),
      countries: ['US'],
      jobUrl: `https://cityjobs.nyc.gov/jobs?q=${item.job_id}`,
      sourceUrl: 'https://data.cityofnewyork.us/City-Government/Jobs-NYC-Postings/kpav-sd4t',
      description: [item.job_description, item.minimum_qual_requirements, item.preferred_skills]
        .filter(Boolean)
        .join(' '),
      employmentType: item.career_level === 'Student' ? 'Student' : '',
      jobLevel: item.career_level,
      tags: [
        ...(item.career_level === 'Student' ? ['Student placement'] : []),
        ...(typeof item.job_category === 'string'
          ? item.job_category.slice(0, 1000).split(/[,;]/)
          : []),
      ],
      publishedAt: item.posting_date,
      application_deadline: municipalDeadline(item.post_until),
    };
  }
  if (source.type === 'himalayas') {
    const countries = Array.isArray(item.locationRestrictions)
      ? item.locationRestrictions.filter((value) => typeof value === 'string')
      : [];
    let sourceUrl = 'https://himalayas.app';
    try {
      const url = new URL(item.guid);
      if (
        url.protocol === 'https:' &&
        url.hostname === 'himalayas.app' &&
        !url.username &&
        !url.password
      )
        sourceUrl = url.href;
    } catch {
      /* The fixed homepage still provides source attribution. */
    }
    return {
      id: item.guid,
      title: item.title,
      companyName: item.companyName,
      location: countries.join('; ') || 'Worldwide',
      countries,
      jobUrl: item.applicationLink,
      sourceUrl,
      description: item.description || item.excerpt,
      employmentType: item.employmentType,
      jobLevel: Array.isArray(item.seniority) ? item.seniority.join(' ') : '',
      tags: Array.isArray(item.categories) ? item.categories : [],
      remote: true,
      publishedAt: item.pubDate,
      expiresAt: item.expiryDate,
    };
  }
  if (source.type === 'smartrecruiters') {
    const place = item.location || {};
    return {
      id: item.id,
      title: item.name,
      companyName: item.company?.name || source.company,
      location:
        place.fullLocation || [place.city, place.region, place.country].filter(Boolean).join(', '),
      country: place.country,
      jobUrl: item.postingUrl,
      description: Object.values(item.jobAd?.sections || {})
        .map((section) => section?.text || '')
        .join(' '),
      employmentType: item.typeOfEmployment?.label,
      jobLevel: item.experienceLevel?.label,
      tags: [item.department?.label, item.function?.label, item.industry?.label].filter(Boolean),
      workplace: place.hybrid ? 'Hybrid' : place.remote ? 'Remote' : 'In-office',
      remote: place.remote === true,
      publishedAt: item.releasedDate,
      active: item.active !== false && (!item.visibility || item.visibility === 'PUBLIC'),
    };
  }
  return item;
}
