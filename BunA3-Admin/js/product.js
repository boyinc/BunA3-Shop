// ============ TOGGLE SIDEBAR (HP mode) ============
const toggleBtn = document.getElementById("toggleSidebar");
const sidebar = document.getElementById("sidebar");
const baseURL = window.location.origin;

if (toggleBtn) {
  toggleBtn.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });
}

// ============ Update Chat Badge Sidebar ============
async function updateChatBadge() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch(`${baseURL}/api/chat/unread-count`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();

const badge = document.getElementById("chat-badge");
console.log("badge:", document.getElementById("chat-badge"));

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
    setInterval(updateChatBadge, 3000); // update setiap 3 detik

document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    const baseURL = window.location.origin;
  
    // Validasi Akses
    if (!token || (role !== "admin" && role !== "root")) {
      localStorage.clear();
      return window.location.href = "/admin/index.html";
    }
    
    
        // Foto profile admin dan Nama
    const verifyRes = await fetch(`${baseURL}/api/auth/verify-token`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const verifyData = await verifyRes.json();
    console.log("📡 Status verify-token:", verifyRes.status);
    if (verifyRes.ok && verifyData.user) {
        const username = document.getElementById("username");

        username.textContent = verifyData.user.nama;
        const avatarUrl = `/user${verifyData.user.avatar}?t=${Date.now()}`;
        document.getElementById("avatar").src = avatarUrl;
    }
    
    const produkBody = document.getElementById("produkBody");
  
    try {
      const res = await fetch("/api/product", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
  
      const data = await res.json();
  
      if (!res.ok) {
        produkBody.innerHTML = `<tr><td colspan="5">Gagal memuat data produk.</td></tr>`;
        return;
      }
  
      if (!Array.isArray(data) || data.length === 0) {
        produkBody.innerHTML = `<tr><td colspan="5" class="text-center text-muted">Belum ada produk ditambahkan.</td></tr>`;
        return;
      }
  
      // Render data ke tabel
      produkBody.innerHTML = "";
      data.forEach((produk, i) => {
        const tr = document.createElement("tr");
        tr.dataset.id = produk._id;
        tr.dataset.original = JSON.stringify(produk);

  
        tr.innerHTML = `
          <td>${i + 1}</td>
          <td><img src="${produk.gambar || '/user/img/menu/mie-jebew.jpg'}" alt="${produk.nama}" style="height: 50px;"></td>
          <td>${produk.nama}</td>
          <td>Rp ${produk.harga.toLocaleString()}</td>
          <td>${produk.stok}</td>
          <td>${produk.deskripsi}</td>
          <td>${produk.kategori}</td>
          <td>
            <button class="btn btn-sm btn-primary me-1" onclick="editProduk('${produk._id}')">Edit</button>
            <button class="btn btn-sm btn-danger" onclick="hapusProduk('${produk._id}')">Hapus</button>
          </td>
        `;
  
        produkBody.appendChild(tr);
      });
    } catch (err) {
      produkBody.innerHTML = `<tr><td colspan="5">Terjadi kesalahan: ${err.message}</td></tr>`;
    }
  });
  
  // 🔧 Fungsi Edit & Hapus (placeholder, nanti diisi)
function editProduk(id) {
  const tr = document.querySelector(`tr[data-id='${id}']`);
  const data = JSON.parse(tr.dataset.original);

  tr.innerHTML = `
    <td></td>
    <td><input type="file" accept="image/*" id="editGambar"></td>
    <td><input class="form-control" id="editNama" value="${data.nama}"></td>
    <td><input class="form-control" id="editHarga" type="number" value="${data.harga}"></td>
    <td><input class="form-control" id="editStok" type="number" value="${data.stok}"></td>
    <td><input class="form-control" id="editDeskripsi" value="${data.deskripsi}"></td>
    <td>
      <select class="form-select" id="editKategori">
        <option value="Ready" ${data.kategori === "Ready" ? "selected" : ""}>Ready</option>
        <option value="PO" ${data.kategori === "PO" ? "selected" : ""}>PO</option>
      </select>
    </td>
    <td>
      <button class="btn btn-sm btn-success" onclick="simpanEdit('${id}')">Simpan</button>
      <button class="btn btn-sm btn-secondary" onclick="batalEdit('${id}')">Batal</button>
    </td>
  `;
}

async function simpanEdit(id) {
  const tr = document.querySelector(`tr[data-id='${id}']`);
  const formData = new FormData();

  const file = tr.querySelector("#editGambar").files[0];
  if (file) formData.append("gambar", file);
  formData.append("nama", tr.querySelector("#editNama").value);
  formData.append("harga", tr.querySelector("#editHarga").value);
  formData.append("stok", tr.querySelector("#editStok").value);
  formData.append("deskripsi", tr.querySelector("#editDeskripsi").value);
  formData.append("kategori", tr.querySelector("#editKategori").value);

  try {
    const token = localStorage.getItem("token");
    const res = await fetch(`/api/product/${id}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    const result = await res.json();
    if (!res.ok) return alert(result.message || "Gagal update produk");

    alert("✅ Produk berhasil diupdate!");
    location.reload();
  } catch (err) {
    alert("❌ Error saat menyimpan: " + err.message);
  }
}

function batalEdit(id) {
  const tr = document.querySelector(`tr[data-id='${id}']`);
  const data = JSON.parse(tr.dataset.original);
  const i = [...tr.parentElement.children].indexOf(tr);

  tr.innerHTML = `
    <td>${i + 1}</td>
    <td><img src="${data.gambar}" alt="${data.nama}" style="height: 50px;"></td>
    <td>${data.nama}</td>
    <td>Rp ${data.harga.toLocaleString()}</td>
    <td>${data.stok}</td>
    <td>${data.deskripsi}</td>
    <td>${data.kategori}</td>
    <td>
      <button class="btn btn-sm btn-primary me-1" onclick="editProduk('${id}')">Edit</button>
      <button class="btn btn-sm btn-danger" onclick="hapusProduk('${id}')">Hapus</button>
    </td>
  `;
}
  
  async function hapusProduk(id) {
    const konfirmasi = confirm("Yakin ingin menghapus produk ini?");
    if (!konfirmasi) return;
  
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/product/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
  
      const data = await res.json();
      if (res.ok) {
        alert("Produk berhasil dihapus");
        location.reload();
      } else {
        alert(data.message || "Gagal menghapus produk.");
      }
    } catch (err) {
      alert("Error: " + err.message);
    }
  }
  
    // Logout handler
    const logoutBtn = document.querySelector(".logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        localStorage.clear();
        window.location.href = "login.html";
      });
    }