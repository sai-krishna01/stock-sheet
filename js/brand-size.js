async function loadBrandsAndStock() {
  stockBody.innerHTML = "";

  const outletSnap = await getDoc(doc(db, "outlets", outletId));
  const isInitialized = outletSnap.data().initialized === true;

  // Load all brands once (for name lookup)
  const brandSnap = await getDocs(collection(db, "brands"));
  const brandMap = {};
  brandSnap.forEach(b => {
    brandMap[b.id] = b.data().name;
  });

  // Load brand sizes (REAL stock units)
  const sizeSnap = await getDocs(
    query(collection(db, "brandSizes"), where("active", "==", true))
  );

  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = y.toISOString().split("T")[0];

  let sno = 1;

  for (const sizeDoc of sizeSnap.docs) {
    const size = sizeDoc.data();
    const brandName = brandMap[size.brandId] || "Unknown Brand";

    let opening = 0;

    // Yesterday stock
    const yQuery = query(
      collection(db, "stocks"),
      where("outletId", "==", outletId),
      where("brandSizeId", "==", sizeDoc.id),
      where("date", "==", yesterday)
    );
    const ySnap = await getDocs(yQuery);

    if (!ySnap.empty) {
      opening = ySnap.docs[0].data().closing;
    }

    const tr = document.createElement("tr");
    tr.dataset.brandSizeId = sizeDoc.id;
    tr.dataset.bottlesPerCase = size.bottlesPerCase;
    tr.dataset.mrp = size.mrp;
    tr.dataset.discount = size.discount;
    tr.dataset.opening = opening;
    tr.dataset.brandName = `${brandName} ${size.sizeML}ml`;

    tr.innerHTML = `
      <td>${sno++}</td>
      <td><input type="number" min="0" class="cases"></td>
      <td>${brandName}</td>
      <td>${size.sizeML}ml</td>
      <td><input type="number" min="0" class="rack"></td>
      <td class="ob">${opening}</td>
      <td class="rec">0</td>
      <td class="ttl">${opening}</td>
      <td class="cb">0</td>
      <td class="sale">0</td>
      <td>${size.mrp}</td>
      <td>${size.discount}</td>
      <td class="total">0</td>
    `;

    tr.querySelector(".cases").addEventListener("input", () => calculateRow(tr));
    tr.querySelector(".rack").addEventListener("input", () => calculateRow(tr));

    stockBody.appendChild(tr);
  }
}
