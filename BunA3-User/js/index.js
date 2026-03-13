const baseURL = window.location.origin;
let latestOrders = [];
let currentOrderId = null; // Simpan order ID yg dipilih
const token = localStorage.getItem("token");


// Init eksekusi
(async function init() {
    if (!(await isTokenValid())) {
      alert("Session expired, silakan login ulang.");
      localStorage.clear();
      window.location.href = "/user/login.html";
      return;
    }
  
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mainAppLogic);
    }
    else {
      mainAppLogic();
    }
  })();


// Pengecekan token dan role
async function isTokenValid() {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  if (!token || role !== "user" && role !== "root") return false;

  try {
    const res = await fetch(`${window.location.origin}/api/auth/verify-token`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ===== WIB + Date-Chip helpers =====
function _toWIB(dLike){
  return new Date(new Date(dLike || Date.now())
    .toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
}
function _sameDay(a,b){
  return a.getFullYear()===b.getFullYear() &&
         a.getMonth()===b.getMonth() &&
         a.getDate()===b.getDate();
}
function _yesterdayOf(d){ const y = new Date(d); y.setDate(y.getDate()-1); return y; }

function formatClockWIB(dLike){
  const d = _toWIB(dLike);
  return d.toLocaleTimeString('id-ID',{ hour:'2-digit', minute:'2-digit', hour12:false });
}
function chipLabel(dLike){
  const d = _toWIB(dLike);
  const today = _toWIB(Date.now());
  const yest = _yesterdayOf(today);
  if (_sameDay(d,today)) return 'Hari ini';
  if (_sameDay(d,yest))  return 'Kemarin';
  return d.toLocaleDateString('id-ID',{ weekday:'short', day:'2-digit', month:'long', year:'numeric' });
}

// sisipkan chip tanggal ketika berganti hari
function insertDayChipIfNeeded(container, ref, dLike){
  const d = _toWIB(dLike);
  const key =
    `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

  if (ref.key === key) return;

  const row = document.createElement('div');
  row.className = 'chat-date-row';
  const chip = document.createElement('div');
  chip.className = 'chat-date-chip';
  chip.textContent = chipLabel(d);
  row.appendChild(chip);
  container.appendChild(row);

  ref.key = key;
}




// Load produk
async function loadProductCatalog() {
    const container = document.getElementById("produk-container");
    try {
      const res = await fetch(`${baseURL}/api/product`);
      const data = await res.json();
  
      if (!Array.isArray(data)) throw new Error("Data tidak valid");
  
      if (data.length === 0) {
        container.innerHTML = "<p class = 'text-muted'>Belum ada produk tersedia.</p>";
        return;
      }
  
      container.innerHTML = data.map(p => `
        <div class ="produk-card">
            <img src ="${p.gambar}" alt="${p.nama}">
            <h5>${p.nama}</h5>
            <p>Rp ${p.harga.toLocaleString()}</p>
            <p class="stok">Stok: ${p.stok}</p>
            <p>${p.deskripsi}</p>
            <button onclick="addToCart('${p._id}')">Tambah</button>
        </div>
      `).join("");
    }
    catch (err) {
      container.innerHTML = "<p class='text-danger'>Gagal memuat produk.</p>";
    }
  }
  


// tombol tambah ke keranjang
window.addToCart = async function(productId) {
  if (!(await isTokenValid())) {
    alert("Session expired, silakan login ulang!");
    localStorage.clear();
    return window.location.href = "/user/login.html";
  }
  try {
    const res = await fetch(`${baseURL}/api/cart/add`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`
      },
      body: JSON.stringify({ productId })
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.message || "Gagal tambah keranjang");

    alert("Berhasil tambah ke keranjang");
    updateCartCount();
  }
  catch (err) {
    alert("❌ " + err.message);
  }
}

// Update jumlah pesanan aktif
async function updateOrderCount() {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${baseURL}/api/order`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const result = await res.json();
      const orders = result.orders;
      
      console.log("🔥 Orders Response:", orders);

      if (Array.isArray(orders)) {
        const activeCount = orders.filter(o => o.status === "pending").length;
        document.getElementById("orderCount").textContent = activeCount;
      }
    } catch (err) {
      console.error("❌ Gagal update jumlah pesanan", err);
    }
  }
  

// Update tombol cek keranjang
async function updateCartCount() {
    const token = localStorage.getItem("token");
    try {
        const res = await fetch(`${baseURL}/api/cart`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        const data = await res.json();
        if(res.ok) {
            document.getElementById("cartCount").textContent = data.count || 0;
        }
    }
    catch (err) {
        console.error("❌ Gagal update jumlah keranjang", err);
    }
}

// Ambil isi keranjang dan tampilkan ke floating panel
async function renderCartPanel() {
    document.getElementById("orderPanel").classList.remove("active"); // Tutup pesanan aktif
    const token = localStorage.getItem("token");
    const panel = document.getElementById("cartPanel");
    const itemsContainer = document.getElementById("cartItems");
    const baseURL = window.location.origin;
    itemsContainer.innerHTML = "<p class='text-muted'>Loading...</p>";

    try {
        const res = await fetch(`${baseURL}/api/cart`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        const data = await res.json();

        if(data.items.length === 0) {
            itemsContainer.innerHTML = "<p class='text-muted'>Keranjang kosong.</p>";
            panel.classList.add("active"); // tetap buka panel walau kosong
            return;
        }
        

        itemsContainer.innerHTML = data.items.map(item => `
            <div class="cart-item" data-product="${item.productId}">
              <div><strong>${item.nama}</strong></div>
              <div>
                <img src="${item.gambar}" alt="${item.qty}" style="max-width: 60px; border-radius: 6px;">
              </div>
              <div style="margin: 5px 0;">
                <button onclick="changeQty('${item.productId}', -1)">➖</button>
                <span class="qty-count" style="margin: 0 8px">${item.qty}</span>
                <button onclick="changeQty('${item.productId}', 1)">➕</button>
                <button onclick="updateQty('${item.productId}', 0)" style="margin-left:10px; color:red">❌</button>
              </div>
              <div>Rp ${item.harga.toLocaleString()}</div>
              <div>
                <textarea class="note-input" data-note-for="${item.productId}" placeholder="Catatan (opsional)..." style="width:100%; margin-top:6px; border-radius:6px;"></textarea>
              </div>
            </div>
          `).join("");
          
    }
    catch (err) {
        itemsContainer.innerHTML = "<p class='text-muted'>Gagal ambil keranjang</p>";
    }
    
    panel.classList.add("active");
}

// Tutup panel apabila klik diluar
window.addEventListener("click", function(e) {
  const cartPanel = document.getElementById("cartPanel");
  const orderPanel = document.getElementById("orderPanel");
  const chatBox = document.getElementById("chatBox");
  const chatToggle = document.getElementById("chatToggle");

  // Tutup keranjang
  if (!cartPanel.contains(e.target) && !e.target.closest(".stat-box")) {
    cartPanel.classList.remove("active");
  }

  // Tutup pesanan
  if (!orderPanel.contains(e.target) && !e.target.closest(".stat-box")) {
    orderPanel.classList.remove("active");
  }

  // Tutup chat (kecuali tombol toggle atau chatBox sendiri)
  if (
    chatBox.style.display === "flex" &&
    !chatBox.contains(e.target) &&
    !e.target.closest("#chatToggle")
  ) {
    chatBox.style.display = "none";
    clearInterval(window.chatInterval); // kalau disimpan global
  }
});


// Event klik stat-box (keranjang)
    window.addEventListener("DOMContentLoaded", () => {
        document.getElementById("statOrder").addEventListener("click", renderOrderPanel);
        document.getElementById("closeCartPanel").addEventListener("click", () => {
        document.getElementById("cartPanel").classList.remove("active");
    });
        document.getElementById("closeOrderPanel").addEventListener("click", () => {
        document.getElementById("orderPanel").classList.remove("active");
    });

    const statBoxes = document.querySelectorAll(".stat-box");
    statBoxes.forEach(box => {
        if(box.textContent.includes("keranjang")) {
            box.addEventListener("click", renderCartPanel);
        }
    });
    
    // Scroll handler untuk sembunyi/munculkan statbox
    const statsSection = document.querySelector(".stats");

    window.addEventListener("scroll", () => {
      const scrolled = window.scrollY;
    
      if (scrolled > 100) {
        statsSection.classList.add("fixed");
        document.body.classList.add("with-fixed-stats");
      } else {
        statsSection.classList.remove("fixed");
        document.body.classList.remove("with-fixed-stats");
      }
      
    });
    
      // Handel tab klik
      const tabs = document.querySelectorAll(".order-tab");
      tabs.forEach(tab => {
          tab.onclick = () => {
              tabs.forEach(t => t.classList.remove("active"));
              tab.classList.add("active");
              const status = tab.dataset.tab;
              renderFilteredOrders(latestOrders, status);
          };
      }); 
      
(function initImageZoom(){
  if (window.__imgZoomReady) return; // hindari double-init
  window.__imgZoomReady = true;

  // inject overlay sekali
  const overlay = document.createElement('div');
  overlay.id = 'imgZoomOverlay';
  overlay.innerHTML = `
    <div class="zoom-toolbar">
      <button id="zoomClose" aria-label="Tutup">✕</button>
    </div>
    <img id="zoomImg" alt="Preview">
  `;
  document.body.appendChild(overlay);

  const imgEl = overlay.querySelector('#zoomImg');
  const closeBtn = overlay.querySelector('#zoomClose');

  let scale = 1, tx = 0, ty = 0;
  let dragging = false, lastX = 0, lastY = 0;

  function applyTransform(){
    imgEl.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  }
  function open(src){
    imgEl.src = src;
    scale = 1; tx = 0; ty = 0; applyTransform();
    overlay.classList.add('active');
    document.body.classList.add('no-scroll');
  }
  function close(){
    overlay.classList.remove('active');
    document.body.classList.remove('no-scroll');
  }

  // Delegasi: klik pada gambar bukti di mana pun
  document.addEventListener('click', (e) => {
    const target = e.target.closest('.bukti-img, [data-zoom-src]');
    if (!target) return;
    e.preventDefault();
    const src = target.getAttribute('data-zoom-src') || target.getAttribute('src');
    if (src) open(src);
  });

  // Tutup bila klik area gelap
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  // Zoom dengan double-click / double-tap
  imgEl.addEventListener('dblclick', () => {
    scale = (scale === 1) ? 2 : 1;
    tx = 0; ty = 0; applyTransform();
  });

  // Zoom dengan wheel
  imgEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    const step = e.deltaY > 0 ? -0.2 : 0.2;
    const next = Math.max(1, Math.min(5, scale + step));
    scale = next;
    if (scale === 1){ tx = 0; ty = 0; }
    applyTransform();
  }, { passive: false });

  // Drag saat di-zoom (mouse)
  imgEl.addEventListener('mousedown', (e) => {
    if (scale <= 1) return;
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    imgEl.classList.add('grabbing');
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    tx += dx; ty += dy; applyTransform();
  });
  window.addEventListener('mouseup', () => {
    dragging = false; imgEl.classList.remove('grabbing');
  });

  // Drag saat di-zoom (touch)
  imgEl.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1 && scale > 1){
      dragging = true; lastX = e.touches[0].clientX; lastY = e.touches[0].clientY;
    }
  }, { passive: true });
  imgEl.addEventListener('touchmove', (e) => {
    if (!dragging) return;
    const t = e.touches[0];
    const dx = t.clientX - lastX;
    const dy = t.clientY - lastY;
    lastX = t.clientX; lastY = t.clientY;
    tx += dx; ty += dy; applyTransform();
    e.preventDefault();
  }, { passive: false });
  imgEl.addEventListener('touchend', () => { dragging = false; });

})();

});

// Update qty keranjang
window.updateQty = async function(productId, qty) {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${baseURL}/api/cart/update`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ productId, qty })
      });
  
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal update qty");
  
      // ✅ Update hanya jumlah dan subtotal di DOM
      const itemEl = document.querySelector(`[data-product='${productId}']`);
      if (itemEl) {
        if (qty === 0) {
          itemEl.remove(); // hapus elemen dari DOM
        } else {
          itemEl.querySelector(".qty-count").textContent = qty;
        }
      }
  
      await updateCartCount();
    } catch (err) {
      alert("❌ " + err.message);
    }
  }
  
  window.changeQty = function(productId, delta) {
    const itemEl = document.querySelector(`[data-product='${productId}']`);
    const qtySpan = itemEl?.querySelector(".qty-count");
    if (!qtySpan) return;
  
    const currentQty = parseInt(qtySpan.textContent) || 0;
    const newQty = currentQty + delta;
    if (newQty < 0) return;
  
    updateQty(productId, newQty);
  };
  


