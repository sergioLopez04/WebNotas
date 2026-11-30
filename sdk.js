// Firebase Authentication, Firestore y Analytics para el tablero.
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-analytics.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDfmA9EQBS3pR-WqezGVfuv9e8ZXKc6EHk",
  authDomain: "webapp-43582.firebaseapp.com",
  projectId: "webapp-43582",
  storageBucket: "webapp-43582.firebasestorage.app",
  messagingSenderId: "532215553969",
  appId: "1:532215553969:web:fe4e044239d08df3af6790",
  measurementId: "G-RW09SK0TF6"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
isSupported().then((supported) => { if (supported) getAnalytics(app); }).catch(() => {});
