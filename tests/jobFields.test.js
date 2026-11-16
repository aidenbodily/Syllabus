import assert from 'node:assert/strict';
import test from 'node:test';
import { extractSkills, scoreSkills } from '../shared/jobMatch.js';
import { rankJobs, parseSearchParams } from '../server/jobs/search.js';
import { classifyEducation } from '../server/jobs/education.js';

const job = (id, title, description = '', tags = []) => ({
  id,
  title,
  description,
  tags,
  company: 'Example Organization',
  location: 'Chicago, IL',
  url: `https://example.test/jobs/${id}`,
  employmentType: 'Internship',
});
const search = (jobs, query, skills = []) =>
  rankJobs(jobs, { query, skills, region: 'us', level: 'internship' });

test('non-STEM and health queries recognize common field names without requiring technical skills', () => {
  const cases = [
    ['HR internships', 'Talent Acquisition Intern'],
    ['human resources', 'People Operations Intern'],
    ['PR', 'Public Relations Intern'],
    ['public relations', 'PR Intern'],
    ['communications', 'Communication Intern'],
    ['journalism', 'Newsroom Intern'],
    ['education', 'Teaching Intern'],
    ['social work', 'Social Services Intern'],
    ['graphic design', 'Visual Design Intern'],
    ['accounting', 'Bookkeeping Intern'],
    ['healthcare', 'Patient Access Intern'],
    ['medical', 'Clinical Intern'],
    ['public health', 'Population Health Intern'],
    ['psychology', 'Behavioral Health Intern'],
    ['nutrition', 'Dietetics Intern'],
    ['fitness', 'Sports Science Intern'],
    ['kinesiology', 'Exercise Science Intern'],
    ['hospitality', 'Guest Services Intern'],
  ];
  for (const [query, title] of cases) {
    const results = search([job('match', title)], query);
    assert.equal(results.length, 1, `${query} should find ${title}`);
    assert.equal(results[0].level, 'internship');
  }
});

test('health, fitness and education results require role or department evidence, not benefits or qualifications boilerplate', () => {
  const unrelated = job(
    'unrelated',
    'Software Engineering Intern',
    'Build software. Benefits: medical, health insurance, wellness and fitness memberships. Education: currently pursuing a bachelor’s degree.',
  );
  for (const query of ['health', 'medical', 'fitness', 'wellness', 'education'])
    assert.equal(search([unrelated], query).length, 0, query);
  assert.equal(
    search(
      [job('tagged', 'Summer Intern', 'Plan community outreach.', ['Public Health'])],
      'public health',
    ).length,
    1,
  );
  const nursing = job('nursing', 'Nursing Intern', 'Support supervised patient care.');
  assert.equal(search([nursing], 'nursing').length, 1);
  // Personal skill overlap cannot widen the topic's candidate pool.
  assert.equal(search([unrelated, nursing], 'health', ['python'])[0].id, 'nursing');
});

test('concrete skills cover creative, business, education, social service and health resumes', () => {
  const examples = [
    [
      'Copyediting, grant writing, Adobe InDesign and Adobe Premiere Pro.',
      ['copyediting', 'grantwriting', 'indesign', 'premiere'],
    ],
    [
      'Lesson planning, classroom management, instructional design and Canvas LMS.',
      ['lessonplanning', 'classroommanagement', 'instructionaldesign', 'canvaslms'],
    ],
    [
      'Case management, motivational interviewing and trauma-informed care.',
      ['casemanagement', 'motivationalinterviewing', 'traumainformedcare'],
    ],
    [
      'Bookkeeping, accounts payable, HubSpot and social media management.',
      ['bookkeeping', 'accountspayable', 'hubspot', 'socialmediamanagement'],
    ],
    [
      'CPR, First Aid, medical terminology, HIPAA and patient education.',
      ['cpr', 'firstaid', 'medicalterminology', 'hipaa', 'patienteducation'],
    ],
    [
      'Exercise physiology, exercise prescription, nutrition assessment and strength and conditioning.',
      ['exercisephysiology', 'exerciseprescription', 'nutritionassessment', 'strengthconditioning'],
    ],
  ];
  for (const [text, ids] of examples) {
    const skills = extractSkills(text);
    for (const id of ids) assert.ok(skills.includes(id), `${id} missing`);
    assert.deepEqual(
      parseSearchParams(new URLSearchParams({ query: 'internship', skills: ids.join(',') })).skills,
      ids,
    );
  }
  const match = scoreSkills('CPR and patient education. Medical terminology required.', [
    'cpr',
    'patienteducation',
  ]);
  assert.equal(match.matched.length, 2);
  assert.deepEqual(match.missing, ['Medical terminology']);
  assert.equal(
    extractSkills(
      'Internal systems; canvas bag; health insurance; aid@example.test https://example.test/hipaa',
    ).includes('hipaa'),
    false,
  );
  assert.equal(extractSkills('Canvas bag and canvas painting.').includes('canvaslms'), false);
});

