import { auth, db } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";
import {
  ref as dbRef,
  onValue,
  get,
} from "https://www.gstatic.com/firebasejs/9.15.0/firebase-database.js";

const currentPath = window.location.pathname;
const page = currentPath.substring(currentPath.lastIndexOf("/") + 1);

const layout = document.getElementById("admin-layout");
const guard = document.getElementById("admin-auth-guard");

// ==============================
// 🔐 AUTH GUARD (All Admin Pages)
// ==============================
if (page.startsWith("admin") || page === "students.html") {
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = "index.html";
    } else {
      if (guard) guard.style.display = "none";
      if (layout) layout.style.display = "flex";
      console.log("Admin Authenticated:", user.email);
      loadPageData(page);
    }
  });
}

// ==============================
// 🚪 LOGOUT
// ==============================
const logoutBtn = document.getElementById("admin-logout");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "index.html";
  });
}

// ==============================
// 📊 DASHBOARD DATA (admin.html)
// ==============================
async function loadPageData(page) {
  if (page === "admin.html") {
    const garmentsRef = dbRef(db, "garments");
    const ordersRef = dbRef(db, "orders");
    const studentsRef = dbRef(db, "students");

    const [garmentsSnap, ordersSnap, studentsSnap] = await Promise.all([
      get(garmentsRef),
      get(ordersRef),
      get(studentsRef),
    ]);

    document.getElementById("total-garments").textContent =
      garmentsSnap.exists() ? garmentsSnap.size || garmentsSnap.numChildren() : 0;

    document.getElementById("total-orders").textContent =
      ordersSnap.exists() ? ordersSnap.size || ordersSnap.numChildren() : 0;

    document.getElementById("total-students").textContent =
      studentsSnap.exists() ? studentsSnap.size || studentsSnap.numChildren() : 0;
  }

  // 🧺 GARMENTS PAGE
  else if (page === "admin_garments.html") {
    loadGarments();
  }

  // 📦 ORDERS PAGE
  else if (page === "admin_orders.html") {
    loadOrders();
  }

  // 🎓 STUDENTS PAGE
  else if (page === "students.html") {
    loadStudents();
  }
}

// ==============================
// 👕 GARMENTS PAGE
// ==============================
function loadGarments() {
  const tableBody = document.getElementById("garments-table-body");
  if (!tableBody) return;
  const garmentsRef = dbRef(db, "garments");

  onValue(garmentsRef, (snapshot) => {
    tableBody.innerHTML = "";
    if (!snapshot.exists()) {
      tableBody.innerHTML = `<tr><td colspan="6">No garments found.</td></tr>`;
      return;
    }

    snapshot.forEach((child) => {
      const g = child.val();
      const row = `
        <tr>
          <td><img src="${g.image}" width="60" alt="Garment"></td>
          <td>${g.name}</td>
          <td>₱${g.price}</td>
          <td>${g.stock}</td>
          <td>${g.sizes || "-"}</td>
          <td>
            <button class="btn-edit" data-id="${child.key}">Edit</button>
            <button class="btn-delete" data-id="${child.key}">Delete</button>
          </td>
        </tr>
      `;
      t// ==============================
ableBody.innerHTML += row;
    });
  });
}

// 📦 ORDERS PAGE
// ==============================
function loadOrders() {
  const tableBody = document.getElementById("orders-table-body");
  if (!tableBody) return;
  const ordersRef = dbRef(db, "orders");

  onValue(ordersRef, (snapshot) => {
    tableBody.innerHTML = "";
    if (!snapshot.exists()) {
      tableBody.innerHTML = `<tr><td colspan="9">No orders found.</td></tr>`;
      return;
    }

    snapshot.forEach((child) => {
      const o = child.val();
      const row = `
        <tr>
          <td>${child.key}</td>
          <td>${o.studentName || "-"}</td>
          <td>${o.studentID || "-"}</td>
          <td>${o.garmentName || "-"}</td>
          <td>${o.size || "-"}</td>
          <td>${o.quantity || 1}</td>
          <td>${o.date || "-"}</td>
          <td>${o.status || "Pending"}</td>
          <td>
            <button class="btn-approve" data-id="${child.key}">Approve</button>
            <button class="btn-decline" data-id="${child.key}">Decline</button>
          </td>
        </tr>
      `;
      tableBody.innerHTML += row;
    });
  });
}

// ==============================
// 🎓 STUDENTS PAGE
// ==============================
function loadStudents() {
  const tableBody = document.getElementById("students-table-body");
  if (!tableBody) return;
  const studentsRef = dbRef(db, "students");

  onValue(studentsRef, (snapshot) => {
    tableBody.innerHTML = "";
    if (!snapshot.exists()) {
      tableBody.innerHTML = `<tr><td colspan="6">No students found.</td></tr>`;
      return;
    }

    snapshot.forEach((child) => {
      const s = child.val();
      const row = `
        <tr>
          <td>${child.key}</td>
          <td>${s.name || "-"}</td>
          <td>${s.email || "-"}</td>
          <td>${s.studentID || "-"}</td>
          <td>${s.totalOrders || 0}</td>
          <td><button class="btn-delete" data-id="${child.key}">Remove</button></td>
        </tr>
      `;
      tableBody.innerHTML += row;
    });
  });
}
