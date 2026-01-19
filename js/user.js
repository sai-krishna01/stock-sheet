// // js/user.js

// import { auth, db } from "./firebase.js";
// import { onAuthStateChanged } from
//   "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

// import {
//   collection,
//   getDocs,
//   query,
//   where,
//   addDoc,
//   serverTimestamp,
//   doc,
//   getDoc
// } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

// import "./logout.js";

// // ================================
// // DOM ELEMENTS
// // ================================
// const outletInfo = document.getElementById("outletInfo");
// const stockBody = document.getElementById("stockBody");
// const saveStockBtn = document.getElementById("saveStockBtn");
// const msg = document.getElementById("msg");
// const error = document.getElementById("error");
// const stockDate = document.getElementById("stockDate");

// let outletId = "";

// // Default date = today
// stockDate.value = new Date().toISOString().split("T")[0];

// // ================================
// // AUTH + ROUTE PROTECTION (USER)
// // ================================
// onAuthStateChanged(auth, async (user) => {
//   if (!user) {
//     window.location.href = "index.html";
//     return;
//   }

//   try {
//     const userSnap = await getDoc(doc(db, "users", user.uid));
//     if (!userSnap.exists() || userSnap.data().role !== "user") {
//       window.location.href = "index.html";
//       return;
//     }

//     outletId = userSnap.data().outletId;

//     const outletSnap = await getDoc(doc(db, "outlets", outletId));
//     outletInfo.textContent =
//       `Outlet: ${outletSnap.data().name} (${outletSnap.data().location})`;

//     await loadBrandsAndStock();

//   } catch (err) {
//     error.textContent = err.message;
//   }
// });

// // ================================
// // LOAD BRAND SIZES + OPENING BALANCE
// // ================================
// async function loadBrandsAndStock() {
//   stockBody.innerHTML = "";

//   const outletSnap = await getDoc(doc(db, "outlets", outletId));
//   const isInitialized =
//     outletSnap.exists() && outletSnap.data().initialized === true;

//   const selectedDate = stockDate.value;

//   // yesterday date (based on selected date)
//   const y = new Date(selectedDate);
//   y.setDate(y.getDate() - 1);
//   const yesterday = y.toISOString().split("T")[0];

//   const sizeSnap = await getDocs(
//     query(collection(db, "brandSizes"), where("active", "==", true))
//   );

//   let sno = 1;

//   for (const sizeDoc of sizeSnap.docs) {
//     const size = sizeDoc.data();
//     let opening = 0;

//     // 1️⃣ Yesterday closing
//     const yQuery = query(
//       collection(db, "stocks"),
//       where("outletId", "==", outletId),
//       where("brandSizeId", "==", sizeDoc.id),
//       where("date", "==", yesterday)
//     );

//     const ySnap = await getDocs(yQuery);
//     if (!ySnap.empty) {
//       opening = ySnap.docs[0].data().closing;
//     }

//     // 2️⃣ Opening stock (one time)
//     else if (isInitialized) {
//       const oQuery = query(
//         collection(db, "openingStocks"),
//         where("outletId", "==", outletId),
//         where("brandSizeId", "==", sizeDoc.id)
//       );

//       const oSnap = await getDocs(oQuery);
//       if (!oSnap.empty) {
//         opening = oSnap.docs[0].data().openingQty;
//       }
//     }

//     const tr = document.createElement("tr");
//     tr.dataset.brandSizeId = sizeDoc.id;
//     tr.dataset.bottlesPerCase = size.bottlesPerCase;
//     tr.dataset.mrp = size.mrp;
//     tr.dataset.discount = size.discount;
//     tr.dataset.opening = opening;

//     tr.innerHTML = `
//       <td>${sno++}</td>
//       <td><input type="number" min="0" class="cases"></td>
//       <td>${size.brandName}</td>
//       <td>${size.pt}</td>
//       <td><input type="number" min="0" class="rack"></td>
//       <td class="ob">${opening}</td>
//       <td class="rec">0</td>
//       <td class="ttl">${opening}</td>
//       <td class="cb">0</td>
//       <td class="sale">0</td>
//       <td>${size.mrp}</td>
//       <td>${size.discount}</td>
//       <td class="total">0</td>
//     `;

//     tr.querySelector(".cases").addEventListener("input", () => calculateRow(tr));
//     tr.querySelector(".rack").addEventListener("input", () => calculateRow(tr));

//     stockBody.appendChild(tr);
//   }
// }

