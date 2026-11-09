import { setTimeout as delay } from 'node:timers/promises';
import { jobPostingKey } from '../../shared/jobIdentity.js';
import { SKILL_IDS, extractSkills, scoreSkillIds } from '../../shared/jobMatch.js';
import { isInternship } from './levels.js';
import { classifyEducation } from './education.js';
import { isUSLocation } from './location.js';
import { DEFAULT_SOURCES, fetchSource } from './sources.js';
import { createPostingEnricher, limitedFetch } from './postingDetails.js';
import sourceHints from './sourceHints.json' with { type: 'json' };

// Cache only public posting skills, never per-user scores or resume text.
const postingSkills = new WeakMap();
function skillsForJob(job) {
  if (job.detailsLimited) return [];
  if (!postingSkills.has(job))
    postingSkills.set(
      job,
      extractSkills(`${job.title} ${job.description} ${job.tags?.join(' ') || ''}`),
    );
  return postingSkills.get(job);
}

export function parseSearchParams(params) {
  const allowed = new Set(['query', 'location', 'remote', 'level', 'region', 'skills']);
  for (const key of params.keys())
    if (!allowed.has(key) || params.getAll(key).length !== 1)
      throw new Error('Unsupported or repeated search parameter.');
  const query = (params.get('query') || '').trim();
  const location = (params.get('location') || '').trim();
  const remote = params.get('remote') || 'false';
  const level = params.get('level') || 'student';
  const region = params.get('region') || 'us';
  const skills = [...new Set((params.get('skills') || '').split(',').filter(Boolean))];
  if (skills.length > 60 || skills.some((skill) => !SKILL_IDS.has(skill)))
    throw new Error('Invalid resume skill filter.');
  if (query.length < 2 || query.length > 160)
    throw new Error('Enter between 2 and 160 characters for your search.');
  if (location.length > 100) throw new Error('Location must be 100 characters or fewer.');
  if (!['true', 'false'].includes(remote)) throw new Error('Invalid remote filter.');
  if (!['student', 'internship'].includes(level)) throw new Error('Invalid experience filter.');
  if (!['us', 'all'].includes(region)) throw new Error('Invalid region filter.');
  return { query, location, remote: remote === 'true', level, region, skills };
}
export function classifyLevel(title, employmentType = '', experienceLevel = '') {
  if (isInternship(title, employmentType)) return 'internship';
  if (/\b(?:senior|mid[ -]level|lead|executive)\b/i.test(experienceLevel)) return 'experienced';
  const role = title.replace(/\b(?:rising senior|senior undergraduate|senior student)s?\b/gi, '');
  if (/\b(?:senior|sr\.?|staff|principal|lead|director|manager|head|mid[ -]level)\b/i.test(role))
    return 'experienced';
  return /\b(?:junior|jr\.?|entry[ -]level|new[ -]grad(?:uate)?|graduate|early[ -]career)\b/i.test(
    title,
  ) || /\b(?:entry[ -]level|junior|early[ -]career)\b/i.test(experienceLevel)
    ? 'entry'
    : 'unspecified';
}
const educationPriority = { undergraduate: 0, unspecified: 1, graduate: 2 };
const aliases = {
  engineer: ['engineer', 'engineering', 'developer'],
  engineering: ['engineer', 'engineering', 'developer'],
  software: ['software', 'development', 'developer'],
  intern: ['intern', 'internship', 'internships', 'co-op', 'apprentice', 'apprenticeship'],
  internship: ['intern', 'internship', 'internships', 'co-op', 'apprentice', 'apprenticeship'],
  javascript: ['javascript', 'js'],
  cybersecurity: [
    'cybersecurity',
    'cyber security',
    'information security',
    'infosec',
    'security engineering',
    'security engineer',
    'security analyst',
    'security operations',
    'soc analyst',
    'application security',
    'cloud security',
    'network security',
    'product security',
    'penetration testing',
    'incident response',
    'threat detection',
    'threat intelligence',
    'vulnerability management',
    'digital forensics',
    'identity and access',
    'it audit',
    'information assurance',
  ],
  ux: ['ux', 'user experience'],
};
// Field searches need evidence in the role or department, not employee benefits
// or a generic education requirement. Query words within a field remain aliases.
const fieldAliases = [
  [['hr'], ['hr', 'human resources', 'people operations', 'talent acquisition', 'recruiting']],
  [['pr'], ['pr', 'public relations']],
  [
    ['communication', 'communications'],
    ['communication', 'communications', 'public relations'],
  ],
  [['journalism'], ['journalism', 'journalist', 'newsroom', 'news reporting', 'reporter']],
  [['editorial'], ['editorial', 'editor', 'copyediting']],
  [
    ['education', 'teaching'],
    [
      'education',
      'educational',
      'teaching',
      'teacher',
      'classroom',
      'educator',
      'curriculum',
      'instructional design',
      'tutor',
      'tutoring',
      'instructional',
      'school',
      'youth',
      'camp',
      'student services',
      'admissions',
      'residence life',
      'literacy',
      'after school',
      'enrichment',
      'special education',
      'learning and development',
      'coaching',
    ],
  ],
  [
    ['socialwork'],
    [
      'social work',
      'social services',
      'case management',
      'family services',
      'youth',
      'child welfare',
      'advocate',
      'outreach',
      'human services',
      'resettlement',
      'refugee',
      'housing',
      'homeless',
      'crisis',
      'victim services',
      'community services',
      'community health',
      'community outreach',
    ],
  ],
  [['graphicdesign'], ['graphic design', 'graphic designer', 'visual design', 'visual designer']],
  [
    ['accounting'],
    ['accounting', 'accountant', 'bookkeeping', 'accounts payable', 'accounts receivable'],
  ],
  [
    ['health', 'healthcare'],
    [
      'health',
      'healthcare',
      'health care',
      'medical',
      'clinical',
      'nursing',
      'patient',
      'hospital',
      'nutrition',
      'wellness',
    ],
  ],
  [['medical'], ['medical', 'clinical', 'nursing', 'patient', 'hospital']],
  [
    ['publichealth'],
    [
      'public health',
      'population health',
      'community health',
      'health promotion',
      'epidemiology',
      'health policy',
      'health education',
      'health equity',
      'global health',
      'health program',
      'community outreach',
      'wellness program',
    ],
  ],
  [
    ['psychology', 'counseling'],
    [
      'psychology',
      'psychological',
      'behavioral health',
      'mental health',
      'counseling',
      'counselling',
      'counselor',
      'behavioral',
      'behavior technician',
      'applied behavior',
      'aba',
      'research assistant',
      'ux research',
      'user research',
      'human factors',
      'people analytics',
      'case management',
      'crisis',
    ],
  ],
  [
    ['nutrition'],
    [
      'nutrition',
      'nutritional',
      'dietetic',
      'dietetics',
      'dietitian',
      'food service',
      'food bank',
      'food security',
      'wellness',
    ],
  ],
  [
    ['fitness', 'kinesiology', 'wellness'],
    [
      'fitness',
      'exercise science',
      'kinesiology',
      'personal training',
      'personal trainer',
      'sports science',
      'athletic training',
      'strength and conditioning',
      'wellness',
    ],
  ],
  [
    ['hospitality', 'tourism'],
    [
      'hospitality',
      'hotel',
      'guest services',
      'tourism',
      'resort',
      'guest',
      'food and beverage',
      'restaurant',
      'travel',
      'lodging',
      'culinary',
      'events',
    ],
  ],
  [
    ['marketing'],
    [
      'marketing',
      'brand',
      'branding',
      'growth marketing',
      'social media',
      'influencer',
      'advertising',
    ],
  ],
  [
    ['advertising'],
    ['advertising', 'ad sales', 'media planning', 'media buying', 'creative strategy', 'agency'],
  ],
  [
    ['sales'],
    [
      'sales',
      'business development',
      'account executive',
      'sales development',
      'account management',
    ],
  ],
  [
    ['business'],
    [
      'business',
      'business operations',
      'business development',
      'operations',
      'strategy',
      'consulting',
      'entrepreneurship',
    ],
  ],
  [['consulting'], ['consulting', 'consultant', 'advisory']],
  [
    ['finance'],
    [
      'finance',
      'financial',
      'investment',
      'investing',
      'banking',
      'wealth management',
      'treasury',
      'fp&a',
    ],
  ],
  [
    ['economics'],
    [
      'economics',
      'economic',
      'economist',
      'economic consulting',
      'consulting',
      'finance',
      'investment',
      'policy research',
    ],
  ],
  [
    ['legal', 'law', 'paralegal'],
    [
      'legal',
      'law',
      'paralegal',
      'litigation',
      'compliance',
      'contracts',
      'law clerk',
      'legal assistant',
      'court',
      'regulatory',
    ],
  ],
  [
    ['policy'],
    ['policy', 'public policy', 'legislative', 'government affairs', 'public affairs', 'advocacy'],
  ],
  [
    ['government'],
    [
      'government',
      'public sector',
      'public affairs',
      'legislative',
      'policy',
      'civic',
      'municipal',
    ],
  ],
  [
    ['polisci', 'politics'],
    [
      'political',
      'politics',
      'policy',
      'public policy',
      'government',
      'legislative',
      'campaign',
      'campaigns',
      'advocacy',
      'public affairs',
      'civic',
    ],
  ],
  [
    ['internationalrelations'],
    [
      'international relations',
      'international affairs',
      'foreign policy',
      'global affairs',
      'diplomacy',
      'international development',
      'geopolitical',
      'international',
      'foreign affairs',
      'embassy',
      'immigration',
      'refugee',
      'resettlement',
      'humanitarian',
      'government affairs',
    ],
  ],
  [
    ['nonprofit'],
    [
      'nonprofit',
      'non-profit',
      'fundraising',
      'philanthropy',
      'donor',
      'grants',
      'advocacy',
      'community engagement',
      'volunteer',
    ],
  ],
  [
    ['english', 'writing'],
    [
      'english',
      'writing',
      'writer',
      'editorial',
      'editor',
      'copywriter',
      'copywriting',
      'content',
      'publishing',
    ],
  ],
  [
    ['history'],
    [
      'history',
      'historical',
      'historian',
      'museum',
      'archive',
      'archives',
      'archival',
      'curatorial',
      'collections',
      'preservation',
      'records',
      'heritage',
      'historic preservation',
      'library',
      'research assistant',
    ],
  ],
  [
    ['arthistory', 'museum'],
    [
      'art history',
      'museum',
      'curatorial',
      'gallery',
      'collections',
      'exhibitions',
      'auction',
      'art',
      'arts',
      'registrar',
      'exhibition',
    ],
  ],
  [
    ['art', 'arts'],
    ['art', 'arts', 'artist', 'gallery', 'museum', 'curatorial', 'illustration', 'creative'],
  ],
  [
    ['music'],
    ['music', 'musical', 'audio', 'sound', 'orchestra', 'opera', 'concert', 'recording', 'touring'],
  ],
  [
    ['film'],
    ['film', 'filmmaking', 'video', 'video production', 'post-production', 'documentary', 'cinema'],
  ],
  [
    ['theater', 'theatre'],
    [
      'theater',
      'theatre',
      'performing arts',
      'stage management',
      'opera',
      'dance',
      'arts administration',
      'box office',
      'production assistant',
      'stage',
      'arts',
    ],
  ],
  [
    ['media'],
    [
      'media',
      'digital media',
      'social media',
      'video',
      'broadcast',
      'podcast',
      'radio',
      'television',
      'film',
      'content',
    ],
  ],
  [['broadcast'], ['broadcast', 'broadcasting', 'radio', 'television', 'tv', 'podcast']],
  [
    ['fashion'],
    [
      'fashion',
      'apparel',
      'merchandising',
      'merchandiser',
      'styling',
      'stylist',
      'textile',
      'buying',
      'buyer',
      'retail',
      'visual merchandising',
    ],
  ],
  [['retail'], ['retail', 'merchandising', 'store', 'e-commerce', 'ecommerce']],
  [
    ['library'],
    [
      'library',
      'librarian',
      'archive',
      'archives',
      'archival',
      'records management',
      'knowledge management',
      'information management',
      'digital collections',
      'cataloging',
      'metadata',
      'museum',
      'records',
    ],
  ],
  [
    ['sociology'],
    [
      'sociology',
      'social research',
      'social impact',
      'social justice',
      'community',
      'social services',
      'policy research',
    ],
  ],
  [
    ['anthropology'],
    ['anthropology', 'ethnographic', 'ux research', 'user research', 'cultural', 'museum'],
  ],
  [
    ['criminaljustice', 'criminology'],
    [
      'criminal justice',
      'law enforcement',
      'corrections',
      'probation',
      'public safety',
      'investigations',
      'investigator',
      'forensic',
      'paralegal',
      'court',
      'courts',
      'fraud',
      'loss prevention',
      'policing',
      'victim services',
      'legal',
    ],
  ],
  [
    ['environmental', 'sustainability'],
    [
      'environmental',
      'environment',
      'sustainability',
      'conservation',
      'climate',
      'natural resources',
      'ecology',
      'outdoors',
      'parks',
    ],
  ],
  [
    ['agriculture'],
    [
      'agriculture',
      'agricultural',
      'agronomy',
      'farm',
      'farming',
      'crop',
      'livestock',
      'food systems',
      'agribusiness',
    ],
  ],
  [
    ['supplychain', 'logistics'],
    [
      'supply chain',
      'logistics',
      'procurement',
      'purchasing',
      'sourcing',
      'inventory',
      'distribution',
    ],
  ],
  [
    ['realestate'],
    ['real estate', 'property management', 'leasing', 'brokerage', 'appraisal', 'realty'],
  ],
  [
    ['sports', 'sport'],
    [
      'sports',
      'sport',
      'athletics',
      'athletic',
      'team operations',
      'ticketing',
      'esports',
      'league',
      'fan engagement',
    ],
  ],
  [
    ['events', 'event'],
    ['event', 'events', 'event planning', 'conference', 'conferences', 'experiential', 'ticketing'],
  ],
  [
    ['linguistics', 'translation'],
    [
      'linguistics',
      'linguist',
      'translation',
      'translator',
      'interpreter',
      'localization',
      'language',
      'bilingual',
      'annotation',
      'speech',
      'content moderation',
    ],
  ],
  [
    ['urbanplanning'],
    [
      'urban planning',
      'city planning',
      'urban design',
      'transportation planning',
      'land use',
      'zoning',
      'planner',
      'community development',
      'economic development',
      'housing',
      'municipal',
      'gis',
    ],
  ],
  [
    ['architecture'],
    ['architecture', 'architectural', 'interior design', 'landscape architecture', 'urban design'],
  ],
  [
    ['earlychildhood'],
    [
      'early childhood',
      'child development',
      'childcare',
      'child care',
      'preschool',
      'youth',
      'teacher',
      'classroom',
      'education',
      'school',
      'camp',
      'child life',
    ],
  ],
  [
    ['recreation'],
    [
      'recreation',
      'parks',
      'outdoor',
      'outdoors',
      'camp',
      'aquatics',
      'youth',
      'sports',
      'fitness',
      'events',
      'outdoor recreation',
      'parks and recreation',
      'tourism',
    ],
  ],
  [
    ['management'],
    ['management', 'manager in training', 'operations', 'leadership development', 'business'],
  ],
  [
    ['entrepreneurship'],
    [
      'entrepreneurship',
      'entrepreneur',
      'startup',
      'venture',
      'small business',
      'business development',
    ],
  ],
  [
    ['informationsystems'],
    [
      'information systems',
      'information technology',
      'it',
      'business analyst',
      'systems analyst',
      'erp',
      'technology',
    ],
  ],
  [
    ['insurance'],
    [
      'insurance',
      'underwriting',
      'underwriter',
      'claims',
      'actuarial',
      'risk management',
      'premium audit',
      'loss control',
      'reinsurance',
    ],
  ],
  [['actuarial'], ['actuarial', 'actuary', 'pricing analyst', 'risk analytics', 'underwriting']],
  [
    ['internationalbusiness'],
    [
      'international business',
      'global business',
      'international',
      'global trade',
      'trade compliance',
      'import',
      'export',
    ],
  ],
  [
    ['publicadministration'],
    [
      'public administration',
      'public service',
      'public sector',
      'government',
      'municipal',
      'county',
      'city management',
      'civic',
      'policy',
    ],
  ],
  [
    ['nursing'],
    [
      'nursing',
      'nurse',
      'rn',
      'nurse extern',
      'patient care',
      'nursing assistant',
      'cna',
      'patient care technician',
      'medical assistant',
      'clinical',
    ],
  ],
  [
    ['biology'],
    [
      'biology',
      'biological',
      'biotech',
      'life sciences',
      'laboratory',
      'lab',
      'clinical research',
      'microbiology',
      'molecular',
      'ecology',
      'field technician',
      'research assistant',
    ],
  ],
  [
    ['healthsciences'],
    [
      'health',
      'healthcare',
      'health care',
      'medical',
      'clinical',
      'patient',
      'hospital',
      'public health',
      'wellness',
    ],
  ],
  [
    ['physicaltherapy'],
    [
      'physical therapy',
      'physical therapist',
      'physiotherapy',
      'rehabilitation',
      'rehab',
      'sports medicine',
      'athletic training',
      'orthopedic',
      'therapy aide',
      'fitness',
      'exercise',
      'kinesiology',
      'patient care',
      'clinic',
    ],
  ],
  [
    ['occupationaltherapy'],
    [
      'occupational therapy',
      'rehabilitation',
      'rehab',
      'therapy',
      'therapy aide',
      'disability services',
      'assistive',
      'patient care',
      'disability',
      'special education',
      'behavioral',
      'clinic',
    ],
  ],
  [
    ['speechpathology'],
    [
      'speech',
      'speech-language',
      'audiology',
      'communication disorders',
      'language',
      'therapy',
      'early intervention',
      'autism',
      'rehabilitation',
    ],
  ],
  [['pharmacy'], ['pharmacy', 'pharmacist', 'pharmaceutical', 'pharmacy technician', 'medication']],
  [
    ['dental'],
    [
      'dental',
      'dentist',
      'dentistry',
      'orthodontic',
      'oral health',
      'hygienist',
      'dental assistant',
      'oral',
      'patient care',
      'clinic',
    ],
  ],
  [
    ['imaging', 'radiology'],
    [
      'radiology',
      'radiologic',
      'imaging',
      'x-ray',
      'mri',
      'sonography',
      'ultrasound',
      'nuclear medicine',
    ],
  ],
  [
    ['respiratory'],
    [
      'respiratory',
      'pulmonary',
      'cardiopulmonary',
      'sleep',
      'patient care',
      'clinical',
      'hospital',
    ],
  ],
  [
    ['medlab'],
    [
      'clinical laboratory',
      'laboratory',
      'lab',
      'pathology',
      'phlebotomy',
      'specimen',
      'histology',
      'microbiology',
    ],
  ],
  [
    ['healthadmin'],
    [
      'healthcare administration',
      'health administration',
      'hospital administration',
      'practice management',
      'patient access',
      'revenue cycle',
      'medical billing',
      'health information',
      'healthcare',
      'health care',
      'health',
      'hospital',
      'clinic',
    ],
  ],
  [
    ['geography'],
    [
      'geography',
      'geographic',
      'gis',
      'geospatial',
      'mapping',
      'cartography',
      'remote sensing',
      'urban planning',
      'environmental',
    ],
  ],
  [['philosophy'], ['philosophy', 'ethics', 'policy', 'legal', 'law', 'writing', 'editorial']],
  [
    ['religion', 'theology', 'ministry'],
    [
      'religious',
      'religion',
      'ministry',
      'faith',
      'church',
      'chaplain',
      'theology',
      'interfaith',
      'pastoral',
      'nonprofit',
    ],
  ],
  [
    ['asl'],
    [
      'sign language',
      'asl',
      'deaf',
      'interpreter',
      'interpreting',
      'accessibility',
      'disability services',
    ],
  ],
  [
    ['classics'],
    ['classics', 'classical', 'latin', 'museum', 'archive', 'editorial', 'education', 'writing'],
  ],
  [
    ['identitystudies'],
    [
      'diversity',
      'equity',
      'inclusion',
      'dei',
      'community',
      'advocacy',
      'policy',
      'social impact',
      'social justice',
      'nonprofit',
      'education',
      'outreach',
      'civic',
      'museum',
      'communications',
    ],
  ],
  [
    ['liberalarts'],
    [
      'communications',
      'marketing',
      'writing',
      'editorial',
      'policy',
      'administrative',
      'education',
      'human resources',
      'sales',
      'nonprofit',
      'customer success',
      'program coordinator',
      'program assistant',
    ],
  ],
  [
    ['photography'],
    ['photography', 'photographer', 'photo', 'video', 'videography', 'visual content'],
  ],
  [
    ['musicbusiness'],
    [
      'music',
      'label',
      'artist relations',
      'a&r',
      'touring',
      'concert',
      'live events',
      'ticketing',
      'entertainment',
      'artist management',
      'talent management',
    ],
  ],
  [['audio'], ['audio', 'sound', 'recording', 'podcast', 'broadcast', 'music', 'mixing']],
  [
    ['dance'],
    [
      'dance',
      'dancer',
      'choreography',
      'performing arts',
      'arts',
      'studio',
      'arts administration',
      'fitness',
    ],
  ],
  [
    ['interiordesign'],
    [
      'interior design',
      'interiors',
      'interior',
      'space planning',
      'furniture',
      'architecture',
      'architectural',
      'facilities',
    ],
  ],
  [
    ['familystudies'],
    [
      'family',
      'youth',
      'child',
      'children',
      'human services',
      'social services',
      'family services',
      'early childhood',
      'child life',
      'community',
    ],
  ],
  [
    ['animalscience'],
    [
      'animal',
      'animals',
      'veterinary',
      'vet',
      'livestock',
      'zoo',
      'wildlife',
      'animal care',
      'equine',
      'pet',
      'animal health',
      'agriculture',
      'dairy',
      'poultry',
      'animal nutrition',
      'farm',
    ],
  ],
  [
    ['foodscience'],
    [
      'food',
      'food science',
      'food safety',
      'culinary',
      'nutrition',
      'beverage',
      'flavor',
      'sensory',
      'dairy',
      'food quality',
    ],
  ],
  [
    ['forestry'],
    [
      'forestry',
      'forest',
      'timber',
      'natural resources',
      'conservation',
      'land management',
      'parks',
      'wildfire',
      'arborist',
      'wildlife',
      'ecology',
      'outdoors',
    ],
  ],
  [
    ['wildlife'],
    [
      'wildlife',
      'fisheries',
      'marine',
      'ocean',
      'aquarium',
      'zoo',
      'conservation',
      'ecology',
      'habitat',
      'field technician',
      'biology',
      'animal',
    ],
  ],
  [
    ['geology'],
    [
      'geology',
      'geologist',
      'geoscience',
      'geotechnical',
      'hydrogeology',
      'earth science',
      'gis',
      'environmental',
    ],
  ],
  [
    ['emergency'],
    [
      'emergency management',
      'emergency',
      'disaster',
      'preparedness',
      'homeland security',
      'public safety',
      'fire',
      'resilience',
      'crisis',
      'business continuity',
      'hazard mitigation',
    ],
  ],
  [
    ['culinary'],
    [
      'culinary',
      'chef',
      'cook',
      'kitchen',
      'food',
      'restaurant',
      'hospitality',
      'pastry',
      'baking',
      'food and beverage',
      'catering',
    ],
  ],
  [
    ['illustration'],
    [
      'illustration',
      'illustrator',
      'graphic design',
      'visual design',
      'animation',
      'art',
      'creative',
      'concept art',
    ],
  ],
];
aliases.internships = aliases.internship;
const fieldTokens = new Set(fieldAliases.flatMap(([tokens]) => tokens));
// Majors can qualify someone for related roles without appearing in the title.
// The ordinary text match below still requires the field in the posting itself.
const relatedFieldRoles = {
  nutrition:
    /\b(?:population health|public health|health promotion|wellness|food|dietetic|dietitian)\b/,
  journalism: /\b(?:editorial|communications?|public relations|media|news|copywriter)\b/,
  socialwork:
    /\b(?:community|mental health|behavioral health|social services|case management|counseling)\b/,
};
for (const [tokens, terms] of fieldAliases) for (const token of tokens) aliases[token] = terms;

