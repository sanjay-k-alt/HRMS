/* =====================================================
   HRMS FRONTEND ROUTER.JS
   Backend: Node.js + Express + JWT + MySQL
===================================================== */

const AUTH_API = "http://localhost:5000/api/auth";
const BASE_API = "http://localhost:5000/api";

/* ===================== REGISTER ===================== */
async function registerUser() {
  const name = document.getElementById("name")?.value;
  const phone = document.getElementById("phone")?.value;
  const email = document.getElementById("email")?.value;
  const password = document.getElementById("password")?.value;
  const confirmPassword =
    document.getElementById("confirmPassword")?.value;
  const role = document.getElementById("role")?.value;

  if (!name || !phone || !email || !password || !confirmPassword || !role) {
    alert("Please fill all fields");
    return;
  }

  if (password !== confirmPassword) {
    alert("Password and Confirm Password do not match");
    return;
  }

  if (!/^\d{10}$/.test(phone)) {
    alert("Enter valid 10-digit phone number");
    return;
  }

  try {
    const res = await fetch(`${AUTH_API}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, email, password, role })
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Registration failed");
      return;
    }

    alert("Registration successful! Please login.");
    window.location.href = "login.html";

  } catch (error) {
    console.error("Register Error:", error);
    alert("Server error. Try again later.");
  }
}

/* ======================= LOGIN ====================== */
async function loginUser() {
  const email = document.getElementById("loginEmail")?.value;
  const password = document.getElementById("loginPassword")?.value;

  if (!email || !password) {
    alert("Please fill all fields");
    return;
  }

  try {
    const res = await fetch(`${AUTH_API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Invalid credentials");
      return;
    }

    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.role);
    localStorage.setItem("name", data.name);

    if (data.role === "admin") {
      window.location.href = "admin/dashboard.html";
    } else {
      window.location.href = "employee/dashboard.html";
    }

  } catch (error) {
    console.error("Login Error:", error);
    alert("Server error. Try again later.");
  }
}

/* ================== PAGE PROTECTION ================= */
function protect(role) {
  const token = localStorage.getItem("token");
  const userRole = localStorage.getItem("role");

  if (!token || !userRole || userRole !== role) {
    window.location.href = "../login.html";
  }
}

/* ======================= LOGOUT ===================== */
function logout() {
  localStorage.clear();
  window.location.href = "../login.html";
}

/* =================== HELPERS ================= */

// For JSON APIs
function authHeader() {
  return {
    Authorization: "Bearer " + localStorage.getItem("token"),
    "Content-Type": "application/json"
  };
}

// For file upload (profile image)
function authHeaderMultipart() {
  return {
    Authorization: "Bearer " + localStorage.getItem("token")
  };
}

function getUserName() {
  return localStorage.getItem("name") || "User";
}