test('professional healthcare and law programs rank below undergraduate healthcare placements', () => {
  for (const [title, description] of [
    ['Clinical Intern', 'Must be enrolled in an MD or DO program.'],
    ['Legal Intern', 'Applicants must be enrolled in law school pursuing a Juris Doctor.'],
    ['Pharmacy Intern', 'Required: currently pursuing a PharmD degree.'],
    ['Medical Resident Intern', 'Medical residency training.'],
  ])
    assert.equal(classifyEducation(title, description), 'graduate', title);
  assert.equal(
    classifyEducation(
      'Public Health Intern',
      'Pursuing or recently completed a bachelor’s degree in public health.',
    ),
    'undergraduate',
  );
  assert.equal(
    classifyEducation('Undergraduate Public Health Intern', 'Work with MD and JD colleagues.'),
    'undergraduate',
  );
  assert.equal(
    classifyEducation(
      'Clinical Intern',
      'No MD required. Currently pursuing a bachelor’s degree in public health.',
    ),
    'undergraduate',
  );
  const ranked = search(
    [
      job('clinical', 'Clinical Intern', 'Must be enrolled in an MD program.'),
      job(
        'undergrad',
        'Patient Access Undergraduate Intern',
        'Currently pursuing a bachelor’s degree.',
      ),
    ],
    'health',
  );
  assert.deepEqual(
    ranked.map((item) => item.id),
    ['undergrad', 'clinical'],
  );
});

test('US state-prefix employer locations remain searchable without admitting workplace-mode labels', async () => {
  const { isUSLocation } = await import('../server/jobs/location.js');
  assert.equal(isUSLocation({ location: 'MN-Mankato; WI-Sun Prairie' }), true);
  assert.equal(isUSLocation({ location: 'IL: Chicago' }), true);
  assert.equal(isUSLocation({ location: 'IN-Office' }), false);
  assert.equal(isUSLocation({ location: 'IN-Person' }), false);
  assert.equal(isUSLocation({ location: 'Paris, France' }), false);
  const results = search(
    [{ ...job('education', 'Intern Events & Education'), location: 'MN-Mankato; WI-Sun Prairie' }],
    'education',
  );
  assert.equal(results.length, 1);
});

test('major searches include related roles with explicit field requirements, not unrelated company text', () => {
  for (const [query, title, description] of [
    [
      'nutrition',
      'Population Health and Wellness Intern',
      'Currently pursuing a bachelor’s degree in Nutrition. Support community health initiatives.',
    ],
    [
      'journalism',
      'Communications Intern',
      'Currently pursuing a bachelor’s degree in Journalism or Communications.',
    ],
    [
      'social work',
      'Community Health Intern',
      'Currently pursuing a bachelor’s degree in Social Work.',
    ],
  ]) {
    assert.equal(search([job('relevant', title, description)], query).length, 1, query);
    assert.equal(
      search([job('unrelated', 'Software Engineering Intern', description)], query).length,
      0,
      query,
    );
  }
});