// Fungsi dummy checkout
window.checkoutCart = async function () {
    const token = localStorage.getItem("token");
  
    try {
      const res = await fetch(`${baseURL}/api/cart`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
  
      const globalNote = document.getElementById("globalNote")?.value.trim() || "";
      const itemsWithNotes = data.items.map(item => {
        const noteInput = document.querySelector(`.note-input[data-note-for="${item.productId}"]`);
        return {
          productId: item.productId,
          qty: item.qty,
          catatan: noteInput?.value.trim() || "",
          gambar: item.gambar
        };
      });
  
      const orderData = {
        items: itemsWithNotes,
        catatanPelanggan: globalNote
      };
  
      const checkoutRes = await fetch(`${baseURL}/api/order/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(orderData)
      });
  
      const result = await checkoutRes.json();
      if (!checkoutRes.ok) throw new Error(result.message || "Gagal checkout");
  
      alert("Pesanan berhasil dikirim!");
      await updateCartCount();
      await renderCartPanel(); //render keranjang
      await loadProductCatalog(); //render produk
      await updateOrderCount(); //render pesanan aktif

    }
    catch (err) {
      alert("❌ " + err.message);
    } 
    document.getElementById("cartPanel").classList.remove("active");
  };

// Tampilkan panel pesanan
    async function renderOrderPanel () {
    document.getElementById("cartPanel").classList.remove("active"); // Tutup keranjang
    const token = localStorage.getItem("token");
    const panel = document.getElementById("orderPanel");
    const content = document.getElementById("orderContent");

    // Reset tab ke "Aktif" (pending)
    document.querySelectorAll(".order-tab").forEach(tab => {
      if (tab.dataset.tab === "pending") {
        tab.classList.add("active");
      } else {
        tab.classList.remove("active");
      }
    })

    panel.classList.add("active");
    content.innerHTML = "<p class='text-muted'>Memuat pesanan...</p>";

    try {
        const res = await fetch(`${baseURL}/api/order`, {
            headers: { Authorization : `Bearer ${token}` }
        });
        if (!res.ok) throw new Error("Gagal ambil data");

        const result = await res.json();
        const orders = result.orders;
        latestOrders = orders;
        

        if(!Array.isArray(orders) || orders.length === 0) {
            content.innerHTML = "<p class='text-muted'>Belum ada pesanan...</p>";
            return;
        }

        // Render awal hanya status 'pending'
        renderFilteredOrders(latestOrders, 'pending');


        renderFilteredOrders(orders, 'pending'); // default
        panel.classList.add("active");
    }
    catch (err) {
        content.innerHTML = "<p class='text-danger'>Gagal ambil data pesanan.</p>";
    }
};


// Fungsi render pesanan
function renderFilteredOrders(data, status) {
    const content = document.getElementById("orderContent");
    const panel = document.getElementById("orderPanel"); // ✅ tambahin ini
    const filtered = data.filter(o => o.status === status);
    if (filtered.length === 0) {
      content.innerHTML = "<p class='text-muted'>Belum ada pesanan dengan status ini.</p>";
      panel.classList.add("active"); // ✅ tambahkan ini supaya tetap buka panel
      return;
    }
    
    content.innerHTML = filtered.map(order => `
        <div class="order-card-modern">
          <div class="order-header">
            <strong>Tanggal:</strong> ${new Date(order.createdAt).toLocaleString()}
          </div>
          <div class="order-items">
          ${order.items.map(item => `
            <div class="order-item">
              <div style="flex: 1">
                <strong>${item.nama}</strong> x${item.qty}
                <div>
                <img src="${item.gambar}" alt="${item.nama}" style="max-width: 60px; border-radius: 6px;">
                </div>
                ${item.catatan ? `<div class="item-note">📝 ${item.catatan}</div>` : ""}
              </div>
              <div>Rp ${item.harga.toLocaleString()}</div>
            </div>
          `).join("")}
          
          </div>
          <div class="order-total">
            <strong>Total:</strong> Rp ${order.total.toLocaleString()}
          </div>
          ${order.catatanPelanggan ? `<div class="order-note">📌 <em>${order.catatanPelanggan}</em></div>` : ""}
                <p><strong>Status:</strong> <span class="badge ${order.status}">${order.status}</span></p>
                          <div class="order-proof mt-3">
                  <strong>Bukti Pembayaran:</strong><br>
                  ${order.buktiBayar 
                    ? `<img src="/uploads/bukti/${order.buktiBayar}" class="bukti-img" alt="gambar bukti bayar">` 
                    : "<em>(Belum ada)</em>"}
                </div>
          ${status === "pending" ? `
            <div class="order-actions">
              <button onclick="cancelOrder('${order._id}')" class="btn-cancel">Batalkan</button>
              <button onclick="openUploadModal('${order._id}')" class="btn-upload">Upload Bukti</button>
            </div>
          ` : ""}
          ${status === "cancelled" && order.alasanBatal ? `
            <div class="order-note" style="color: red;">
              ❌ <strong>Alasan Pembatalan:</strong> ${order.alasanBatal}
            </div>
          ` : ""}
        </div>
      `).join("");      
  }
  
// Fungsi buka modal upload bukti pembayaran
window.openUploadModal = function(orderId) {
  currentOrderId = orderId;
  document.getElementById("uploadModal").style.display = "block";
  document.getElementById("buktiInput").value = "";
  document.getElementById("buktiPreview").src = "";

  // Tambahkan info pembayaran (opsional bisa diambil dari DB nanti)
  const paymentInfo = `
    <p><strong>Total Pembayaran:</strong> <span id="totalBayarText">Rp -</span></p>
    <p><strong>Bayar ke:</strong><br>
    QRIS/Transfer ke: <strong>0812-3456-7890</strong> (a.n. <em>Bunda A3</em>)</p>
    <p class="text-muted" style="font-size: 0.9rem;">Setelah bayar, upload bukti di bawah yaa~</p>
  `;
  document.getElementById("uploadInfo").innerHTML = paymentInfo;

  // Ambil data order buat total bayar
  fetch(`${baseURL}/api/order`, {
    headers: { Authorization: `Bearer ${token}` }
  })
    .then(res => res.json())
    .then(data => {
      const order = data.orders.find(o => o._id === orderId);
      if (order) {
        document.getElementById("totalBayarText").textContent = `Rp ${order.total.toLocaleString()}`;
      }
    })
    .catch(err => {
      console.error("❌ Gagal ambil total bayar", err);
    });
};


// Fungsi close modal upload bukti pembayaran
window.closeModal = function() {
  document.getElementById("uploadModal").style.display = "none";
}

// Preview gambar sebelum upload
document.getElementById("buktiInput").addEventListener("change", function() {
  const file = this.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      document.getElementById("buktiPreview").src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
});

// Upload gambar ke backend
document.getElementById("uploadBuktiBtn").addEventListener("click", async () => {
  const file = document.getElementById("buktiInput").files[0];
  if (!file) return alert("Pilih file terlebih dahulu");

  const formData = new FormData();
  formData.append("buktiBayar", file);

  try {
    const res = await fetch(`${baseURL}/api/order/${currentOrderId}/upload-bukti`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    const data = await res.json();
    if(!res.ok) throw new Error(data.message || "Upload gagal");

    alert("Bukti pembayaran berhasil diupload");
    closeModal();
    await renderOrderPanel();//refresh panel pesanan
  }
  catch (err) {
    alert("❌ " + err.message);
  }
});

// Fungsi batalkan order
window.cancelOrder = async function (orderId) {
    const reason = prompt("Alasan pembatalan:");
    if(!reason) return;

    const token = localStorage.getItem("token");
    try {
        const res = await fetch(`${baseURL}/api/order/${orderId}/cancel`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ reason })
        });

        const data = await res.json();
        if(!res.ok) throw new Error(data.message || "Gagal membatalkan pesanan");

        alert("Pesanan dibatalkan");
        await renderOrderPanel();     // Refresh order panel
        await loadProductCatalog();
    }
    catch (err) {
        alert("❌ " + err.message);
    }
    await updateOrderCount();
}

async function mainAppLogic() {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  if (!(await isTokenValid())) {
    alert("Session expired, silakan login ulang.");
    localStorage.clear();
    return window.location.href = "/user/login.html";
  }

  // Setup toggle profile dropdown
  const avatar = document.getElementById("avatar");
  const username = document.getElementById("username");
  const dropdown = document.getElementById("dropdownMenu");
  const profileName = document.getElementById("profileName");
  const peran = document.getElementById("role");

  avatar.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdown.classList.toggle("active");
  });
  username.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdown.classList.toggle("active");
  });

  document.addEventListener("click", () => {
    dropdown.classList.remove("active");
  });

  // Fetch user data (example)
  try {
    const res = await fetch("/api/auth/verify-token", {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${localStorage.getItem("token")}`
      }
    });
    const data = await res.json();
    if (res.ok && data.user) {
      console.log("🔍 User data:", data.user);

      profileName.textContent = data.user.nama;
      peran.textContent = data.user.role;
      console.log("👁 profileName visible?", window.getComputedStyle(profileName).display);

      const _av = data.user.avatar || "";
      const _safe = _av.startsWith("/") ? _av : "/" + _av;   // <- tambahin slash kalau belum ada
      const avatarUrl = `/user${_safe}?t=${Date.now()}`;
      document.getElementById("avatar").src = avatarUrl;
      document.getElementById("avatarLarge").src = avatarUrl;
      username.textContent = data.user.nama;

      // Tambahkan tombol edit overlay di avatar jika data user valid
      const editIcon = document.createElement("div");
      editIcon.id = "editPhotoBtn";
      editIcon.style.position = "absolute";
      editIcon.style.bottom = "0";
      editIcon.style.right = "0";
      editIcon.style.cursor = "pointer";
      editIcon.title = "Ganti Foto Profil";
      avatar.parentElement.style.position = "relative";
      avatar.parentElement.appendChild(editIcon);

      editIcon.addEventListener("click", (e) => {
        e.stopPropagation();
        document.getElementById("avatarInput").click();
      });

      document.getElementById("editIcon").addEventListener("click", (e) => {
  e.stopPropagation();
  document.getElementById("avatarInput").click();
});

    }
  } catch (err) {
    console.error("Gagal memuat info user", err);
  }


