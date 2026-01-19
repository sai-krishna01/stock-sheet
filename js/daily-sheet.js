import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

import {
  collection,
  getDocs,
  query,
  where,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

import "./logout.js";

const sheetDate = document.getElementById("sheetDate");
const outletSelect = document.getElementById("outletSelect");
const loadSheetBtn = document.getElementById("loadSheetBtn");
const sheetBody = document.getElementById("sheetBody");
const error = document.getElementById("error");

sheetDate.value = new Date().toISOString().split("T")[0];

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

  loadOutlets();
});

// ================================
// LOAD OUTLETS
// ================================
async function loadOutlets() {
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

  snap.forEach(d => {
    const s = d.data();
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${sno++}</td>
      <td>${s.cases}</td>
      <td>${s.brandName || ""}</td>
      <td>${s.pt || ""}</td>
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
// COLLECT TABLE DATA
// ================================
function getTableData() {
  const rows = [];
  document.querySelectorAll("#sheetBody tr").forEach(tr => {
    const cols = tr.querySelectorAll("td");
    rows.push([
      cols[0].innerText, // SNO
      cols[1].innerText, // CASES
      cols[2].innerText, // NAME
      cols[3].innerText, // PT
      cols[4].innerText, // RACK
      cols[5].innerText, // OB
      cols[6].innerText, // REC
      cols[7].innerText, // TTL
      cols[8].innerText, // CB
      cols[9].innerText, // SALE
      cols[10].innerText, // MRP
      cols[11].innerText, // DISCOUNT
      cols[12].innerText // TOTAL
    ]);
  });
  return rows;
}

const headers = [
  "SNO","CASES","NAME","PT","RACK",
  "OB","REC","TTL","CB","SALE",
  "MRP","DISCOUNT","TOTAL"
];

// ================================
// DOWNLOAD CSV
// ================================
document.getElementById("downloadCSV").onclick = () => {
  const rows = getTableData();
  if (!rows.length) return alert("No data");

  let csv = headers.join(",") + "\n";
  rows.forEach(r => csv += r.join(",") + "\n");

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "daily_stock_sheet.csv";
  a.click();
};

// ================================
// DOWNLOAD EXCEL
// ================================
document.getElementById("downloadExcel").onclick = () => {
  const rows = getTableData();
  if (!rows.length) return alert("No data");

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Daily Sheet");

  XLSX.writeFile(wb, "daily_stock_sheet.xlsx");
};

// ================================
// DOWNLOAD PDF
// ================================
document.getElementById("downloadPDF").onclick = () => {
  const rows = getTableData();
  if (!rows.length) return alert("No data");

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF("l", "mm", "a4");

  doc.text("Daily Stock Sheet", 14, 10);

  doc.autoTable({
    head: [headers],
    body: rows,
    startY: 15,
    styles: { fontSize: 7 }
  });

  doc.save("daily_stock_sheet.pdf");
};
