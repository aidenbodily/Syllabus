export async function mockFirebase(page, modulePattern = '**/src/services/firebase.js*') {
  await page.route('**/api/jobs/warm', (route) =>
    route.fulfill({ status: 202, json: { status: 'accepted' } }),
  );
  await page.route('**/mock-resume.pdf', (route) =>
    route.fulfill({ contentType: 'application/pdf', body: '%PDF-1.4\nSynthetic resume\n%%EOF' }),
  );
  await page.route(modulePattern, (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
    const uid = 'test-user';
    let watcher;
    let applications = JSON.parse(localStorage.getItem('mock-applications') || '[]');
    let answers = JSON.parse(localStorage.getItem('mock-answers') || '[]');
    let resumes = JSON.parse(localStorage.getItem('mock-resumes') || '[]');
    const persist = () => {
      localStorage.setItem('mock-applications', JSON.stringify(applications));
      localStorage.setItem('mock-answers', JSON.stringify(answers));
      localStorage.setItem('mock-resumes', JSON.stringify(resumes));
    };
    export const watchUser = (callback) => { watcher = callback; callback({ uid, email: 'test@example.com' }); return () => {}; };
    export const signIn = async () => watcher?.({ uid, email: 'test@example.com' });
    export const logOut = async () => watcher?.(null);
    export const listUserRecords = async (_, name) => {
      const code = localStorage.getItem('mock-records-error');
      if (code && name === 'applications') throw Object.assign(new Error('Synthetic cloud error'), { code });
      return name === 'applications' ? applications : answers;
    };
    export const replaceUserRecords = async (_, name, next) => {
      if (localStorage.getItem('mock-record-conflict') === 'yes') {
        throw Object.assign(new Error('This record changed in another tab. Reload it before saving.'), { code: 'record-conflict' });
      }
      if (name === 'applications') applications = next; else answers = next; persist();
    };
    export const listCloudResumes = async () => resumes;
    export const saveCloudResumes = async (_, next) => { resumes = next; persist(); };
    export const deleteCloudResume = async (_, item) => { resumes = resumes.filter((record) => record.id !== item.id); persist(); };
    export const uploadCloudResume = async (_, item, progress) => { progress(100); const { file, ...metadata } = item; resumes.push({ ...metadata, url: new URL('/mock-resume.pdf', location.origin).href, storagePath: 'mock/' + item.id }); persist(); return resumes.at(-1); };
  `,
    }),
  );
}
