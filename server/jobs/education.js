const undergraduate = /\b(?:undergrad(?:uate)?s?|bachelor(?:'?s)?|bsc|beng)\b/;
const graduate =
  /\b(?:phd|doctoral|doctorate|postdoc(?:toral)?|mba|msc|master's|masters|graduate (?:degree|program|student)s?)\b/;
const professionalGraduate =
  /\b(?:juris doctor|law school|medical school|pharmd|dpt|doctor of (?:medicine|osteopathic medicine|pharmacy|physical therapy)|(?:md|do|jd) (?:degree|program|students?|candidates?)|medical residen(?:t|cy)|physician intern)\b/;
const eligibility =
  /\b(?:enrolled|enrollment|pursuing|pursue|studying|working towards?|must|required|requirements?|qualifications?|seeking|looking for|open to|eligible|applicants?)\b/;

function degreeText(value) {
  return String(value || '')
    .normalize('NFKC')
    .replace(/[’‘]/g, "'")
    .replace(/\bPh\.?D\.?(?=\W|$)/gi, 'phd')
    .replace(/\bJ\.D\.?(?=\W|$)/g, 'juris doctor')
    .replace(/\bM\.D\.?(?=\W|$)/g, 'md')
    .replace(/\bPharm\.D\.?(?=\W|$)/gi, 'pharmd')
    .replace(/\bB\.?\s?S\.?(?=\W|$)|\bB\.?\s?A\.?(?=\W|$)/g, 'bachelor')
    .replace(/\bM\.?\s?S\.?(?=\W|$)|\bM\.?\s?A\.?(?=\W|$)/g, 'masters')
    .toLowerCase();
}

// Infer stated eligibility, not the applicant's degree. Mixed-degree programs
// count as undergraduate-accessible; missing requirements stay neutral.
export function classifyEducation(title, description = '') {
  const role = degreeText(title);
  if (undergraduate.test(role)) return 'undergraduate';
  if (graduate.test(role) || professionalGraduate.test(role)) return 'graduate';
  const clauses = degreeText(description).split(/[.;\n]+/);
  if (
    clauses.some(
      (clause) =>
        undergraduate.test(clause) &&
        eligibility.test(clause) &&
        (/\bundergrad/.test(clause) ||
          /\b(?:enrolled|enrollment|pursuing|pursue|studying|working towards?)\b/.test(clause)) &&
        (!/\b(?:completed|earned|hold|have|obtained|received|possess)\b.{0,45}\bbachelor/.test(
          clause,
        ) ||
          /\b(?:pursuing|studying|working towards?)\s+or\s+(?:recently\s+)?(?:completed|earned|obtained)\b/.test(
            clause,
          )) &&
        !/(?:not|no|excluding)\b.{0,45}\b(?:undergrad(?:uate)?|bachelor)|\bundergraduate\b.{0,35}\bnot eligible\b/.test(
          clause,
        ),
    )
  )
    return 'undergraduate';
  if (
    clauses.some((clause) => {
      // A preferred degree or a mention of teammates is not a requirement.
      if (
        /\b(?:preferred|optional)\s+(?:qualifications?|requirements?)\b/.test(clause) &&
        !/\b(?:must|required|minimum)\b/.test(clause)
      )
        return false;
      const required = clause
        .replace(
          /\b(?:no|without)\s+(?:a\s+)?(?:phd|doctorate|master's|masters|mba|md|do|jd|juris doctor|pharmd|dpt|law school|medical school)(?:\s+degree)?\s*(?:required)?\b/g,
          '',
        )
        .replace(
          /\b(?:phd|doctoral|doctorate|master's|masters|mba|msc|md|do|jd|juris doctor|pharmd|dpt|law school|medical school)(?:\s+(?:degree|students?|candidates?))?\s+(?:(?:is|are)\s+)?(?:preferred|optional|not required)\b/g,
          '',
        );
      return (
        (graduate.test(required) || professionalGraduate.test(required)) &&
        eligibility.test(required)
      );
    })
  )
    return 'graduate';
  return 'unspecified';
}
