import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB9v1g19myYTx5MWkdqEYq4-AnCMSdu34g",
  authDomain: "chek-on.firebaseapp.com",
  projectId: "chek-on",
  storageBucket: "chek-on.firebasestorage.app",
  messagingSenderId: "1056153182857",
  appId: "1:1056153182857:web:69c5aa3754466cbb8ddc58",
  measurementId: "G-8QCBF1HFCQ",
};

// Initialize Firebase (safeguard against multiple initializations during SSR / hot-reloads)
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

export default app;
