document.addEventListener("DOMContentLoaded", async () => {
  console.log("🔥 Guest script loaded");
  const container = document.getElementById("produk-container");

  try {
    const res = await fetch("/api/product");
    const data = await res.json();

    if (!Array.isArray(data)) throw new Error("Data produk tidak valid");

    if (data.length === 0) {
      container.innerHTML = "<p class='text-center text-muted'>Belum ada produk yang ditambahkan.</p>";
      return;
    }

    container.innerHTML = data.map(p => `
        <div class="produk-card">
          <img src="${p.gambar || '/user/img/menu/mie-jebew.jpg'}" class="img-fluid produk-img" alt="${p.nama}" />
          <h5>${p.nama}</h5>
          <p class="text-muted">Rp ${p.harga.toLocaleString()}</p>
          <p class="stok">Stok: ${p.stok}</p>
          <p>${p.deskripsi}</p>
          <button class="btn btn-sm btn-outline-primary" onclick="addToCart('${p._id}', '${p.nama}', ${p.harga}, '${p.gambar}')">Tambah ke Keranjang</button>
        </div>
    `).join("");
  } catch (err) {
    console.error(err);
    container.innerHTML = "<p class='text-danger text-center'>Gagal memuat produk.</p>";
  }

  const cartButton = document.querySelector(".stat-box");
  if (cartButton) cartButton.addEventListener("click", (e) => {
    e.stopPropagation();
    renderCartPanel();
  });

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

  updateCartCount();
});

window.addToCart = function (id, nama, harga, gambar) {
  const cart = JSON.parse(localStorage.getItem("guestCart")) || [];
  const existing = cart.find(p => p.id === id);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id, nama, harga, gambar, qty: 1 });
  }

  localStorage.setItem("guestCart", JSON.stringify(cart));
  updateCartCount();
  alert("Produk ditambahkan ke keranjang");
};

function updateCartCount() {
  const cart = JSON.parse(localStorage.getItem("guestCart")) || [];
  document.getElementById("cartCount").textContent = cart.reduce((sum, item) => sum + item.qty, 0);
}

window.renderCartPanel = function () {
  const panel = document.getElementById("cartPanel");
  const itemsContainer = document.getElementById("cartItems");
  const cart = JSON.parse(localStorage.getItem("guestCart")) || [];

  if (cart.length === 0) {
    itemsContainer.innerHTML = "<p class='text-muted'>Keranjang kosong.</p>";
    panel.classList.add("active");
    return;
  }

  itemsContainer.innerHTML = cart.map(item => `
    <div class="cart-item" data-product="${item.id}">
      <div><strong>${item.nama}</strong></div>
      <div><img src="${item.gambar}" alt="${item.qty}" style="max-width: 60px; border-radius: 6px;"></div>
      <div style="margin: 5px 0;">
        <button onclick="changeQty('${item.id}', -1); event.stopPropagation();">➖</button>
        <span class="qty-count" style="margin: 0 8px">${item.qty}</span>
        <button onclick="changeQty('${item.id}', 1); event.stopPropagation();">➕</button>
        <button onclick="removeFromCart('${item.id}'); event.stopPropagation();" style="margin-left:10px; color:red">❌</button>
      </div>
      <div>Rp ${item.harga.toLocaleString()}</div>
    </div>
  `).join("");

  panel.classList.add("active");
};

window.changeQty = function (id, delta) {
  let cart = JSON.parse(localStorage.getItem("guestCart")) || [];
  const item = cart.find(i => i.id === id);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.id !== id);

  localStorage.setItem("guestCart", JSON.stringify(cart));
  renderCartPanel();
  updateCartCount();
};

window.removeFromCart = function (id) {
  let cart = JSON.parse(localStorage.getItem("guestCart")) || [];
  cart = cart.filter(i => i.id !== id);
  localStorage.setItem("guestCart", JSON.stringify(cart));
  renderCartPanel();
  updateCartCount();
};

window.checkoutCart = function () {
  const cart = JSON.parse(localStorage.getItem("guestCart")) || [];
  if (cart.length === 0) return alert("Keranjang kosong");

  const catatan = document.getElementById("globalNote")?.value.trim() || "";
  let pesan = "Halo Admin, saya ingin pesan:\n\n";

  cart.forEach(item => {
    pesan += `- ${item.nama} x${item.qty} (Rp ${item.harga.toLocaleString()})\n`;
  });

  pesan += `\nCatatan: ${catatan || "-"}`;

  const waUrl = `https://wa.me/6281234567890?text=${encodeURIComponent(pesan)}`;
  window.open(waUrl, "_blank");
};

window.addEventListener("click", function (e) {
  const cartPanel = document.getElementById("cartPanel");
  if (!cartPanel.contains(e.target) && !e.target.closest(".stat-box")) {
    cartPanel.classList.remove("active");
  }
});
