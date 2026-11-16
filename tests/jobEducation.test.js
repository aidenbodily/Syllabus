import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyEducation } from '../server/jobs/education.js';
import { rankJobs } from '../server/jobs/search.js';

test('undergraduate eligibility includes mixed bachelor/master/PhD enrollment paths', () => {
  assert.equal(classifyEducation('Undergraduate Design Intern', ''), 'undergraduate');
  assert.equal(
    classifyEducation(
      'Engineering Intern',
      'Currently pursuing a bachelor’s degree in engineering.',
    ),
    'undergraduate',
  );
  assert.equal(
    classifyEducation(
      'Research Intern',
      'Must be enrolled in a BS, MS, or PhD program in biology.',
    ),
    'undergraduate',
  );
  assert.equal(
    classifyEducation(
      'Software Intern',
      'Currently enrolled in a B.S. or M.S. degree program. PhD preferred.',
    ),
    'undergraduate',
  );
});

test('explicit graduate internships rank lower but general PhD mentions do not', () => {
  assert.equal(
    classifyEducation('PhD Research Intern', 'Work with a team of engineers.'),
    'graduate',
  );
  assert.equal(classifyEducation('Master’s Data Science Intern', ''), 'graduate');
  assert.equal(classifyEducation('MBA Marketing Intern', ''), 'graduate');
  assert.equal(
    classifyEducation('Research Intern', 'Applicants must be pursuing a PhD in chemistry.'),
    'graduate',
  );
  assert.equal(
    classifyEducation('Research Intern', 'Currently enrolled in a master’s degree program.'),
    'graduate',
  );
  assert.equal(
    classifyEducation('Design Intern', 'Work with PhD researchers and mentors.'),
    'unspecified',
  );
  assert.equal(classifyEducation('Research Intern', 'PhD preferred.'), 'unspecified');
  assert.equal(
    classifyEducation('Research Intern', 'Applicants who are PhD students are preferred.'),
    'unspecified',
  );
  assert.equal(
    classifyEducation(
      'Research Intern',
      'Preferred qualifications: currently enrolled in a PhD program.',
    ),
    'unspecified',
  );
  assert.equal(
    classifyEducation('Software Intern', 'We employ graduates and PhDs across the company.'),
    'unspecified',
  );
  assert.equal(classifyEducation('Scrum Master Intern', ''), 'unspecified');
  assert.equal(classifyEducation('Research Intern', 'No PhD required.'), 'unspecified');
  assert.equal(
    classifyEducation('Research Intern', 'Candidates must be pursuing a graduate degree.'),
    'graduate',
  );
  assert.equal(
    classifyEducation(
      'Research Intern',
      'Must hold a bachelor’s degree and currently be pursuing a PhD.',
    ),
    'graduate',
  );
  assert.equal(
    classifyEducation('Research Intern', 'Currently pursuing a bachelors degree.'),
    'undergraduate',
  );
});

test('unknown degree levels stay neutral and graduate-only restrictions are respected', () => {
  assert.equal(classifyEducation('Software Intern', ''), 'unspecified');
  assert.equal(
    classifyEducation('Graduate Software Intern', 'Software development.'),
    'unspecified',
  );
  assert.equal(classifyEducation('Research Intern', 'A PhD is not required.'), 'unspecified');
  assert.equal(
    classifyEducation(
      'Research Intern',
      'Applicants must be PhD students. This role is not open to undergraduate students.',
    ),
    'graduate',
  );
});

test('undergrad internships sort ahead of unspecified and graduate internships regardless of keyword score', () => {
  const job = (id, title, description) => ({
    id,
    title,
    description,
    company: 'Example Employer',
    location: 'Austin, TX',
    url: `https://example.com/jobs/${id}`,
    tags: [],
  });
  const results = rankJobs(
    [
      job('phd', 'Software PhD Intern', 'Must be a PhD student.'),
      job('neutral', 'Software Intern', 'Education requirements not supplied.'),
      job(
        'undergrad',
        'Engineering Intern',
        'Software tools. Currently pursuing a bachelor’s degree.',
      ),
      job('mixed', 'Software Research Intern', 'Enrolled in a BS, MS, or PhD program.'),
    ],
    { query: 'software', region: 'us', level: 'internship' },
  );
  assert.deepEqual(
    results.map((job) => job.id),
    ['mixed', 'undergrad', 'neutral', 'phd'],
  );
  assert.deepEqual(
    results.map((job) => job.educationAdjustment),
    [15, 15, 0, -15],
  );
  assert.match(results[0].reasons[0], /Undergraduate/);
});
