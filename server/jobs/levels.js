// Shared by ranking and connectors that fetch details only for student roles.
export function isInternship(title, employmentType = '') {
  return /\bintern(?:ship)?s?\b|\bco[ -]?op\b|\bapprentice(?:ship)?\b|\bworking student\b/i.test(
    `${title} ${employmentType}`,
  );
}
