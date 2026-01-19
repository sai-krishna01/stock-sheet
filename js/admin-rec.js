import { auth, db } from "./firebase.js";
import {
  collection,
  getDocs,
  addDoc,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

const recDate = document.getElementById("recDate");
const recOutlet = document.getElementById("recOutlet");
const recFile = document.getElementById("recFile");
const uploadRecBtn = document.getElementById("uploadRecBtn");
const msg = document.getElementById("msg");
const error = document.getElementById("error");

recDate.value = new Date().toISOString().split("T")[0];

// Load outlets
const outletsSnap = await getDocs(collection(db, "outlets"));
outletsSnap.forEach(o => {
  const opt = document.createElement("option");
  opt.value = o.id;
  opt.textContent = o.data().name;
  recOutlet.appendChild(opt);
});

uploadRecBtn.onclick = async () => {
  msg.textContent = "";
  error.textContent = "";

  const file = recFile.files[0];
  if (!file) {
    error.textContent = "Select Excel file";
    return;
  }

  try {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);

    const brandSnap = await getDocs(collection(db, "brandSizes"));

    for (const row of rows) {
      const brand = row.Brand?.trim().toUpperCase();
      const size = Number(row.SizeML);
      const cases = Number(row.Cases || 0);
      const bottles = Number(row.Bottles || 0);

      if (!brand || !size) continue;

      let brandSizeId = null;
      let bpc = 0;

      brandSnap.forEach(b => {
        const d = b.data();
        if (d.brandName === brand && d.sizeML === size) {
          brandSizeId = b.id;
          bpc = d.bottlesPerCase;
        }
      });

      if (!brandSizeId) continue;

      const receivedQty = (cases * bpc) + bottles;

      await addDoc(collection(db, "receivedStocks"), {
        outletId: recOutlet.value,
        brandSizeId,
        date: recDate.value,
        receivedQty,
        source: "excel",
        uploadedBy: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });
    }

    msg.textContent = "Received stock added successfully";

  } catch (e) {
    error.textContent = e.message;
  }
};
