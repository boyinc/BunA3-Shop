console.log("🚀 pesanan.js loaded on:", window.location.pathname);

    const baseURL = window.location.origin;
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");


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
        setInterval(updateChatBadge, 3000); // update setiap 3 detik

    // Loader atau render data pesanan
    async function loadPesanan(statusFilter = "pending") {
        try {
            const res = await fetch(`${baseURL}/api/order`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            console.log("🧾 Response data:", data);
            

            const container = document.getElementById("daftar-pesanan");
            container.innerHTML = "";

            const orders = Array.isArray(data) ? data : data.orders;
            const filteredOrders = orders.filter(order => order.status === statusFilter);
            if (!filteredOrders || filteredOrders.length === 0) {
            container.innerHTML = "<p class='text-muted'>Belum ada pesanan masuk.</p>";
            return;
            }
            filteredOrders.forEach(order => {
                const div = document.createElement("div");
                div.className = "order-card border p-3 mb-3";
                div.innerHTML = `
                <div class="order-header mb-2">
                  <h5 class="mb-1">🧾 Pesanan</h5>
                  <p><strong>Nama:</strong> ${order.namaUser || "Tanpa Nama"}</p>
                  <p><strong>Status:</strong> <span class="badge ${order.status}">${order.status}</span></p>
                  <p><strong>Total:</strong> <span style="color: green">Rp ${order.total.toLocaleString()}</span></p>
                  <p><strong>Catatan:</strong>${order.catatanPelanggan ? `<p class="item-note">📝 ${order.catatanPelanggan}</p>` : ""}
                </div>
              
                <div class="order-items">
                  ${order.items.map(item => `
                    <div class="item-row">
                      <img src="${item.gambar}" alt="${item.nama}" class="item-img">
                      <div class="item-info">
                        <p><strong>${item.nama}</strong> x${item.qty}</p>
                        ${item.catatan ? `<p class="item-note">📝 ${item.catatan}</p>` : ""}
                      </div>
                    </div>
                  `).join("")}
                </div>
              
                <div class="order-proof mt-3">
                  <strong>Bukti Pembayaran:</strong><br>
                  ${order.buktiBayar 
                    ? `<img src="/uploads/bukti/${order.buktiBayar}" class="bukti-img" alt="gambar bukti bayar">` 
                    : "<em>(Belum ada)</em>"}
                </div>
              
                <div class="order-actions mt-3">
                  <button class="btn btn-success" onclick="ubahStatus('${order._id}', 'paid')">Sudah Dibayar</button>
                  <button class="btn btn-primary" onclick="ubahStatus('${order._id}', 'completed')">Selesai</button>
                  <button class="btn btn-danger" onclick="batalOrder('${order._id}')">Batalkan</button>
                </div>
              `;
              
                container.append(div);
            });
        }
        catch (err) {
            console.error("Gagal load pesanan:", err);
        }
    }

    // Fungsi ubah status
    async function ubahStatus(orderId, statusBaru) {
        const konfirmasi = confirm(`Yakin ubah status jadi '${statusBaru}'?`);
        if(!konfirmasi) return;

        try {
            const res = await fetch(`${baseURL}/api/order/${orderId}/status`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ status: statusBaru })
            });
            const data = await res.json();
            if (data.success) {
                alert("Status berhasil diubah!");
                loadPesanan(); //reload ulang
            }
            else {
                alert(data.message || "Gagal ubah status.");
            }
        }
        catch (err) {
            console.error(err);
            alert("Terjadi kesalahan.");
        }
    }

    // Fungsi batal order
    async function batalOrder(orderId) {
        const alasan = prompt("Masukkan alasan pembatalan");
        if(!alasan) return;

        try {
            const res = await fetch(`${baseURL}/api/order/${orderId}/cancel`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ reason: alasan })
            });

            const data = await res.json();
            if (data.success) {
                alert("Order berhasil dibatalkan");
                loadPesanan();
            }
            else {
                alert(data.message || "Gagal batalkan order");
            }
        }
        catch(err) {
            console.error(err);
            alert("Terjadi kesalahan saat membatalkan.");
        }
    }

    document.addEventListener("DOMContentLoaded", async () => {
        console.log("👀 token:", token, "role:", role);
        if(!token || role !== "admin" && role !== "root") {
            localStorage.clear();
            return window.location.href = "login.html";
        }

                // ============ TOGGLE SIDEBAR (HP mode) ============
    const toggleBtn = document.getElementById("toggleSidebar");
    const sidebar = document.getElementById("sidebar");

    if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
        sidebar.classList.toggle("open");
    });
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

        loadPesanan();
        const tabButtons = document.querySelectorAll("#order-tabs button");
        tabButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            tabButtons.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            const status = btn.dataset.tab;
            loadPesanan(status);
        });
        });


                // 🔓 Logout handler
        const logoutBtn = document.querySelector(".logout-btn");
        if (logoutBtn) {
            logoutBtn.addEventListener("click", () => {
            localStorage.clear();
            window.location.href = "login.html";
            });
        }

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