// ============ TOGGLE SIDEBAR (HP mode) ============
const toggleBtn = document.getElementById("toggleSidebar");
const sidebar = document.getElementById("sidebar");
const baseURL = window.location.origin;

if (toggleBtn) {
  toggleBtn.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });
}

// ============ DASHBOARD LOGIC ============
document.addEventListener("DOMContentLoaded", async () => {
  console.log("✅ dashboard.js loaded");

  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  console.log("🔐 Token dari localStorage:", token);
  console.log("🎭 Role dari localStorage:", role);
  
  if (!token || role !== "admin" && role !== "root") {
    console.warn("⛔ Token kosong atau role bukan admin (localStorage)");
    return window.location.href = "login.html";
  }
  
  try {
    const verifyRes = await fetch(`${baseURL}/api/auth/verify-token`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const verifyData = await verifyRes.json();
    console.log("📡 Status verify-token:", verifyRes.status);
  
    if (!verifyRes.ok) {
      console.warn("❌ Token tidak valid (verifyRes bukan OK)");
      return window.location.href = "login.html";
    }
  
    if (!verifyData.user) {
      console.warn("❌ Data user kosong di verify-token response");
      return window.location.href = "login.html";
    }
  
    if (verifyData.user.role !== "admin" && verifyData.user.role !== "root") {
      console.warn("⛔ Role bukan admin:", verifyData.user.role);
      return window.location.href = "login.html";
    }
  
    console.log("✅ Verifikasi sukses, data user:", verifyData.user); 

    if (verifyRes.ok && verifyData.user) {
      // Foto profile admin dan Nama
        const username = document.getElementById("username");

        username.textContent = verifyData.user.nama;
        const avatarUrl = `/user${verifyData.user.avatar}?t=${Date.now()}`;
        document.getElementById("avatar").src = avatarUrl;
    }

    if (verifyData.user && verifyData.user.role === "admin" || verifyData.user.role === "root") {
      console.log("✅ Verifikasi sukses, data user:", verifyData.user);
    
      // 🔍 Ambil laporan admin
      const reportRes = await fetch(`${baseURL}/api/order/admin/report`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const reportData = await reportRes.json();
      console.log("📊 Report Data:", reportData);

      if (reportData.message === "Akses Ditolak!") {
        alert("Kamu bukan Admin!");
        return;
      }


      // 🧾 Tampilkan ke dashboard
      document.getElementById("totalOrder").innerText = reportData.totalOrders;
      document.getElementById("totalIncome").innerText =
      `Rp ${reportData.totalRevenue?.toLocaleString("id-ID") || 0}`;
      document.getElementById("newOrder").innerText = reportData.pendingCount;
      document.getElementById("paidOrder").innerText = reportData.paidCount;
      document.getElementById("completedOrder").innerText = reportData.completedCount;
      document.getElementById("cancelledOrder").innerText = reportData.cancelledCount;
    
// ============ Update Chat Badge Sidebar ============
async function updateChatBadge() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch(`${baseURL}/api/chat/unread-count`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();

const badge = document.getElementById("chat-badge");
if (res.ok && data.total > 0) {
  badge.textContent = data.total;
  badge.style.display = "inline-block"; // kalau pakai CSS biasa
  // badge.classList.remove("d-none"); // kalau pakai Bootstrap
} else {
  badge.style.display = "none";
}

  } catch (err) {
    console.error("❌ Gagal ambil chat unread count:", err);
  }
}
    
      updateChatBadge();
      setInterval(updateChatBadge, 10000);
      
    } else {
      console.warn("⛔ Tidak memiliki akses admin");
      return window.location.href = "login.html";
    }
    
  } catch (err) {
    console.error("❌ Verifikasi gagal:", err);
  }

  // 🔓 Logout handler
  const logoutBtn = document.querySelector(".logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.clear();
      window.location.href = "login.html";
    });
  }
});