test('department and public job-category metadata keep generic student roles discoverable across majors', async () => {
  const { normalizeJobs } = await import('../server/jobs/sources.js');
  const lever = normalizeJobs(
    { id: 'lever:example', type: 'lever', company: 'Example Organization', label: 'Example' },
    [
      {
        id: 'lever',
        text: 'Summer Intern',
        hostedUrl: 'https://example.test/lever',
        descriptionPlain: 'Support the hiring team.',
        categories: {
          location: 'Chicago, IL',
          commitment: 'Internship',
          department: 'Human Resources',
          team: 'Talent Acquisition',
        },
      },
    ],
  );
  assert.equal(search(lever, 'HR').length, 1);
  const ashby = normalizeJobs(
    { id: 'ashby:example', type: 'ashby', company: 'Example Organization', label: 'Example' },
    {
      jobs: [
        {
          id: 'ashby',
          title: 'Summer Intern',
          jobUrl: 'https://example.test/ashby',
          location: 'Chicago, IL',
          employmentType: 'Intern',
          department: 'Education',
          team: 'Curriculum',
          descriptionPlain: 'Develop lesson plans.',
        },
      ],
    },
  );
  assert.equal(search(ashby, 'education').length, 1);
  const nyc = normalizeJobs({ id: 'nyc:students', type: 'nyc', label: 'Example public dataset' }, [
    {
      job_id: '123',
      posting_type: 'External',
      agency: 'Example City Agency',
      business_title: 'College Aide',
      career_level: 'Student',
      job_category: 'Social Services, Health',
      job_description: 'Assist community programs.',
      work_location: 'Chicago, IL',
    },
  ]);
  for (const query of ['health', 'social work'])
    assert.equal(rankJobs(nyc, { query, region: 'us', level: 'student' }).length, 1, query);
});

test('optional or explicitly unnecessary professional degrees do not lower internship priority', () => {
  for (const description of [
    'No MD degree required.',
    'Juris Doctor not required.',
    'PharmD preferred.',
    'No law school required.',
  ])
    assert.equal(
      classifyEducation('Health Policy Intern', description),
      'unspecified',
      description,
    );
});

test('majors outside STEM find roles named by their usual job titles or departments', () => {
  const cases = [
    ['marketing', 'Brand Intern'],
    ['sales', 'Business Development Intern'],
    ['business', 'Operations Intern'],
    ['finance', 'Investment Banking Intern'],
    ['economics', 'Economic Consulting Intern'],
    ['pre-law', 'Paralegal Intern'],
    ['law', 'Legal Intern'],
    ['political science', 'Legislative Intern'],
    ['politics', 'Campaign Intern'],
    ['international relations', 'Foreign Policy Intern'],
    ['government', 'Public Affairs Intern'],
    ['nonprofit', 'Fundraising Intern'],
    ['english', 'Editorial Intern'],
    ['writing', 'Copywriter Intern'],
    ['history', 'Archives Intern'],
    ['art history', 'Curatorial Intern'],
    ['fine arts', 'Gallery Intern'],
    ['music', 'Concert Touring Intern'],
    ['film', 'Video Production Intern'],
    ['performing arts', 'Stage Management Intern'],
    ['media', 'Podcast Intern'],
    ['fashion', 'Merchandising Intern'],
    ['sociology', 'Social Impact Intern'],
    ['anthropology', 'User Research Intern'],
    ['criminal justice', 'Public Safety Intern'],
    ['environmental science', 'Conservation Intern'],
    ['agriculture', 'Agronomy Intern'],
    ['supply chain management', 'Procurement Intern'],
    ['real estate', 'Property Management Intern'],
    ['sports management', 'Athletics Intern'],
    ['event planning', 'Conference Intern'],
    ['linguistics', 'Localization Intern'],
    ['urban planning', 'Transportation Planning Intern'],
    ['early childhood education', 'Preschool Intern'],
    ['recreation', 'Aquatics Intern'],
  ];
  for (const [query, title] of cases)
    assert.equal(search([job('match', title)], query).length, 1, `${query} should find ${title}`);
  assert.equal(
    search([job('tagged', 'Summer Intern', 'Support the team.', ['Marketing'])], 'marketing')
      .length,
    1,
  );
});

