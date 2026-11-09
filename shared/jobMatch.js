// A reviewed vocabulary keeps contact details and raw resume text out of API requests.
// Scores compare recognized listed skills, not eligibility or an employer's ATS.
export const SKILLS = [
  ['javascript', 'JavaScript', ['javascript', 'js']],
  ['typescript', 'TypeScript', ['typescript']],
  ['python', 'Python', ['python']],
  ['java', 'Java', ['java']],
  ['cpp', 'C++', ['c++']],
  ['csharp', 'C#', ['c#', 'c sharp']],
  ['golang', 'Go', ['golang', 'go programming']],
  ['rust', 'Rust', ['rust']],
  ['ruby', 'Ruby', ['ruby']],
  ['php', 'PHP', ['php']],
  ['swift', 'Swift', ['swift']],
  ['kotlin', 'Kotlin', ['kotlin']],
  ['r', 'R', ['r programming', 'r language', 'rstudio']],
  ['matlab', 'MATLAB', ['matlab']],
  ['bash', 'Bash', ['bash', 'shell scripting']],
  ['powershell', 'PowerShell', ['powershell']],
  ['html', 'HTML', ['html', 'html5']],
  ['css', 'CSS', ['css', 'css3']],
  ['react', 'React', ['react', 'react.js', 'reactjs']],
  ['node', 'Node.js', ['node.js', 'nodejs']],
  ['vue', 'Vue', ['vue', 'vue.js']],
  ['angular', 'Angular', ['angular']],
  ['django', 'Django', ['django']],
  ['spring', 'Spring', ['spring boot', 'spring framework']],
  ['dotnet', '.NET', ['.net', 'asp.net']],
  ['sql', 'SQL', ['sql', 'postgresql', 'mysql', 'sqlite']],
  ['mongodb', 'MongoDB', ['mongodb']],
  ['git', 'Git', ['git', 'github', 'gitlab']],
  ['docker', 'Docker', ['docker']],
  ['kubernetes', 'Kubernetes', ['kubernetes', 'k8s']],
  ['linux', 'Linux', ['linux']],
  ['aws', 'AWS', ['aws', 'amazon web services']],
  ['azure', 'Azure', ['azure']],
  ['gcp', 'Google Cloud', ['gcp', 'google cloud']],
  ['terraform', 'Terraform', ['terraform']],
  ['cicd', 'CI/CD', ['ci/cd', 'continuous integration']],
  ['rest', 'REST APIs', ['rest api', 'restful']],
  ['graphql', 'GraphQL', ['graphql']],
  ['cybersecurity', 'Cybersecurity', ['cybersecurity', 'cyber security']],
  ['networking', 'Networking', ['tcp/ip', 'networking']],
  ['wireshark', 'Wireshark', ['wireshark']],
  ['splunk', 'Splunk', ['splunk']],
  ['siem', 'SIEM', ['siem']],
  ['penetrationtesting', 'Penetration testing', ['penetration testing', 'pentesting']],
  ['nist', 'NIST', ['nist']],
  ['figma', 'Figma', ['figma']],
  ['photoshop', 'Photoshop', ['photoshop']],
  ['illustrator', 'Illustrator', ['adobe illustrator']],
  ['uxresearch', 'UX research', ['ux research', 'user research', 'usability testing']],
  ['autocad', 'AutoCAD', ['autocad']],
  ['solidworks', 'SolidWorks', ['solidworks']],
  ['revit', 'Revit', ['revit']],
  ['catia', 'CATIA', ['catia']],
  ['ansys', 'ANSYS', ['ansys']],
  ['gdt', 'GD&T', ['gd&t', 'geometric dimensioning']],
  ['sixsigma', 'Six Sigma', ['six sigma']],
  ['lean', 'Lean manufacturing', ['lean manufacturing']],
  ['pcr', 'PCR', ['pcr', 'polymerase chain reaction']],
  ['crispr', 'CRISPR', ['crispr']],
  ['cellculture', 'Cell culture', ['cell culture']],
  ['spectroscopy', 'Spectroscopy', ['spectroscopy']],
  ['statistics', 'Statistics', ['statistics', 'statistical analysis']],
  ['sas', 'SAS', ['sas']],
  ['spss', 'SPSS', ['spss']],
  ['excel', 'Excel', ['excel', 'microsoft excel']],
  ['powerbi', 'Power BI', ['power bi', 'powerbi']],
  ['tableau', 'Tableau', ['tableau']],
  ['financialmodeling', 'Financial modeling', ['financial modeling', 'financial modelling']],
  ['gaap', 'GAAP', ['gaap']],
  ['quickbooks', 'QuickBooks', ['quickbooks']],
  ['salesforce', 'Salesforce', ['salesforce']],
  ['seo', 'SEO', ['seo', 'search engine optimization']],
  ['googleanalytics', 'Google Analytics', ['google analytics', 'ga4']],
  ['indesign', 'InDesign', ['indesign', 'adobe indesign']],
  ['premiere', 'Premiere Pro', ['premiere pro', 'adobe premiere']],
  ['aftereffects', 'After Effects', ['after effects']],
  ['canva', 'Canva', ['canva']],
  ['copyediting', 'Copyediting', ['copyediting', 'copy editing']],
  ['copywriting', 'Copywriting', ['copywriting']],
  ['grantwriting', 'Grant writing', ['grant writing', 'grant proposals']],
  ['apstyle', 'AP style', ['ap style', 'associated press style']],
  ['contentstrategy', 'Content strategy', ['content strategy', 'editorial calendar']],
  [
    'socialmediamanagement',
    'Social media management',
    ['social media management', 'social media marketing'],
  ],
  ['emailmarketing', 'Email marketing', ['email marketing', 'mailchimp']],
  ['hubspot', 'HubSpot', ['hubspot']],
  ['marketresearch', 'Market research', ['market research']],
  ['bookkeeping', 'Bookkeeping', ['bookkeeping']],
  ['accountspayable', 'Accounts payable', ['accounts payable']],
  ['accountsreceivable', 'Accounts receivable', ['accounts receivable']],
  ['budgeting', 'Budgeting', ['budgeting', 'budget preparation']],
  ['recruiting', 'Recruiting', ['recruiting', 'talent acquisition']],
  ['eventplanning', 'Event planning', ['event planning', 'event coordination']],
  ['lessonplanning', 'Lesson planning', ['lesson planning', 'lesson plans']],
  ['classroommanagement', 'Classroom management', ['classroom management']],
  [
    'instructionaldesign',
    'Instructional design',
    ['instructional design', 'curriculum development'],
  ],
  ['canvaslms', 'Canvas LMS', ['canvas lms', 'canvas learning management']],
  ['casemanagement', 'Case management', ['case management']],
  ['motivationalinterviewing', 'Motivational interviewing', ['motivational interviewing']],
  ['traumainformedcare', 'Trauma-informed care', ['trauma-informed care', 'trauma informed care']],
  ['legalresearch', 'Legal research', ['legal research', 'westlaw', 'lexisnexis']],
  ['policyanalysis', 'Policy analysis', ['policy analysis', 'policy research']],
  ['archivalresearch', 'Archival research', ['archival research', 'archival processing']],
  ['cpr', 'CPR', ['cpr', 'cardiopulmonary resuscitation']],
  ['firstaid', 'First aid', ['first aid']],
  ['bls', 'Basic life support', ['basic life support', 'bls']],
  ['medicalterminology', 'Medical terminology', ['medical terminology']],
  ['hipaa', 'HIPAA', ['hipaa']],
  ['patienteducation', 'Patient education', ['patient education', 'patient teaching']],
  ['medicalcoding', 'Medical coding', ['medical coding', 'icd-10']],
  ['redcap', 'REDCap', ['redcap']],
  ['epidemiology', 'Epidemiology', ['epidemiology']],
  [
    'nutritionassessment',
    'Nutrition assessment',
    ['nutrition assessment', 'nutritional assessment'],
  ],
  [
    'nutritioncounseling',
    'Nutrition counseling',
    ['nutrition counseling', 'nutrition counselling'],
  ],
  ['exercisephysiology', 'Exercise physiology', ['exercise physiology']],
  ['exerciseprescription', 'Exercise prescription', ['exercise prescription']],
  [
    'strengthconditioning',
    'Strength and conditioning',
    ['strength and conditioning', 'strength & conditioning'],
  ],
  ['biomechanics', 'Biomechanics', ['biomechanics']],
  ['foodhandling', 'Food safety', ['food safety', 'servsafe', 'haccp']],
  ['spanish', 'Spanish', ['spanish']],
  ['french', 'French', ['french']],
];
const patterns = SKILLS.map(([id, label, aliases]) => ({
  id,
  label,
  patterns: aliases.map(
    (alias) =>
      new RegExp(
        `(^|[^\\p{L}\\p{N}])${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}\\p{N}])`,
        'iu',
      ),
  ),
}));
export const SKILL_IDS = new Set(SKILLS.map(([id]) => id));
export function extractSkills(value) {
  const text = String(value || '')
    .slice(0, 100000)
    .normalize('NFKC')
    .replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi, ' ')
    .replace(/https?:\/\/\S+/gi, ' ');
  return patterns
    .filter((skill) => skill.patterns.some((pattern) => pattern.test(text)))
    .map((skill) => skill.id);
}
const labels = new Map(SKILLS.map(([id, label]) => [id, label]));
export function skillLabels(ids) {
  return ids.map((id) => labels.get(id)).filter(Boolean);
}
export function scoreSkills(text, resumeSkills) {
  return scoreSkillIds(extractSkills(text), resumeSkills);
}
export function scoreSkillIds(listedIds, resumeSkills) {
  const matchedIds = listedIds.filter((id) => resumeSkills.includes(id));
  return {
    // Balance coverage of both lists: one generic shared skill is weak evidence.
    score: listedIds.length
      ? (2 * matchedIds.length) / (listedIds.length + resumeSkills.length)
      : null,
    listed: skillLabels(listedIds),
    matched: skillLabels(matchedIds),
    missing: skillLabels(listedIds.filter((id) => !resumeSkills.includes(id))),
  };
}