// // ================================
// // AUTO CALCULATIONS
// // ================================
// function calculateRow(tr) {
//   const cases = Number(tr.querySelector(".cases").value || 0);
//   const rack = Number(tr.querySelector(".rack").value || 0);

//   const opening = Number(tr.dataset.opening);
//   const bottlesPerCase = Number(tr.dataset.bottlesPerCase);
//   const mrp = Number(tr.dataset.mrp);
//   const discount = Number(tr.dataset.discount);

//   const closing = (cases * bottlesPerCase) + rack;
//   const total = opening;
//   const sale = total - closing;
//   const totalAmount = sale * (mrp - discount);

//   tr.querySelector(".ttl").textContent = total;
//   tr.querySelector(".cb").textContent = closing;
//   tr.querySelector(".sale").textContent = sale;
//   tr.querySelector(".total").textContent = totalAmount;
// }

// // ================================
// // SAVE DAILY STOCK (NO DUPLICATES)
// // ================================
// saveStockBtn.addEventListener("click", async () => {
//   msg.textContent = "";
//   error.textContent = "";

//   try {
//     const rows = document.querySelectorAll("#stockBody tr");
//     const selectedDate = stockDate.value;

//     for (const tr of rows) {
//       const cases = Number(tr.querySelector(".cases").value || 0);
//       const rack = Number(tr.querySelector(".rack").value || 0);

//       // ⛔ Skip empty rows
//       if (cases === 0 && rack === 0) continue;

//       const brandSizeId = tr.dataset.brandSizeId;

//       // 🔍 Prevent duplicate save
//       const existQuery = query(
//         collection(db, "stocks"),
//         where("outletId", "==", outletId),
//         where("brandSizeId", "==", brandSizeId),
//         where("date", "==", selectedDate)
//       );

//       const existSnap = await getDocs(existQuery);
//       if (!existSnap.empty) continue;

//       const opening = Number(tr.dataset.opening);
//       const bottlesPerCase = Number(tr.dataset.bottlesPerCase);
//       const mrp = Number(tr.dataset.mrp);
//       const discount = Number(tr.dataset.discount);

//       const closing = (cases * bottlesPerCase) + rack;
//       const total = opening;
//       const sale = total - closing;
//       const totalAmount = sale * (mrp - discount);

//       await addDoc(collection(db, "stocks"), {
//         outletId,
//         date: selectedDate,
//         brandSizeId,

//         opening,
//         received: 0,
//         total,
//         cases,
//         rack,
//         closing,
//         sale,

//         mrp,
//         discount,
//         totalAmount,
//         createdAt: serverTimestamp()
//       });
//     }

//     // Clear inputs
//     document.querySelectorAll(".cases, .rack").forEach(i => i.value = "");

//     msg.textContent = "Daily stock saved successfully";

//   } catch (err) {
//     error.textContent = err.message;
//   }
// });

// // Reload when date changes
// stockDate.addEventListener("change", loadBrandsAndStock);


// js/user.js

import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

import {
  collection,
  getDocs,
  query,
  where,
  addDoc,
  serverTimestamp,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

import "./logout.js";

// ================================
// DOM
// ================================
const outletInfo = document.getElementById("outletInfo");
const stockBody = document.getElementById("stockBody");
const saveStockBtn = document.getElementById("saveStockBtn");
const stockDate = document.getElementById("stockDate");
const msg = document.getElementById("msg");
const error = document.getElementById("error");

let outletId = "";

// default today
stockDate.value = new Date().toISOString().split("T")[0];

// ================================
// AUTH
// ================================
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  const userSnap = await getDoc(doc(db, "users", user.uid));
  if (!userSnap.exists() || userSnap.data().role !== "user") {
    window.location.href = "index.html";
    return;
  }

  outletId = userSnap.data().outletId;

  const outletSnap = await getDoc(doc(db, "outlets", outletId));
  outletInfo.textContent =
    `Outlet: ${outletSnap.data().name} (${outletSnap.data().location})`;

  loadStock();
});