test('major names in boilerplate do not turn technical roles into field matches', () => {
  const unrelated = job(
    'unrelated',
    'Software Engineering Intern',
    'Share your work history. Comply with applicable law. Partner with marketing, sales and finance. Join our sports league and art club. Fluent English required.',
  );
  for (const query of [
    'history',
    'law',
    'marketing',
    'sales',
    'finance',
    'sports',
    'art',
    'english',
    'political science',
  ])
    assert.equal(search([unrelated], query).length, 0, query);
});

test('common and niche majors map to the roles those graduates usually fill', () => {
  const cases = [
    ['nursing', 'Nurse Extern'],
    ['psychology', 'Behavior Technician Intern'],
    ['counseling', 'Crisis Line Intern'],
    ['speech pathology', 'Speech-Language Intern'],
    ['communication disorders', 'Audiology Intern'],
    ['pre-physical therapy', 'Rehabilitation Aide Intern'],
    ['occupational therapy', 'Therapy Aide Intern'],
    ['pharmacy', 'Pharmacy Intern'],
    ['dental hygiene', 'Dental Office Intern'],
    ['radiologic technology', 'Imaging Intern'],
    ['respiratory therapy', 'Respiratory Care Intern'],
    ['medical laboratory science', 'Phlebotomy Intern'],
    ['health administration', 'Revenue Cycle Intern'],
    ['health sciences', 'Patient Experience Intern'],
    ['exercise science', 'Kinesiology Intern'],
    ['social work', 'Housing Intern'],
    ['criminology', 'Victim Services Intern'],
    ['insurance', 'Underwriting Intern'],
    ['actuarial science', 'Actuarial Intern'],
    ['information systems', 'IT Intern'],
    ['entrepreneurship', 'Startup Operations Intern'],
    ['international business', 'Trade Compliance Intern'],
    ['public administration', 'Municipal Intern'],
    ['nonprofit management', 'Fundraising Intern'],
    ['hospitality management', 'Resort Operations Intern'],
    ['liberal arts', 'Communications Intern'],
    ['philosophy', 'Ethics Intern'],
    ['classics', 'Editorial Intern'],
    ['gender studies', 'Diversity, Equity and Inclusion Intern'],
    ['religious studies', 'Ministry Intern'],
    ['american sign language', 'Interpreter Intern'],
    ['geography', 'GIS Intern'],
    ['music business', 'Touring Intern'],
    ['audio engineering', 'Podcast Intern'],
    ['photography', 'Photo Intern'],
    ['dance', 'Choreography Intern'],
    ['interior design', 'Interiors Intern'],
    ['special education', 'Teacher Intern'],
    ['family studies', 'Child Life Intern'],
    ['animal science', 'Veterinary Intern'],
    ['food science', 'Food Safety Intern'],
    ['forestry', 'Natural Resources Intern'],
    ['marine biology', 'Aquarium Intern'],
    ['geology', 'Geotechnical Intern'],
    ['emergency management', 'Disaster Preparedness Intern'],
    ['culinary arts', 'Kitchen Intern'],
  ];
  for (const [query, title] of cases)
    assert.equal(search([job('match', title)], query).length, 1, `${query} should find ${title}`);
});

test('major mappings ignore benefits text and technical titles that share a word', () => {
  const software = job(
    'software',
    'Software Engineering Intern',
    'Health insurance, dental and vision. Our philosophy: ship fast. Liberal arts welcome.',
  );
  for (const query of ['insurance', 'dental hygiene', 'philosophy', 'liberal arts'])
    assert.equal(search([software], query).length, 0, query);
  for (const [query, title] of [
    ['education', 'Machine Learning Intern'],
    ['history', 'Research Scientist Intern'],
    ['biology', 'Research Engineer Intern'],
    ['fashion design', 'UX Design Intern'],
    ['interior design', 'Product Design Intern'],
    ['geology', 'Data Mining Intern'],
    ['music business', 'Talent Acquisition Intern'],
  ])
    assert.equal(search([job('tech', title)], query).length, 0, `${query} vs ${title}`);
});