avatarInput.addEventListener("change", async function () {
  const file = this.files[0];
  if (!file) return;

  const formData = new FormData();
  formData.append("avatar", file);

  try {
    const token = localStorage.getItem("token");
    const res = await fetch("/api/auth/upload-avatar", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    });

    const data = await res.json();
    if (!res.ok) return alert(data.message || "Gagal upload avatar");

    // data.avatar bisa "assets/img/..." atau "/assets/img/..."
    const _av = data.avatar || "";
    const _safe = _av.startsWith("/") ? _av : "/" + _av;
    const avatarUrl = `/user${_safe}?t=${Date.now()}`;
    avatar.src = avatarUrl;
    avatarLarge.src = avatarUrl;
  } catch (err) {
    alert("Upload gagal: " + err.message);
  }
});


  // Logout Handler
  document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.clear();
    window.location.href = "/user/login.html";
  });

  // Fetch Produk dan render ke .product-grid
  const container = document.getElementById("produk-container");
  try {
    const res = await fetch(`${baseURL}/api/product`);
    const data = await res.json();

    if (!Array.isArray(data)) throw new Error("Data tidak valid");

    if (data.length === 0) {
      container.innerHTML = "<p class = 'text-muted'>Belum ada produk tersedia.</p>";
      return;
    }

    container.innerHTML = data.map(p => `
      <div class ="produk-card">
          <img src ="${p.gambar}" alt="${p.nama}">
          <h5>${p.nama}</h5>
          <p>Rp ${p.harga.toLocaleString()}</p>
          <p class="stok">Stok: ${p.stok}</p>
          <p>${p.deskripsi}</p>
          <button onclick="addToCart('${p._id}')">Tambah</button>
      </div>
      `).join("");
  }
  catch (err) {
    console.error(err);
    container.innerHTML = "<p class='text-danger'>Gagal memuat produk.</p>";
  }

  // Chat Admin Toggle
  const chatToggle = document.getElementById("chatToggle");
  const chatBox = document.getElementById("chatBox");
  const closeChat = document.getElementById("closeChat");
  const chatMessages = document.getElementById("chatMessages");
  const chatInput = document.getElementById("chatInput");
  const sendChatBtn = document.getElementById("sendChatBtn");
  let chatInterval;

  // Load chat history saat box dibuka
  chatToggle.onclick = async () => {
    chatBox.style.display = "flex";
    await loadChatHistory();
    chatInterval = setInterval(loadChatHistory, 3000);
  };

  closeChat.onclick = () => {
    chatBox.style.display = "none";
    clearInterval(chatInterval);
  };

  let isFirstOpen = true;
  let isAtBottom = true;
  chatMessages.addEventListener("scroll", () => {
    const tolerance = 10;
    isAtBottom = chatMessages.scrollTop + chatMessages.clientHeight >= chatMessages.scrollHeight - tolerance;
  });

  function formatWIB(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta"
  });
}