// A company-wide security notice is not evidence that a role works in security.
const cyberRole =
  /\b(?:cyber(?:[ -]?security)?|infosec|information security|(?:application|cloud|network|product|offensive) security|security (?:engineer(?:ing)?|compliance)|soc analyst|penetration test(?:ing|er)|incident response|threat (?:intelligence|detection)|vulnerability management|digital forensics|identity and access|it audit|information assurance)\b/i;
const technicalCyber =
  /\b(?:siem|splunk|soc|nist|cybersecurity|cyber security|infosec|information security|penetration test(?:ing|s)|vulnerability (?:management|assessment|scanning)|malicious (?:network|traffic|activity)|threat (?:hunting|detection|intelligence)|identity and access|application security|network security|cloud security|digital forensics)\b/i;
const cyberDuties =
  /\b(?:monitor|triage|investigate|perform|support|conduct|develop|implement|manage|analy[sz]e|assess|respond|detect|identify|assist|help|build|test)\w*\b[^.!?\n]{0,100}\b(?:siem|security alerts|incident response|vulnerability (?:management|assessment|scanning)|penetration test(?:ing|s)|threat (?:detection|intelligence|hunting)|security (?:controls|assessments|operations)|information security|cloud security|network security|application security|cybersecurity|cyber security|digital forensics)\b/i;
