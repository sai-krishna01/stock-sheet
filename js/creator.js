// js/creator.js

import { auth, db } from "./firebase.js";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

import {
  collection,
  addDoc,
  setDoc,
  doc,
  serverTimestamp,
  getDoc,
  getDocs,
  deleteDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

import "./logout.js";

// =====================
// DOM ELEMENTS
// =====================
const outletName = document.getElementById("outletName");
const outletLocation = document.getElementById("outletLocation");
const createOutletBtn = document.getElementById("createOutletBtn");

const adminEmail = document.getElementById("adminEmail");
const adminPassword = document.getElementById("adminPassword");
const createAdminBtn = document.getElementById("createAdminBtn");

const msg = document.getElementById("msg");
const error = document.getElementById("error");

const resetBtn = document.getElementById("resetSystemBtn");
const resetMsg = document.getElementById("resetMsg");
const resetError = document.getElementById("resetError");

// =====================
// ROUTE PROTECTION (CREATOR ONLY)
// =====================
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  const userDoc = await getDoc(doc(db, "users", user.uid));
  if (!userDoc.exists() || userDoc.data().role !== "creator") {
    alert("Access denied");
    window.location.href = "index.html";
  }
});

// =====================
// CREATE OUTLET
// =====================
createOutletBtn.addEventListener("click", async () => {
  msg.textContent = "";
  error.textContent = "";

  if (!outletName.value || !outletLocation.value) {
    error.textContent = "All outlet fields required";
    return;
  }

  try {
    await addDoc(collection(db, "outlets"), {
      name: outletName.value.trim(),
      location: outletLocation.value.trim(),
      initialized: false,
      createdAt: serverTimestamp()
    });

    msg.textContent = "Outlet created successfully";
    outletName.value = "";
    outletLocation.value = "";

  } catch (err) {
    error.textContent = err.message;
  }
});

// =====================
// CREATE ADMIN
// =====================
createAdminBtn.addEventListener("click", async () => {
  msg.textContent = "";
  error.textContent = "";

  try {
    const cred = await createUserWithEmailAndPassword(
      auth,
      adminEmail.value,
      adminPassword.value
    );

    await setDoc(doc(db, "users", cred.user.uid), {
      email: adminEmail.value,
      role: "admin",
      outletId: null,
      createdAt: serverTimestamp()
    });

    msg.textContent = "Admin created successfully";
    adminEmail.value = "";
    adminPassword.value = "";

  } catch (err) {
    error.textContent = err.message;
  }
});

// =====================
// RESET COMPLETE SYSTEM (FIXED)
// =====================
resetBtn.addEventListener("click", async () => {
  resetMsg.textContent = "";
  resetError.textContent = "";

  const confirm1 = confirm(
    "WARNING:\nThis will delete ALL stock, brands, bills and opening data.\n\nProceed?"
  );
  if (!confirm1) return;

  const confirm2 = confirm(
    "FINAL CONFIRMATION:\nThis action CANNOT be undone.\n\nAre you absolutely sure?"
  );
  if (!confirm2) return;

  try {
    // ✅ ONLY collections that actually exist now
    const collectionsToDelete = [
      "brandSizes",
      "openingStocks",
      "stocks",
      "bills"
    ];

    for (const col of collectionsToDelete) {
      const snap = await getDocs(collection(db, col));
      for (const d of snap.docs) {
        await deleteDoc(doc(db, col, d.id));
      }
    }

    // Reset outlet initialization
    const outletSnap = await getDocs(collection(db, "outlets"));
    for (const o of outletSnap.docs) {
      await updateDoc(doc(db, "outlets", o.id), {
        initialized: false
      });
    }

    resetMsg.textContent = "System reset completed successfully.";

  } catch (err) {
    resetError.textContent = err.message;
  }
});
