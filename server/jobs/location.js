// Geography is separate from workplace mode. Unknown eligibility stays unknown.
export const stateCodes =
  'AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC';
const states =
  'Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming|District of Columbia';
const usCountry = /\b(?:United States(?: of America)?|USA|U\.S\.A\.?|U\.S\.?|US)\b/i;
const foreignCountry =
  /\b(?:Canada|United Kingdom|UK|England|Scotland|Ireland|Portugal|Germany|France|Spain|India|Australia|New Zealand|Singapore|Japan|China|Brazil|Mexico|Netherlands|Poland|Israel|Sweden|Switzerland)\b/i;
const usState = new RegExp(
  `(?:,\\s*(?:${stateCodes})(?=\\b)|\\bUS[- ](?:${stateCodes})\\b|,\\s*(?:${states})\\b)`,
);
const usStatePrefix = new RegExp(
  `(?:^|[;|]\\s*)(?:${stateCodes})\\s*[-–:]\\s*[A-Z][\\p{L} .'-]+`,
  'u',
);
const usCity =
  /\b(?:New York(?: City)?|NYC|San Francisco|San Diego|Los Angeles|Seattle|Chicago|Boston|Salt Lake City|Washington,? D\.?C\.?)\b/i;
const modeOnly =
  /^(?:(?:in[ -]?office|in[ -]?person|on[ -]?site|hybrid|remote|not specified|location not specified|n\/a)[\s,;()/|:-]*)+$/i;

function countryCode(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}
function isUSCountry(value) {
  return /^(?:US|USA|UNITED STATES(?: OF AMERICA)?)$/.test(countryCode(value));
}
export function isUSLocation(job) {
  if (job.countries?.length) return job.countries.some(isUSCountry);
  const location = job.location || '';
  if (modeOnly.test(location)) return false;
  if (usCountry.test(location)) return true;
  if (foreignCountry.test(location)) return false;
  return usState.test(location) || usStatePrefix.test(location) || usCity.test(location);
}
// Separate checks for providers whose two-letter prefixes can mean a country.
export const hasUSStateSuffix = (location) => usState.test(location);
export const namesForeignCountry = (location) => foreignCountry.test(location);
function titleLocation(title) {
  const suffix = title.match(/\(([^()]+)\)\s*$/)?.[1];
  const candidates = [
    suffix,
    ...title
      .split(/\s+[-–—|]\s+/)
      .slice(1)
      .reverse(),
  ];
  return (
    candidates.find(
      (place) =>
        place &&
        (isUSLocation({ location: place }) ||
          foreignCountry.test(place) ||
          /^[\p{L} .'-]+,\s*[A-Z]{2}(?:\s*\([^)]*\))?$/u.test(place)),
    ) || ''
  );
}
export function normalizeLocation({
  location = '',
  title = '',
  countries = [],
  workplace = '',
  remote = false,
}) {
  const mode = `${workplace} ${location}`;
  const workMode = /\bhybrid\b/i.test(mode)
    ? 'Hybrid'
    : /\bin[ -]?office\b|\bon[ -]?site\b/i.test(mode)
      ? 'In-office'
      : remote || /\bremote\b/i.test(mode)
        ? 'Remote'
        : '';
  const codes = [...new Set(countries.map(countryCode).filter(Boolean))];
  const geographic =
    !location || modeOnly.test(location)
      ? titleLocation(title) ||
        codes.map((code) => (isUSCountry(code) ? 'United States' : code)).join('; ')
      : location;
  return {
    location: geographic || 'Location not specified',
    countries: codes,
    workplace: workMode,
    remote: workMode === 'Remote',
  };
}