function isCyberRole(job) {
  const title = folded(job.title);
  if (cyberRole.test(title)) return true;
  // Generic security titles can mean guarding buildings; generic technical titles
  // need actual cyber duties. Unrelated titles with copied descriptions stay out.
  const genericTechnicalRole =
    /^(?:security|technology|information technology|it|research|engineering|technical|devops|cloud|network|systems?|infrastructure)\b/.test(
      title,
    );
  const description = job.description || '';
  return genericTechnicalRole && technicalCyber.test(description) && cyberDuties.test(description);
}
// A term matches as a whole word: no letter or digit directly before or after.
// indexOf plus a boundary check is much faster than a Unicode regex on long text.
const endsWithWordChar = /[\p{L}\p{N}]$/u;
const startsWithWordChar = /^[\p{L}\p{N}]/u;
function hasTerm(text, term) {
  for (let i = text.indexOf(term); i !== -1; i = text.indexOf(term, i + 1)) {
    const end = i + term.length;
    if (
      !endsWithWordChar.test(text.slice(Math.max(0, i - 2), i)) &&
      !startsWithWordChar.test(text.slice(end, end + 2))
    )
      return true;
  }
  return false;
}
const folded = (value) =>
  String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
// Multi-word fields and majors become single tokens before splitting the query.
const queryPhrases = [
  [/\bcyber[ -]+security\b/g, 'cybersecurity'],
  [/\bhuman resources?\b/g, 'hr'],
  [/\bpublic relations\b/g, 'pr'],
  [/\bsocial work\b/g, 'socialwork'],
  [/\bgraphic design\b/g, 'graphicdesign'],
  [/\bpublic health\b/g, 'publichealth'],
  [/\bhealth care\b/g, 'healthcare'],
  [/\bpolitical science\b/g, 'polisci'],
  [/\binternational (?:relations|affairs|studies)\b/g, 'internationalrelations'],
  [/\bcriminal justice\b/g, 'criminaljustice'],
  [/\bsupply chain(?: management)?\b/g, 'supplychain'],
  [/\breal estate\b/g, 'realestate'],
  [/\bart history\b/g, 'arthistory'],
  [/\bfine arts?\b/g, 'art'],
  [/\bperforming arts\b/g, 'theater'],
  [/\b(?:urban|city) planning\b/g, 'urbanplanning'],
  [/\bearly childhood(?: education)?\b|\bchild development\b/g, 'earlychildhood'],
  [/\benvironmental (?:science|studies)\b/g, 'environmental'],
  [/\bsports? management\b/g, 'sports'],
  [/\bevent (?:planning|management)\b/g, 'events'],
  [/\bpre[- ]?law\b/g, 'law'],
  [/\bpre[- ]?med\b/g, 'medical'],
  [/\b(?:business administration)\b/g, 'business'],
  [
    /\b(?:information (?:systems|technology)|management information systems)\b/g,
    'informationsystems',
  ],
  [/\b(?:international business)\b/g, 'internationalbusiness'],
  [/\b(?:(?:hospitality|tourism|hotel)(?: and tourism)? management)\b/g, 'hospitality'],
  [/\b(?:nonprofit (?:management|studies|leadership))\b/g, 'nonprofit'],
  [/\b(?:public (?:administration|affairs|service))\b/g, 'publicadministration'],
  [/\b(?:actuarial science)\b/g, 'actuarial'],
  [/\b(?:health sciences?)\b/g, 'healthsciences'],
  [/\b(?:athletic training)\b/g, 'fitness'],
  [/\b(?:exercise (?:science|physiology))\b/g, 'kinesiology'],
  [/\b(?:(?:pre[- ]?)?physical therapy|pre[- ]?pt)\b/g, 'physicaltherapy'],
  [/\b(?:(?:pre[- ]?)?occupational therapy|pre[- ]?ot)\b/g, 'occupationaltherapy'],
  [
    /\b(?:speech(?:[- ]language)? (?:pathology|therapy)|communication (?:disorders|sciences(?: and disorders)?))\b/g,
    'speechpathology',
  ],
  [/\b(?:(?:pre[- ]?)?pharmacy|pharmaceutical sciences?)\b/g, 'pharmacy'],
  [/\b(?:dental hygiene|pre[- ]?dental)\b/g, 'dental'],
  [
    /\b(?:radiologic(?:al)? (?:technology|science)|medical imaging|(?:diagnostic medical )?sonography)\b/g,
    'imaging',
  ],
  [/\b(?:respiratory (?:therapy|care))\b/g, 'respiratory'],
  [/\b(?:(?:medical|clinical) laborator(?:y|ies) (?:science|technology))\b/g, 'medlab'],
  [
    /\b(?:health(?: ?care)? (?:administration|management)|health information(?: management)?)\b/g,
    'healthadmin',
  ],
  [/\b(?:(?:legal|paralegal) studies)\b/g, 'legal'],
  [/\b(?:religious studies)\b/g, 'religion'],
  [/\b(?:creative writing|professional writing|technical writing)\b/g, 'writing'],
  [/\b(?:american sign language|deaf studies)\b/g, 'asl'],
  [
    /\b(?:(?:gender|women'?s|ethnic|african american|black|latin[oxa]|chicano|asian american|native american|indigenous|american|cultural|area) studies)\b/g,
    'identitystudies',
  ],
  [
    /\b(?:liberal (?:arts|studies)|general studies|humanities|interdisciplinary studies)\b/g,
    'liberalarts',
  ],
  [/\b(?:studio arts?)\b/g, 'art'],
  [/\b(?:music (?:business|industry|management))\b/g, 'musicbusiness'],
  [/\b(?:audio (?:engineering|production)|sound design)\b/g, 'audio'],
  [/\b(?:fashion (?:design|merchandising|marketing))\b/g, 'fashion'],
  [/\b(?:interior (?:design|architecture))\b/g, 'interiordesign'],
  [/\b(?:museum studies)\b/g, 'museum'],
  [/\b(?:library (?:and information )?science|information science)\b/g, 'library'],
  [/\b(?:(?:elementary|secondary|special|physical|music|art) education)\b/g, 'education'],
  [/\b(?:family (?:studies|science|and consumer sciences)|human development)\b/g, 'familystudies'],
  [/\b(?:parks and recreation|recreation management)\b/g, 'recreation'],
  [/\b(?:animal science|pre[- ]?vet(?:erinary)?)\b/g, 'animalscience'],
  [/\b(?:food science)\b/g, 'foodscience'],
  [/\b(?:(?:wildlife|marine) biology|zoology|fisheries)\b/g, 'wildlife'],
  [/\b(?:earth science)\b/g, 'geology'],
  [/\b(?:emergency management|homeland security|fire science)\b/g, 'emergency'],
  [/\b(?:culinary arts)\b/g, 'culinary'],
];
export function queryTokens(query) {
  return [
    ...new Set(
      queryPhrases
        .reduce((text, [phrase, token]) => text.replace(phrase, token), folded(query))
        .split(/\s+/),
    ),
  ].filter(
    (token) =>
      token && !['a', 'an', 'the', 'and', 'or', 'for', 'in', 'with', 'jobs', 'job'].includes(token),
  );
}
// Field tokens a posting's title or department supports; used to build source hints.
export function jobFields(job) {
  const roleText = `${folded(job.title)} ${folded(job.tags?.join(' '))}`;
  return [...fieldTokens].filter(
    (token) =>
      aliases[token].some((term) => hasTerm(roleText, term)) ||
      relatedFieldRoles[token]?.test(roleText),
  );
}
// Titles such as "Summer 2025 Intern" stay listed on some boards after the term.
// Hidden when every year named is past, or this year's named spring/summer ended.
// Fall and winter are kept: "Winter 2026" can mean either end of the year.
const termEnds = { spring: 5, summer: 8 };
export function pastTerm(title, now = Date.now()) {
  const years = [...title.matchAll(/\b(20\d\d)\b/g)].map((m) => Number(m[1]));
  if (!years.length) return false;
  const date = new Date(now);
  const year = date.getUTCFullYear();
  if (Math.max(...years) < year) return true;
  if (Math.max(...years) > year) return false;
  const terms = [...title.matchAll(/\b(spring|summer|fall|autumn|winter)\b/gi)].map((m) =>
    m[1].toLowerCase(),
  );
  return terms.length > 0 && terms.every((term) => termEnds[term] <= date.getUTCMonth());
}
// Normalized text and labels depend only on the posting, so each job object is
// prepared once instead of on every search and every five-second poll.
const prepared = new WeakMap();
function prepare(job) {
  let entry = prepared.get(job);
  if (!entry) {
    const title = folded(job.title);
    const company = folded(job.company);
    const tags = folded(job.tags?.join(' '));
    entry = {
      us: isUSLocation(job),
      level: classifyLevel(job.title, job.employmentType, job.experienceLevel),
      places: folded(job.location).replace(/\bnyc\b/g, 'new york'),
      title,
      company,
      tags,
      roleText: `${title} ${tags}`,
      text: `${title} ${company} ${folded(job.description)} ${tags} ${folded(job.employmentType)}`,
    };
    prepared.set(job, entry);
  }
  return entry;
}
export function rankJobs(jobs, criteria, now = Date.now()) {
  const tokens = queryTokens(criteria.query);
  if (!tokens.length) return [];
  const groups = tokens.map((token) => aliases[token] || [token]);
  const topicGroups = tokens.flatMap((token, i) =>
    /^(?:intern|internship|internships|co-op|apprentice|apprenticeship)$/.test(token)
      ? []
      : [groups[i]],
  );
  const location = folded(criteria.location).replace(/\bnyc\b/g, 'new york');
  const seen = new Map();
  const results = [];
  for (const job of jobs.toSorted(
    (a, b) => Number(Boolean(a.detailsLimited)) - Number(Boolean(b.detailsLimited)),
  )) {
    const { us, level, places, title, company, tags, roleText, text } = prepare(job);
    if (criteria.region !== 'all' && !us) continue;
    if (level === 'experienced' || (criteria.level === 'internship' && level !== 'internship'))
      continue;
    if (job.expiresAt && Date.parse(job.expiresAt) <= now) continue;
    if (job.deadline && Date.parse(`${job.deadline}T23:59:59Z`) < now) continue;
    if (pastTerm(title, now)) continue;
    if (criteria.remote && !job.remote) continue;
    if (location && !places.includes(location)) continue;
    if (tokens.includes('cybersecurity') && !isCyberRole(job)) continue;
    if (
      tokens.some(
        (token, index) =>
          fieldTokens.has(token) &&
          !groups[index].some((term) => hasTerm(roleText, term)) &&
          !relatedFieldRoles[token]?.test(roleText),
      )
    )
      continue;
    if (!groups.every((group) => group.some((term) => hasTerm(text, term)))) continue;
    const key = jobPostingKey(job.resolvedPostingUrl || job.url);
    const duplicate = seen.get(key);
    if (duplicate) {
      if (!duplicate.duplicateIds.includes(job.id)) duplicate.duplicateIds.push(job.id);
      if (!duplicate.duplicateUrls.includes(job.url)) duplicate.duplicateUrls.push(job.url);
      continue;
    }
    const levelAdjustment = level === 'internship' ? 35 : level === 'entry' ? 10 : 0;
    const educationLevel =
      level === 'internship' ? classifyEducation(job.title, job.description) : 'unspecified';
    const educationAdjustment =
      educationLevel === 'undergraduate' ? 15 : educationLevel === 'graduate' ? -15 : 0;
    const relevance = groups.reduce(
      (score, group) =>
        score +
        (group.some((term) => hasTerm(title, term))
          ? 20
          : group.some((term) => hasTerm(company, term))
            ? 12
            : 5),
      0,
    );
    // Title/department matches stay ahead of incidental body matches, even with a resume.
    const queryTier =
      !topicGroups.length ||
      topicGroups.every((group) => group.some((term) => hasTerm(title, term)))
        ? 0
        : topicGroups.every((group) => group.some((term) => hasTerm(tags, term)))
          ? 1
          : 2;
    results.push({
      ...job,
      duplicateIds: [job.id],
      duplicateUrls: [job.url],
      level,
      levelAdjustment,
      educationLevel,
      educationAdjustment,
      queryTier,
      ...(criteria.skills?.length
        ? {
            resumeMatch: scoreSkillIds(skillsForJob(job), criteria.skills),
          }
        : {}),
      rankPoints: relevance + levelAdjustment + educationAdjustment,
      reasons: [
        educationLevel === 'undergraduate'
          ? 'Undergraduate internship prioritized'
          : educationLevel === 'graduate'
            ? 'Graduate-focused internship ranked lower'
            : level === 'internship'
              ? 'Internship prioritized'
              : level === 'entry'
                ? 'Entry-level role'
                : 'Level not specified; check requirements',
        `Matches: ${tokens.join(', ')}`,
      ],
    });
    seen.set(key, results.at(-1));
  }
  return results.sort(
    (a, b) =>
      (a.level === 'internship' ? 0 : 1) - (b.level === 'internship' ? 0 : 1) ||
      educationPriority[a.educationLevel] - educationPriority[b.educationLevel] ||
      a.queryTier - b.queryTier ||
      (b.resumeMatch?.score || 0) - (a.resumeMatch?.score || 0) ||
      b.rankPoints - a.rankPoints ||
      (b.publishedAt || '').localeCompare(a.publishedAt || ''),
  );
}

export function createSearchService({
  sources = DEFAULT_SOURCES,
  fetchImpl = fetch,
  now = Date.now,
  coldWaitMs = 3000,
  hints = sourceHints,
} = {}) {
  const upstreamFetch = limitedFetch(fetchImpl);
  const enrichment = createPostingEnricher({ fetchImpl: upstreamFetch, now });
  const cache = new Map();
  const freshFor = 3600000;
  const maxAge = 86400000;
  let refreshing = null;
  // Fields of the latest search. Sources not yet downloaded that listed those
  // fields before go next; ties and unknown fields keep registry order.
  let wanted = [];
  const relevance = (source) =>
    wanted.reduce((score, token) => score + (hints[source.id]?.[token] || 0), 0);
  function next(queue) {
    let best = 0;
    for (let i = 1; i < queue.length; i++)
      if (relevance(queue[i]) > relevance(queue[best])) best = i;
    return queue.splice(best, 1)[0];
  }

  async function load(source) {
    const previous = cache.get(source.id);
    try {
      // Providers such as Lever are intermittently slow, so retry once right away.
      const result = await fetchSource(source, upstreamFetch).catch(() =>
        fetchSource(source, upstreamFetch),
      );
      let indexed = 0;
      for (const job of result.jobs) {
        prepare(job);
        if (isInternship(job.title, job.employmentType)) skillsForJob(job);
        // Yield between small batches so indexing does not monopolize HTTP work.
        if (++indexed % 25 === 0) await new Promise((resolve) => setImmediate(resolve));
      }
      cache.set(source.id, {
        ...result,
        status: 'ok',
        fetchedTime: now(),
        expires: now() + (source.refreshMs || freshFor),
        refreshFailed: false,
      });
    } catch {
      // A failed refresh must not discard a usable snapshot or reset its age.
      cache.set(source.id, {
        ...(previous || { jobs: [], status: 'unavailable', truncated: false, fetchedTime: null }),
        expires: now() + 60000,
        refreshFailed: true,
      });
    }
  }
  function refresh() {
    if (refreshing) return refreshing;
    const due = sources.filter(
      (source) => !cache.has(source.id) || cache.get(source.id).expires <= now(),
    );
    if (!due.length) return Promise.resolve();
    // Himalayas feeds queue in their own one-request lane, so they start now
    // instead of occupying the workers that read every other provider.
    const lane = due.filter((source) => source.type === 'himalayas');
    const pool = due.filter((source) => source.type !== 'himalayas');
    refreshing = Promise.all([
      (async () => {
        while (lane.length) await load(next(lane));
      })(),
      ...Array.from({ length: Math.min(15, pool.length) }, async () => {
        while (pool.length) await load(next(pool));
      }),
    ]).finally(() => {
      refreshing = null;
    });
    return refreshing;
  }
  function snapshot(source) {
    const entry = cache.get(source.id);
    const usable = entry?.status === 'ok' && now() - entry.fetchedTime < maxAge;
    return {
      jobs: usable ? entry.jobs : [],
      id: source.id,
      label: source.label,
      status: usable ? 'ok' : entry ? 'unavailable' : 'loading',
      fetchedAt: entry?.fetchedTime != null ? new Date(entry.fetchedTime).toISOString() : '',
      truncated: entry?.truncated || false,
      stale: usable && now() - entry.fetchedTime >= (source.refreshMs || freshFor),
      refreshFailed: entry?.refreshFailed || false,
    };
  }
  async function search(criteria) {
    wanted = queryTokens(criteria.query).filter((token) => fieldTokens.has(token));
    const pending = refresh();
    // A cold cache waits briefly so fast feeds can answer; the page re-searches
    // while refreshing, so slower feeds join later results.
    if (!sources.some((source) => snapshot(source).status === 'ok'))
      await Promise.race([pending, delay(coldWaitMs)]);
    const loaded = sources.map(snapshot);
    const jobs = rankJobs(
      loaded.flatMap((source) => source.jobs.map(enrichment.resolve)),
      criteria,
      now(),
    );
    void enrichment.warm(jobs.slice(0, 100));
    const visible = jobs.slice(0, 100).map(enrichment.apply);
    return {
      jobs: visible,
      total: jobs.length,
      searchedAt: new Date(now()).toISOString(),
      refreshing: Boolean(refreshing),
      enriching: visible.some((job) => job.detailsState === 'pending'),
      sources: loaded.map(({ jobs, ...source }) => ({ ...source, count: jobs.length })),
      ranking:
        'Internships first; undergraduate eligibility ahead of unspecified, then graduate-focused internships. Entry-level +10; unspecified neutral; experienced roles excluded.',
    };
  }
  search.warm = refresh;
  return search;
}
