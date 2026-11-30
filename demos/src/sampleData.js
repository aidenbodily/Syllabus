// Fictional people, employers, and roles. Deadlines are relative to today so
// the overview always has something due soon.
function inDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
const created = (daysAgo) => Date.now() - daysAgo * 86400000;

export const sampleUser = {
  uid: 'demo-user',
  displayName: 'Rowan Morgan',
  email: 'rowan.morgan@example.com',
};

export const sampleApplications = [
  {
    id: 'cedar',
    company: 'Cedar Robotics',
    role: 'Software engineering intern',
    status: 'Interviewing',
    deadline: inDays(1),
    location: 'Boise, ID',
    link: 'https://example.com/cedar-robotics',
    notes: 'Technical interview on Thursday. Review the team’s robotics projects.',
    interviewAt: `${inDays(3)}T10:30`,
    interviewDuration: 60,
    interviewLocation: 'Video call',
    interviewNotes: 'Prepare questions about the robotics team.',
    createdAt: created(2),
  },
  {
    id: 'juniper',
    company: 'Juniper Studio',
    role: 'Frontend development intern',
    status: 'Applied',
    deadline: inDays(2),
    location: 'Remote',
    link: '',
    notes: 'Application submitted. Portfolio and frontend resume attached.',
    createdAt: created(4),
  },
  {
    id: 'northline',
    company: 'Northline Labs',
    role: 'Product engineering intern',
    status: 'Saved',
    deadline: inDays(5),
    location: 'Salt Lake City, UT',
    link: '',
    notes: 'Tailor the project experience section before applying.',
    createdAt: created(1),
  },
  {
    id: 'maple',
    company: 'Maple Data',
    role: 'Data engineering intern',
    status: 'Saved',
    deadline: inDays(7),
    location: 'Remote',
    link: '',
    notes: 'Prepare a short answer about working with messy datasets.',
    createdAt: created(6),
  },
  {
    id: 'bridgepoint',
    company: 'Bridgepoint Design',
    role: 'UI engineering intern',
    status: 'Applied',
    deadline: '',
    location: 'Denver, CO',
    link: '',
    notes: 'Check the application portal for an update next week.',
    createdAt: created(9),
  },
  {
    id: 'orbit',
    company: 'Orbit Research',
    role: 'Research engineering intern',
    status: 'Interviewing',
    deadline: inDays(9),
    location: 'Remote',
    link: '',
    notes: 'Prepare questions about the research team’s development process.',
    interviewAt: `${inDays(9)}T14:00`,
    interviewDuration: 45,
    interviewLocation: 'Research lab video call',
    interviewNotes: 'Review recent publications.',
    createdAt: created(12),
  },
  {
    id: 'fieldwork',
    company: 'Fieldwork Collective',
    role: 'Web development intern',
    status: 'Offer',
    deadline: inDays(12),
    location: 'Portland, OR',
    link: '',
    notes: 'Review the offer details and discuss a start date.',
    createdAt: created(20),
  },
  {
    id: 'clearwater',
    company: 'Clearwater Systems',
    role: 'Software development intern',
    status: 'Rejected',
    deadline: '',
    location: 'Remote',
    link: '',
    notes: 'Keep the feedback for the next application.',
    createdAt: created(25),
  },
];

export const sampleAnswers = [
  {
    id: 'about',
    question: 'Tell us about yourself.',
    category: 'About me',
    answer:
      'I’m a computer science student who enjoys turning a complicated problem into something useful. My recent projects include a shared application tracker and a small tool for organizing coursework. I’m looking for an internship where I can contribute, ask good questions, and learn how a team ships reliable software.',
    createdAt: created(3),
  },
  {
    id: 'team',
    question: 'Describe a time you worked through a challenge with a team.',
    category: 'Behavioral',
    answer:
      'On a student project, we had different levels of experience with the frontend. We agreed on small components, documented the data each component needed, and reviewed changes together. That helped us share the work and catch problems early.',
    createdAt: created(5),
  },
  {
    id: 'project',
    question: 'Which project are you most proud of?',
    category: 'Experience',
    answer:
      'I helped build a tool that keeps applications, deadlines, and reusable answers in one workspace. I learned how much clear naming, accessible forms, and thoughtful error handling matter to the person using a product.',
    createdAt: created(8),
  },
];

export const sampleTemplates = [
  {
    id: 'demo-follow-up',
    name: 'Application follow-up',
    type: 'Follow-up',
    subject: 'Following up on {{role}} at {{company}}',
    body: 'Hello,\n\nI wanted to follow up on my application for the {{role}} position at {{company}}. I remain very interested in the opportunity.\n\nThank you,\nRowan',
    createdAt: created(4),
    updatedAt: created(1),
  },
  {
    id: 'demo-thanks',
    name: 'Interview thank-you',
    type: 'Interview thank-you',
    subject: 'Thank you for discussing {{role}}',
    body: 'Hello,\n\nThank you for taking the time to speak with me about the {{role}} position at {{company}}. I enjoyed learning more about the team.\n\nBest,\nRowan',
    createdAt: created(3),
    updatedAt: created(1),
  },
];

// Sample resumes have no file, so only uploads made in the demo can be opened.
export const sampleResumes = [
  {
    id: 'frontend',
    name: 'Rowan_Morgan_Frontend.pdf',
    type: 'PDF',
    size: 188416,
    tags: ['Frontend', 'React'],
    isDefault: true,
    uploadedAt: created(6),
  },
  {
    id: 'general',
    name: 'Rowan_Morgan_General.pdf',
    type: 'PDF',
    size: 180224,
    tags: ['General'],
    isDefault: false,
    uploadedAt: created(9),
  },
];
