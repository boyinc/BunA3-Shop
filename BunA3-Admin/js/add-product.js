document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    const baseURL = window.location.origin;

    if(!token || role !== "admin" && role !== "root") {
        alert("Akses ditolak: hanya admin atau root yang boleh mengakses");
        return window.location.href = `${baseURL}/admin/login.html`;
    }
    
    const form = document.getElementById("add-product-form");
    const status = document.getElementById("status");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        status.textContent = "";

        const nama = document.getElementById("nama").value.trim();
        const harga = parseInt(document.getElementById("harga").value.trim());
        const stok = parseInt(document.getElementById("stok").value.trim());
        const kategori = document.getElementById("kategori").value.trim();
        const gambar = document.getElementById("gambar").files[0];
        const deskripsi = document.getElementById("deskripsi").value.trim();

        if(!nama || isNaN(harga)) {
            return status.textContent = "⚠️ Nama dan Harga harus diisi dengan benar.";
        }

        const formData = new FormData;
        formData.append("nama", nama);
        formData.append("harga", harga);
        formData.append("stok", stok);
        formData.append("kategori", kategori);
        if (gambar) formData.append("gambar", gambar);
        if (deskripsi) formData.append("deskripsi", deskripsi);

        try {
        const res = await fetch(`${baseURL}/api/product/add`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: formData
        });

        const data = await res.json();
        if(!res.ok) {
            status.textContent = data.message || "❌ Gagal menambahkan produk.";
            return;
        }

        status.textContent = "✅ Produk berhasil ditambahkan!";
        form.reset();
        }
        catch (err) {
            status.textContent = "❌ Error: " + err.message;
        }
    });
});