function formatTanggalWIB(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta"
  });
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}


async function loadChatHistory() {
  try {
    const res = await fetch(`${baseURL}/api/chat/history`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();

    // urutkan paling lama → terbaru
    data.sort((a,b) => new Date(a.timestamp || a.createdAt || a.time || 0)
                     - new Date(b.timestamp || b.createdAt || b.time || 0));

    chatMessages.innerHTML = "";
    let prevDateRef = { key: null };

    data.forEach(c => {
      const when = c.timestamp || c.createdAt || c.time || Date.now();
      insertDayChipIfNeeded(chatMessages, prevDateRef, when);

      const msg = document.createElement("div");
      msg.classList.add("bubble", c.senderRole === "user" ? "user" : "admin");
      msg.innerHTML = `
        <div>${escapeHtml(c.message || "")}</div>
        <div class="bubble-time">${formatClockWIB(when)}</div>
      `;
      chatMessages.appendChild(msg);
    });

    if (isFirstOpen || isAtBottom) {
      chatMessages.scrollTop = chatMessages.scrollHeight;
      isFirstOpen = false;
    }
  }
  catch (err) {
    chatMessages.innerHTML = "<p class='text-muted'>Gagal ambil chat</p>";
  }
}


  // Kirim Pesan (klik tombol / tekan Enter)
async function sendMessage() {
  const message = chatInput.value.trim();
  if (!message) return;

  sendChatBtn.disabled = true;
  try {
    const res = await fetch(`${baseURL}/api/chat/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ message })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Gagal kirim pesan");

    chatInput.value = "";
    // paksa scroll ke bawah setelah kirim
    isFirstOpen = true;
    await loadChatHistory();
  } catch (err) {
    alert(err.message || "Gagal kirim pesan");
  } finally {
    sendChatBtn.disabled = false;
    chatInput.focus();
  }
}

// klik tombol
sendChatBtn.onclick = sendMessage;

// tekan Enter untuk kirim (Shift+Enter = baris baru, kalau mau Enter selalu kirim, hapus !e.shiftKey)
chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});


  // panggil update keranjang
  await updateCartCount();
  await updateOrderCount();
}