// ================================
// LOAD STOCK WITH REC MERGE
// ================================
async function loadStock() {
  stockBody.innerHTML = "";

  const selectedDate = stockDate.value;

  // yesterday
  const y = new Date(selectedDate);
  y.setDate(y.getDate() - 1);
  const yesterday = y.toISOString().split("T")[0];

  const outletSnap = await getDoc(doc(db, "outlets", outletId));
  const isInitialized = outletSnap.data().initialized === true;

  const sizeSnap = await getDocs(
    query(collection(db, "brandSizes"), where("active", "==", true))
  );

  let sno = 1;

  for (const sizeDoc of sizeSnap.docs) {
    const size = sizeDoc.data();
    let opening = 0;

    // 1️⃣ Yesterday closing
    const yStockQ = query(
      collection(db, "stocks"),
      where("outletId", "==", outletId),
      where("brandSizeId", "==", sizeDoc.id),
      where("date", "==", yesterday)
    );

    const yStockSnap = await getDocs(yStockQ);
    if (!yStockSnap.empty) {
      opening = yStockSnap.docs[0].data().closing;
    }

    // 2️⃣ Opening stock (first day)
    else if (isInitialized) {
      const oQ = query(
        collection(db, "openingStocks"),
        where("outletId", "==", outletId),
        where("brandSizeId", "==", sizeDoc.id)
      );
      const oSnap = await getDocs(oQ);
      if (!oSnap.empty) opening = oSnap.docs[0].data().openingQty;
    }

    // 3️⃣ RECEIVED STOCK (AUTO)
    let received = 0;
    const recQ = query(
      collection(db, "receivedStocks"),
      where("outletId", "==", outletId),
      where("brandSizeId", "==", sizeDoc.id),
      where("date", "==", selectedDate)
    );
    const recSnap = await getDocs(recQ);
    recSnap.forEach(r => received += r.data().receivedQty);

    const tr = document.createElement("tr");
    tr.dataset.brandSizeId = sizeDoc.id;
    tr.dataset.bpc = size.bottlesPerCase;
    tr.dataset.mrp = size.mrp;
    tr.dataset.discount = size.discount;
    tr.dataset.opening = opening;
    tr.dataset.received = received;

    tr.innerHTML = `
      <td>${sno++}</td>
      <td><input type="number" min="0" class="cases"></td>
      <td>${size.brandName}</td>
      <td>${size.pt}</td>
      <td><input type="number" min="0" class="rack"></td>
      <td class="ob">${opening}</td>
      <td class="rec">${received}</td>
      <td class="ttl">${opening + received}</td>
      <td class="cb">0</td>
      <td class="sale">0</td>
      <td>${size.mrp}</td>
      <td>${size.discount}</td>
      <td class="total">0</td>
    `;

    tr.querySelector(".cases").oninput = () => calc(tr);
    tr.querySelector(".rack").oninput = () => calc(tr);

    stockBody.appendChild(tr);
  }
}

// ================================
// CALCULATION
// ================================
function calc(tr) {
  const cases = Number(tr.querySelector(".cases").value || 0);
  const rack = Number(tr.querySelector(".rack").value || 0);

  const opening = Number(tr.dataset.opening);
  const received = Number(tr.dataset.received);
  const bpc = Number(tr.dataset.bpc);
  const mrp = Number(tr.dataset.mrp);
  const discount = Number(tr.dataset.discount);

  const closing = (cases * bpc) + rack;
  const total = opening + received;
  const sale = total - closing;
  const totalAmount = sale * (mrp - discount);

  tr.querySelector(".cb").textContent = closing;
  tr.querySelector(".sale").textContent = sale;
  tr.querySelector(".total").textContent = totalAmount;
}

// ================================
// SAVE DAILY STOCK
// ================================
saveStockBtn.onclick = async () => {
  msg.textContent = "";
  error.textContent = "";

  try {
    const rows = document.querySelectorAll("#stockBody tr");

    for (const tr of rows) {
      const cases = Number(tr.querySelector(".cases").value || 0);
      const rack = Number(tr.querySelector(".rack").value || 0);

      const opening = Number(tr.dataset.opening);
      const received = Number(tr.dataset.received);
      const bpc = Number(tr.dataset.bpc);
      const mrp = Number(tr.dataset.mrp);
      const discount = Number(tr.dataset.discount);

      const closing = (cases * bpc) + rack;
      const total = opening + received;
      const sale = total - closing;
      const totalAmount = sale * (mrp - discount);

      await addDoc(collection(db, "stocks"), {
        outletId,
        date: stockDate.value,
        brandSizeId: tr.dataset.brandSizeId,
        opening,
        received,
        total,
        cases,
        rack,
        closing,
        sale,
        mrp,
        discount,
        totalAmount,
        createdAt: serverTimestamp()
      });
    }

    msg.textContent = "Daily stock saved successfully";

  } catch (e) {
    error.textContent = e.message;
  }
};

stockDate.onchange = loadStock;
