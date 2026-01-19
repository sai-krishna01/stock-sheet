import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

import "./logout.js";

const outletCount = document.getElementById("outletCount");
const adminCount = document.getElementById("adminCount");
const staffCount = document.getElementById("staffCount");
const brandCount = document.getElementById("brandCount");
const outletTable = document.getElementById("outletTable");

const today = new Date().toISOString().split("T")[0];

// ================================
// AUTH CHECK (CREATOR ONLY)
// ================================
onAuthStateChanged(auth, async (user) => {
  if (!user) return location.href = "index.html";

  const snap = await getDoc(doc(db, "users", user.uid));
  if (snap.data().role !== "creator") {
    alert("Access denied");
    return location.href = "index.html";
  }

  loadStats();
  loadOutletSummary();
});

// ================================
// LOAD SYSTEM STATS
// ================================
async function loadStats() {
  const outlets = await getDocs(collection(db, "outlets"));
  const users = await getDocs(collection(db, "users"));
  const brands = await getDocs(collection(db, "brandSizes"));

  outletCount.textContent = outlets.size;
  brandCount.textContent = brands.size;

  let admins = 0, staff = 0;
  users.forEach(u => {
    if (u.data().role === "admin") admins++;
    if (u.data().role === "user") staff++;
  });

  adminCount.textContent = admins;
  staffCount.textContent = staff;
}

// ================================
// LOAD OUTLET SUMMARY
// ================================
async function loadOutletSummary() {
  outletTable.innerHTML = "";

  const outletSnap = await getDocs(collection(db, "outlets"));

  for (const outlet of outletSnap.docs) {
    const outletId = outlet.id;
    const outletData = outlet.data();

    let totalSale = 0;
    let totalClosing = 0;
    let lastDate = "-";

    const stockQ = query(
      collection(db, "stocks"),
      where("outletId", "==", outletId),
      where("date", "==", today)
    );

    const stockSnap = await getDocs(stockQ);

    stockSnap.forEach(s => {
      totalSale += Number(s.data().sale || 0);
      totalClosing += Number(s.data().closing || 0);
      lastDate = s.data().date;
    });

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${outletData.name}</td>
      <td>${outletData.location}</td>
      <td>${totalSale}</td>
      <td>${totalClosing}</td>
      <td>${lastDate}</td>
      <td>
        <a href="daily-sheet.html" target="_blank">
          View
        </a>
      </td>
    `;

    outletTable.appendChild(tr);
  }
}
