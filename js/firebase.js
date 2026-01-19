// js/firebase.js

import { initializeApp } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";

import { getAuth } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

import { getFirestore } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

import { getStorage } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-storage.js";

// 🔥 YOUR FIREBASE CONFIG
// (Replace values ONLY if project changes)
const firebaseConfig = {
  apiKey: "AIzaSyAFiQuP6FwZhiKKH-AxhuzEcBeuRPDJaVk",
  authDomain: "liquor-stock-app.firebaseapp.com",
  projectId: "liquor-stock-app",
  storageBucket: "liquor-stock-app.appspot.com",
  messagingSenderId: "484906764295",
  appId: "1:484906764295:web:f59b78a3888d5a0aaac2a2"
};

// 🚀 INITIALIZE FIREBASE (ONLY ONCE)
const app = initializeApp(firebaseConfig);

// 🔐 AUTH
export const auth = getAuth(app);

// 🗄️ FIRESTORE DATABASE
export const db = getFirestore(app);

// 📦 STORAGE (PDF, Bills, Files)
export const storage = getStorage(app);
