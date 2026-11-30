import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  runTransaction,
} from 'firebase/firestore';
import {
  getStorage,
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';

// These are the same public web-app identifiers already used by the HTML app.
// Access is enforced by the Firebase project's rules, not by hiding this config.
const app =
  getApps().find((item) => item.name === 'syllabus-react') ||
  initializeApp(
    {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDeY1kwEcWSwzOaYRw7rfEZb5XFkno9r5U',
      authDomain:
        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'syllabus-project-4318c.firebaseapp.com',
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'syllabus-project-4318c',
      storageBucket:
        import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
        'syllabus-project-4318c.firebasestorage.app',
      appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:385415630826:web:19ead5d70411d70107ec93',
    },
    'syllabus-react',
  );

const auth = getAuth(app);
const database = getFirestore(app);
const storage = getStorage(app);

export const watchUser = (callback, onError) => onAuthStateChanged(auth, callback, onError);
export const signIn = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logOut = () => signOut(auth);

function userCollection(uid, name) {
  if (!uid || uid !== auth.currentUser?.uid)
    throw new Error('Sign in again to access your workspace.');
  return collection(database, 'users', uid, name);
}

export async function listUserRecords(uid, name) {
  const snapshot = await getDocs(userCollection(uid, name));
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
}

export async function replaceUserRecords(uid, name, next, previous) {
  const records = userCollection(uid, name);
  const oldById = new Map(previous.map((item) => [item.id, item]));
  const nextById = new Map(next.map((item) => [item.id, item]));
  const writes = next.filter((item) => {
    const oldRecord = oldById.get(item.id);
    return !oldRecord || JSON.stringify(item) !== JSON.stringify(oldRecord);
  });
  const deletes = previous.filter((item) => !nextById.has(item.id));
  const changes = [...writes.map((item) => ({ type: 'set', item })), ...deletes.map((item) => ({ type: 'delete', item }))];

  if (!changes.length) return;

  await runTransaction(database, async (transaction) => {
    const snapshots = new Map();
    for (const change of changes) {
      const reference = doc(records, change.item.id);
      snapshots.set(change.item.id, await transaction.get(reference));
    }

    for (const change of changes) {
      const snapshot = snapshots.get(change.item.id);
      const expectedUpdatedAt = oldById.get(change.item.id)?.updatedAt || 0;
      const actualUpdatedAt = snapshot.exists() ? snapshot.data().updatedAt || 0 : 0;
      const isNewRecord = change.type === 'set' && !oldById.has(change.item.id);
      if ((isNewRecord && snapshot.exists()) || (!isNewRecord && actualUpdatedAt !== expectedUpdatedAt)) {
        const error = new Error('This record changed in another tab. Reload it before saving.');
        error.code = 'record-conflict';
        throw error;
      }
    }

    changes.forEach((change) => {
      const reference = doc(records, change.item.id);
      if (change.type === 'set') transaction.set(reference, change.item);
      else transaction.delete(reference);
    });
  });
}

function resumes(uid) {
  return userCollection(uid, 'resumes');
}

export async function listCloudResumes(uid) {
  const snapshot = await getDocs(resumes(uid));
  return snapshot.docs.map((item) => ({
    ...item.data(),
    id: item.id,
    tags: item.data().tags || [],
  }));
}

export async function uploadCloudResume(uid, item, onProgress) {
  const documents = resumes(uid);
  const { file, ...metadata } = item;
  const storagePath = `users/${uid}/resumes/${item.id}`;
  const fileRef = ref(storage, storagePath);
  const task = uploadBytesResumable(fileRef, file, { contentType: file.type });
  await new Promise((resolve, reject) =>
    task.on(
      'state_changed',
      (snapshot) => onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)),
      reject,
      resolve,
    ),
  );
  const saved = { ...metadata, storagePath, url: await getDownloadURL(fileRef) };
  // A failed metadata write should not leave a newly uploaded orphan behind.
  try {
    await setDoc(doc(documents, item.id), saved);
  } catch (error) {
    await deleteObject(fileRef).catch(() => {});
    throw error;
  }
  return saved;
}

export async function saveCloudResumes(uid, items) {
  const documents = resumes(uid);
  const batch = writeBatch(database);
  items.forEach((item) => batch.set(doc(documents, item.id), item));
  await batch.commit();
}

export async function deleteCloudResume(uid, item) {
  const documents = resumes(uid);
  try {
    await deleteObject(ref(storage, item.storagePath));
  } catch (error) {
    if (error.code !== 'storage/object-not-found') throw error;
  }
  await deleteDoc(doc(documents, item.id));
}
