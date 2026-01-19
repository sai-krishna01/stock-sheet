import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

import {
  collection,
  getDocs,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

import "./logout.js";

const userSelect = document.getElementById("userSelect");
const msg = document.getElementById("msg");
const impersonateBtn = document.getElementById("impersonateBtn");

// AUTH CHECK
onAuthStateChanged(auth, async (user) => {
  if (!user) return location.href = "index.html";

  const snap = await getDoc(doc(db, "users", user.uid));
  if (snap.data().role !== "creator") {
    alert("Access denied");
    return location.href = "index.html";
  }

  const usersSnap = await getDocs(collection(db, "users"));
  usersSnap.forEach(u => {
    const d = u.data();
    userSelect.add(
      new Option(`${d.email} (${d.role})`, u.id)
    );
  });
});

// IMPERSONATE
impersonateBtn.onclick = () => {
  const uid = userSelect.value;
  if (!uid) return;

  sessionStorage.setItem("impersonateUid", uid);
  sessionStorage.setItem("impersonateBy", "creator");

  msg.textContent = "Impersonation started";

  // redirect based on role
  window.location.href = "router.html";
};
