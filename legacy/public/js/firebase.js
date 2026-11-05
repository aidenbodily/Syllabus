import { initializeApp } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";
import { getFirestore, collection, doc, getDocs, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyDeY1kwEcWSwzOaYRw7rfEZb5XFkno9r5U",
  authDomain: "syllabus-project-4318c.firebaseapp.com",
  projectId: "syllabus-project-4318c",
  storageBucket: "syllabus-project-4318c.firebasestorage.app",
  messagingSenderId: "385415630826",
  appId: "1:385415630826:web:19ead5d70411d70107ec93",
  measurementId: "G-C04N9M7EJ6"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export const signIn = () => signInWithPopup(auth, new GoogleAuthProvider());
export const watchUser = (callback) => onAuthStateChanged(auth, callback);

const resumes = () => collection(db, "users", auth.currentUser.uid, "resumes");

export async function getAllDocuments() {
  const snap = await getDocs(resumes());
  return snap.docs.map((d) => d.data());
}

export async function uploadDocument(item) {
  const { file, ...meta } = item;
  const path = `users/${auth.currentUser.uid}/resumes/${item.id}`;
  const fileRef = ref(storage, path);
  await uploadBytes(fileRef, file, { contentType: file.type });
  meta.storagePath = path;
  meta.url = await getDownloadURL(fileRef);
  await setDoc(doc(resumes(), item.id), meta);
  return meta;
}

export async function saveDocument(item) {
  const { file, ...meta } = item;
  await setDoc(doc(resumes(), item.id), meta);
  return item;
}

export async function deleteDocument(item) {
  await deleteObject(ref(storage, item.storagePath));
  await deleteDoc(doc(resumes(), item.id));
}
