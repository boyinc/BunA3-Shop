

// ============ LOGIN HANDLER ============
console.log("🚀 login.js loaded on:", window.location.pathname)
const token = localStorage.getItem("token");
const role = localStorage.getItem("role");
console.log("token:", token, "role: ", role);

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
  
      const username = document.querySelector("#username").value.trim();
      const password = document.querySelector("#password").value.trim();
  
      if (!username || !password) {
        alert("Username dan Password tidak boleh kosong.");
        return;
      }
  
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password })
        });
  
        const data = await res.json();
  
        if (!res.ok) {
          alert(data.message || "Username atau Password salah");
          return;
        }
  
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.role);
  
        if (data.role === "admin" || data.role === "root" && data.token) {
          alert("Login berhasil");
          window.location.href = "/admin/index.html";
        } else {
          alert("Akses hanya untuk admin.");
        }
      } catch (err) {
        alert("Gagal Login: " + err.message);
      }
    });
  });
  