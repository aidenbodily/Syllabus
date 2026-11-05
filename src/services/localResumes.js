let connection;

function openDatabase() {
  if (!connection)
    connection = new Promise((resolve, reject) => {
      const request = indexedDB.open('syllabus-react-resumes', 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore('resumes', { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        connection = null;
        reject(request.error);
      };
      request.onblocked = () => {
        connection = null;
        reject(new Error('Close other Syllabus tabs and retry.'));
      };
    });
  return connection;
}

// IndexedDB stores real File objects, unlike localStorage. Resolve only after
// commit so a failed disk write never appears to be a successful upload.
async function transact(mode, operation) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('resumes', mode);
    const request = operation(transaction.objectStore('resumes'));
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error || new Error('Could not save the resume.'));
  });
}

export const listLocalResumes = () => transact('readonly', (store) => store.getAll());
export const putLocalResume = (item) => transact('readwrite', (store) => store.put(item));
export const deleteLocalResume = (id) => transact('readwrite', (store) => store.delete(id));
export const saveLocalResumes = (items) =>
  transact('readwrite', (store) => {
    items.forEach((item) => store.put(item));
  });
