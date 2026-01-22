// js/daily-sheet.js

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
// DOM ELEMENTS
// ================================
const sheetDate = document.getElementById("sheetDate");
const outletSelect = document.getElementById("outletSelect");
const loadSheetBtn = document.getElementById("loadSheetBtn");
const sheetBody = document.getElementById("sheetBody");
const error = document.getElementById("error");

// Transactions
const txnCash = document.getElementById("txnCash");
const txnCard = document.getElementById("txnCard");
const txnUPI = document.getElementById("txnUPI");
const txnCredit = document.getElementById("txnCredit");
const expenseList = document.getElementById("expenseList");
const addExpenseBtn = document.getElementById("addExpenseBtn");
const saveTransactionsBtn = document.getElementById("saveTransactionsBtn");
const txnMsg = document.getElementById("txnMsg");
const txnError = document.getElementById("txnError");

// Close Day
const closeDayBtn = document.getElementById("closeDayBtn");
const closeModal = document.getElementById("closeModal");
const confirmCloseBtn = document.getElementById("confirmClose");
const closeSummary = document.getElementById("closeSummary");
const closeError = document.getElementById("closeError");

// Default date
sheetDate.value = new Date().toISOString().split("T")[0];

let brandCache = {}; // brandSizeId → { brandName, pt }
let currentTotalSale = 0;
let currentTotalDiscount = 0;

// ================================
// AUTH (ADMIN + CREATOR)
// ================================
onAuthStateChanged(auth, async (user) => {
  if (!user) return location.href = "index.html";

  const snap = await getDoc(doc(db, "users", user.uid));
  if (!snap.exists() || !["admin", "creator"].includes(snap.data().role)) {
    alert("Access denied");
    return location.href = "index.html";
  }

  await loadBrandCache();
  loadOutlets();
});

// ================================
// LOAD BRAND CACHE
// ================================
async function loadBrandCache() {
  brandCache = {};
  const snap = await getDocs(collection(db, "brandSizes"));
  snap.forEach(d => {
    brandCache[d.id] = {
      brandName: d.data().brandName,
      pt: d.data().pt
    };
  });
}

// ================================
// LOAD OUTLETS
// ================================
async function loadOutlets() {
  outletSelect.innerHTML = `<option value="">Select Outlet</option>`;
  const snap = await getDocs(collection(db, "outlets"));
  snap.forEach(o => {
    outletSelect.add(new Option(o.data().name, o.id));
  });
}

