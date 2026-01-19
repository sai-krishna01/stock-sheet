import { auth, db } from "./firebase.js";
import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

const impersonateUid = sessionStorage.getItem("impersonateUid");

const uid = impersonateUid || auth.currentUser.uid;

const snap = await getDoc(doc(db, "users", uid));
const role = snap.data().role;

if (role === "creator") location.href = "creator.html";
else if (role === "admin") location.href = "admin.html";
else location.href = "user.html";
if (role === "creator") location.href = "owner-dashboard.html";
