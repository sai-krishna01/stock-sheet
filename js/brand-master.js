// js/brand-master.js

import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs,
  serverTimestamp,
  doc,
  getDoc,
  query,
  where
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

import "./logout.js";

// ======================
// DOM ELEMENTS
// ======================
const brandName = document.getElementById("brandName");
const sizeML = document.getElementById("sizeML");
const bpc = document.getElementById("bpc");
const mrp = document.getElementById("mrp");
const discount = document.getElementById("discount");
const addBrandBtn = document.getElementById("addBrandBtn");
const msg = document.getElementById("msg");
const error = document.getElementById("error");
const brandTable = document.getElementById("brandTable");

// ======================
// AUTH + ADMIN CHECK
// ======================
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  const userSnap = await getDoc(doc(db, "users", user.uid));
  if (!userSnap.exists() || userSnap.data().role !== "admin") {
    alert("Access denied");
    window.location.href = "index.html";
    return;
  }

  loadBrands();
});

// ======================
// PT LOGIC (YOUR RULES)
// ======================
function getPT(size) {
  if (size === 750) return "Q";
  if (size === 375) return "P";
  if (size === 180) return "N";
  if (size === 1000) return "1L";
  if (size === 2000) return "2L";
  if (size === 650) return "LB";
  if (size === 330) return "SB";
  if (size === 500) return "TIN";
  return "OTH";
}

// ======================
// ADD BRAND SIZE
// ======================
addBrandBtn.addEventListener("click", async () => {
  msg.textContent = "";
  error.textContent = "";

  const brand = brandName.value.trim().toUpperCase();
  const size = Number(sizeML.value);
  const bottles = Number(bpc.value);
  const price = Number(mrp.value);
  const disc = Number(discount.value || 0);

  if (!brand || !size || !bottles || !price) {
    error.textContent = "All fields except discount are required";
    return;
  }

  if ([size, bottles, price, disc].some(isNaN)) {
    error.textContent = "Numeric fields must contain numbers only";
    return;
  }

  try {
    // 🔒 Prevent duplicate brand + size
    const dupQuery = query(
      collection(db, "brandSizes"),
      where("brandName", "==", brand),
      where("sizeML", "==", size)
    );
    const dupSnap = await getDocs(dupQuery);
    if (!dupSnap.empty) {
      error.textContent = "This brand & size already exists";
      return;
    }

    await addDoc(collection(db, "brandSizes"), {
      brandName: brand,
      sizeML: size,
      pt: getPT(size),
      bottlesPerCase: bottles,
      mrp: price,
      discount: disc,
      active: true,
      createdAt: serverTimestamp()
    });

    msg.textContent = "Brand added successfully";

    brandName.value = "";
    sizeML.value = "";
    bpc.value = "";
    mrp.value = "";
    discount.value = "";

    loadBrands();

  } catch (err) {
    error.textContent = err.message;
  }
});

// ======================
// LOAD BRAND TABLE
// ======================
async function loadBrands() {
  brandTable.innerHTML = "";

  const snap = await getDocs(collection(db, "brandSizes"));

  snap.forEach(docSnap => {
    const b = docSnap.data();
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${b.brandName}</td>
      <td>${b.sizeML}</td>
      <td>${b.pt}</td>
      <td>${b.bottlesPerCase}</td>
      <td>${b.mrp}</td>
      <td>${b.discount}</td>
    `;

    brandTable.appendChild(tr);
  });
}
