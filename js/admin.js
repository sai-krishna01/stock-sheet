// js/admin.js

import { auth, db, storage } from "./firebase.js";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

import {
  collection,
  getDocs,
  setDoc,
  addDoc,
  doc,
  serverTimestamp,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

import {
  ref,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-storage.js";

import "./logout.js";

// ================================
// DOM
// ================================
const outletSelect = document.getElementById("outletSelect");
const billOutletSelect = document.getElementById("billOutletSelect");
const createUserBtn = document.getElementById("createUserBtn");
const uploadBillBtn = document.getElementById("uploadBillBtn");
const userEmail = document.getElementById("userEmail");
const userPassword = document.getElementById("userPassword");
const billFile = document.getElementById("billFile");
const msg = document.getElementById("msg");
const error = document.getElementById("error");

// ================================
// AUTH CHECK (ADMIN)
// ================================
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  const snap = await getDoc(doc(db, "users", user.uid));
  if (!snap.exists() || snap.data().role !== "admin") {
    alert("Access denied");
    window.location.href = "index.html";
    return;
  }

  loadOutlets();
});

// ================================
// LOAD OUTLETS
// ================================
async function loadOutlets() {
  outletSelect.innerHTML = `<option value="">Select Outlet</option>`;
  billOutletSelect.innerHTML = `<option value="">Select Outlet</option>`;

  const snapshot = await getDocs(collection(db, "outlets"));

  snapshot.forEach(o => {
    const opt1 = document.createElement("option");
    opt1.value = o.id;
    opt1.textContent = o.data().name;

    const opt2 = opt1.cloneNode(true);

    outletSelect.appendChild(opt1);
    billOutletSelect.appendChild(opt2);
  });
}

// ================================
// CREATE STAFF USER
// ================================
createUserBtn.addEventListener("click", async () => {
  msg.textContent = "";
  error.textContent = "";

  const email = userEmail.value.trim();
  const password = userPassword.value.trim();
  const outletId = outletSelect.value;

  if (!email || !password || !outletId) {
    error.textContent = "All fields required";
    return;
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);

    await setDoc(doc(db, "users", cred.user.uid), {
      email,
      role: "user",
      outletId,
      createdAt: serverTimestamp()
    });

    msg.textContent = "Staff user created successfully";
    userEmail.value = "";
    userPassword.value = "";

  } catch (err) {
    error.textContent = err.message;
  }
});

// ================================
// UPLOAD BILL (PDF OR EXCEL)
// ================================
uploadBillBtn.addEventListener("click", async () => {
  msg.textContent = "";
  error.textContent = "";

  const file = billFile.files[0];
  const outletId = billOutletSelect.value;

  if (!file || !outletId) {
    error.textContent = "Select outlet and file";
    return;
  }

  try {
    // Upload to storage
    const fileRef = ref(
      storage,
      `bills/${outletId}/${Date.now()}_${file.name}`
    );

    await uploadBytes(fileRef, file);
    const downloadURL = await getDownloadURL(fileRef);

    // Save metadata only (SAFE)
    await addDoc(collection(db, "bills"), {
      outletId,
      fileName: file.name,
      fileType: file.type,
      downloadURL,
      uploadedBy: auth.currentUser.uid,
      uploadedAt: serverTimestamp()
    });

    msg.textContent = "Bill uploaded successfully";
    billFile.value = "";

  } catch (err) {
    error.textContent = err.message;
  }
});
