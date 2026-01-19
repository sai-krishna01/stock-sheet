// js/opening-stock.js

import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

import {
  collection,
  getDocs,
  addDoc,
  doc,
  updateDoc,
  getDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

// DOM
const outletSelect = document.getElementById("outletSelect");
const brandRows = document.getElementById("brandRows");
const msg = document.getElementById("msg");
const error = document.getElementById("error");

// ================================
// AUTH (ADMIN / CREATOR)
// ================================
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  loadOutlets();
});

// ================================
// LOAD OUTLETS
// ================================
async function loadOutlets() {
  const snap = await getDocs(collection(db, "outlets"));
  outletSelect.innerHTML = `<option value="">Select Outlet</option>`;

  snap.forEach(o => {
    const opt = document.createElement("option");
    opt.value = o.id;
    opt.textContent = o.data().name;
    outletSelect.appendChild(opt);
  });
}

outletSelect.addEventListener("change", loadBrandSizes);

// ================================
// LOAD BRAND SIZES
// ================================
async function loadBrandSizes() {
  brandRows.innerHTML = "";
  msg.textContent = "";
  error.textContent = "";

  const outletId = outletSelect.value;
  if (!outletId) return;

  const sizeSnap = await getDocs(collection(db, "brandSizes"));

  sizeSnap.forEach(sizeDoc => {
    const s = sizeDoc.data();

    const tr = document.createElement("tr");
    tr.dataset.brandSizeId = sizeDoc.id;
    tr.dataset.bottlesPerCase = s.bottlesPerCase;

    tr.innerHTML = `
      <td>${s.brandName}</td>
      <td>${s.pt}</td>
      <td>${s.sizeML}</td>
      <td>${s.bottlesPerCase}</td>
      <td><input type="number" min="0" class="cases"></td>
      <td><input type="number" min="0" class="loose"></td>
    `;

    brandRows.appendChild(tr);
  });
}

// ================================
// SAVE OPENING STOCK
// ================================
document.getElementById("saveOpeningStock").addEventListener("click", async () => {
  msg.textContent = "";
  error.textContent = "";

  try {
    const outletId = outletSelect.value;
    if (!outletId) {
      error.textContent = "Please select an outlet";
      return;
    }

    const rows = document.querySelectorAll("#brandRows tr");

    for (const tr of rows) {
      const cases = Number(tr.querySelector(".cases").value || 0);
      const loose = Number(tr.querySelector(".loose").value || 0);
      const bpc = Number(tr.dataset.bottlesPerCase);

      const openingQty = (cases * bpc) + loose;

      await addDoc(collection(db, "openingStocks"), {
        outletId,
        brandSizeId: tr.dataset.brandSizeId,
        openingQty,
        createdAt: serverTimestamp()
      });
    }

    // Mark outlet initialized
    await updateDoc(doc(db, "outlets", outletId), {
      initialized: true
    });

    msg.textContent = "Opening stock saved successfully";

  } catch (err) {
    error.textContent = err.message;
  }
});
