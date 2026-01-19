import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

import {
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

import "./logout.js";

const transferDate = document.getElementById("transferDate");
const fromOutlet = document.getElementById("fromOutlet");
const toOutlet = document.getElementById("toOutlet");
const brandSize = document.getElementById("brandSize");
const qty = document.getElementById("qty");
const msg = document.getElementById("msg");
const error = document.getElementById("error");
const transferBtn = document.getElementById("transferBtn");

transferDate.value = new Date().toISOString().split("T")[0];

// ================================
// AUTH CHECK (ADMIN)
// ================================
onAuthStateChanged(auth, async (user) => {
  if (!user) return location.href = "index.html";

  const snap = await getDoc(doc(db, "users", user.uid));
  if (!snap.exists() || snap.data().role !== "admin") {
    alert("Access denied");
    return location.href = "index.html";
  }

  loadOutlets();
  loadBrandSizes();
});

// ================================
// LOAD OUTLETS
// ================================
async function loadOutlets() {
  const snap = await getDocs(collection(db, "outlets"));
  snap.forEach(o => {
    const opt1 = new Option(o.data().name, o.id);
    const opt2 = new Option(o.data().name, o.id);
    fromOutlet.add(opt1);
    toOutlet.add(opt2);
  });
}

// ================================
// LOAD BRAND SIZES
// ================================
async function loadBrandSizes() {
  const snap = await getDocs(collection(db, "brandSizes"));
  snap.forEach(b => {
    const d = b.data();
    brandSize.add(
      new Option(`${d.brandName} ${d.sizeML}ml`, b.id)
    );
  });
}

// ================================
// TRANSFER STOCK
// ================================
transferBtn.onclick = async () => {
  msg.textContent = "";
  error.textContent = "";

  if (
    !fromOutlet.value ||
    !toOutlet.value ||
    !brandSize.value ||
    !qty.value
  ) {
    error.textContent = "All fields required";
    return;
  }

  if (fromOutlet.value === toOutlet.value) {
    error.textContent = "From and To outlet cannot be same";
    return;
  }

  try {
    // 1️⃣ Save transfer log
    await addDoc(collection(db, "stockTransfers"), {
      fromOutletId: fromOutlet.value,
      toOutletId: toOutlet.value,
      brandSizeId: brandSize.value,
      transferQty: Number(qty.value),
      date: transferDate.value,
      createdBy: auth.currentUser.uid,
      createdAt: serverTimestamp()
    });

    // 2️⃣ AUTO-ADD RECEIVED STOCK FOR DESTINATION
    await addDoc(collection(db, "receivedStocks"), {
      outletId: toOutlet.value,
      brandSizeId: brandSize.value,
      date: transferDate.value,
      receivedQty: Number(qty.value),
      source: "transfer",
      fromOutletId: fromOutlet.value,
      createdAt: serverTimestamp()
    });

    msg.textContent = "Stock transferred successfully";
    qty.value = "";

  } catch (e) {
    error.textContent = e.message;
  }
};
