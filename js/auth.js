// js/auth.js

import { auth, db } from "./firebase.js";
import { signInWithEmailAndPassword } from
  "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";
import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

// DOM elements
const loginForm = document.getElementById("loginForm");
const errorEl = document.getElementById("error");

// LOGIN HANDLER
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    // 1️⃣ Authenticate user
    const userCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const uid = userCredential.user.uid;

    console.log("Login success UID:", uid);

    // 2️⃣ Get role from Firestore
    const userDocRef = doc(db, "users", uid);
    const userSnap = await getDoc(userDocRef);

    if (!userSnap.exists()) {
      throw new Error("No role assigned. Contact admin.");
    }

    const userData = userSnap.data();
    const role = userData.role;

    console.log("User role:", role);

    // 3️⃣ Redirect based on role
    if (role === "creator") {
      window.location.href = "creator.html";
    } else if (role === "admin") {
      window.location.href = "admin.html";
    } else if (role === "user") {
      window.location.href = "user.html";
    } else {
      throw new Error("Invalid role");
    }

  } catch (err) {
    console.error(err);
    errorEl.textContent = err.message;
  }
});