// ================================
// LOAD DAILY SHEET
// ================================
loadSheetBtn.onclick = async () => {
  error.textContent = "";
  sheetBody.innerHTML = "";

  if (!outletSelect.value) {
    error.textContent = "Select outlet";
    return;
  }

  const q = query(
    collection(db, "stocks"),
    where("outletId", "==", outletSelect.value),
    where("date", "==", sheetDate.value)
  );

  const snap = await getDocs(q);

  let sno = 1;
  currentTotalSale = 0;
  currentTotalDiscount = 0;

  snap.forEach(d => {
    const s = d.data();
    const brand = brandCache[s.brandSizeId] || {};

    currentTotalSale += Number(s.sale || 0);
    currentTotalDiscount += Number(s.discount || 0);

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${sno++}</td>
      <td>${s.cases}</td>
      <td>${brand.brandName || "-"}</td>
      <td>${brand.pt || "-"}</td>
      <td>${s.rack}</td>
      <td>${s.opening}</td>
      <td>${s.received}</td>
      <td>${s.total}</td>
      <td>${s.closing}</td>
      <td>${s.sale}</td>
      <td>${s.mrp}</td>
      <td>${s.discount}</td>
      <td>${s.totalAmount}</td>
    `;
    sheetBody.appendChild(tr);
  });

  if (snap.empty) {
    error.textContent = "No data for selected date";
  }
};

// ================================
// EXPENDITURES (MULTIPLE)
// ================================
addExpenseBtn.onclick = () => {
  const row = document.createElement("div");
  row.className = "flex";
  row.innerHTML = `
    <input placeholder="Expense name">
    <input type="number" placeholder="Amount">
    <button class="danger">X</button>
  `;
  row.querySelector("button").onclick = () => row.remove();
  expenseList.appendChild(row);
};

// ================================
// SAVE DAY TRANSACTIONS (USER DATA)
// ================================
saveTransactionsBtn.onclick = async () => {
  txnMsg.textContent = "";
  txnError.textContent = "";

  if (!outletSelect.value) {
    txnError.textContent = "Select outlet first";
    return;
  }

  const cash = Number(txnCash.value || 0);
  const card = Number(txnCard.value || 0);
  const upi = Number(txnUPI.value || 0);
  const credit = Number(txnCredit.value || 0);

  const expenses = [];
  expenseList.querySelectorAll("div").forEach(d => {
    const title = d.children[0].value.trim();
    const amount = Number(d.children[1].value || 0);
    if (title && amount) expenses.push({ title, amount });
  });

  await addDoc(collection(db, "dayTransactions"), {
    outletId: outletSelect.value,
    date: sheetDate.value,
    cash,
    card,
    upi,
    credit,
    expenditures: expenses,
    createdBy: auth.currentUser.uid,
    createdAt: serverTimestamp()
  });

  txnMsg.textContent = "Transactions saved successfully";
};

// ================================
// CLOSE DAY (FINAL VALIDATION)
// ================================
closeDayBtn.onclick = () => {
  const entered =
    Number(txnCash.value || 0) +
    Number(txnCard.value || 0) +
    Number(txnUPI.value || 0) +
    Number(txnCredit.value || 0);

  closeSummary.innerHTML = `
    <b>Total Sale:</b> ${currentTotalSale}<br>
    <b>Entered Amount:</b> ${entered}<br>
    <b>Total Discount:</b> ${currentTotalDiscount}
  `;

  closeModal.style.display = "block";
};

confirmCloseBtn.onclick = async () => {
  closeError.textContent = "";

  const entered =
    Number(txnCash.value || 0) +
    Number(txnCard.value || 0) +
    Number(txnUPI.value || 0) +
    Number(txnCredit.value || 0);

  if (entered !== currentTotalSale) {
    closeError.textContent =
      `Mismatch! Sale = ${currentTotalSale}, Entered = ${entered}`;
    return;
  }

  await addDoc(collection(db, "dailyClosings"), {
    outletId: outletSelect.value,
    date: sheetDate.value,
    totalSale: currentTotalSale,
    totalDiscount: currentTotalDiscount,
    closedBy: auth.currentUser.uid,
    closedAt: serverTimestamp(),
    locked: true
  });

  alert("Day closed successfully");
  closeModal.style.display = "none";
};

// ================================
// EXPORT HELPERS
// ================================
function getTableData() {
  const rows = [];
  document.querySelectorAll("#sheetBody tr").forEach(tr => {
    rows.push([...tr.children].map(td => td.innerText));
  });
  return rows;
}

const headers = [
  "SNO","CASES","NAME","PT","RACK",
  "OB","REC","TTL","CB","SALE",
  "MRP","DISCOUNT","TOTAL"
];

// CSV
document.getElementById("downloadCSV").onclick = () => {
  const rows = getTableData();
  if (!rows.length) return alert("No data");

  let csv = headers.join(",") + "\n";
  rows.forEach(r => csv += r.join(",") + "\n");

  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "daily_stock_sheet.csv";
  a.click();
};

// Excel
document.getElementById("downloadExcel").onclick = () => {
  const rows = getTableData();
  if (!rows.length) return alert("No data");

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Daily Sheet");
  XLSX.writeFile(wb, "daily_stock_sheet.xlsx");
};

// PDF
document.getElementById("downloadPDF").onclick = () => {
  const rows = getTableData();
  if (!rows.length) return alert("No data");

  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF("l", "mm", "a4");

  pdf.text("Daily Stock Sheet", 14, 10);
  pdf.autoTable({
    head: [headers],
    body: rows,
    startY: 15,
    styles: { fontSize: 7 }
  });

  pdf.save("daily_stock_sheet.pdf");
};
