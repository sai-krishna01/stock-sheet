import { auth, db } from "./firebase.js";
import {
  collection,
  getDocs,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

const staffSelect = document.getElementById("staffSelect");
const loginAsStaff = document.getElementById("loginAsStaff");

// Load staff
const snap = await getDocs(collection(db, "users"));
snap.forEach(u => {
  if (u.data().role === "user") {
    staffSelect.add(new Option(u.data().email, u.id));
  }
});

loginAsStaff.onclick = () => {
  sessionStorage.setItem("impersonateUid", staffSelect.value);
  sessionStorage.setItem("impersonateBy", "admin");
  location.href = "router.html";
};
