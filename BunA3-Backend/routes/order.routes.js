const express = require("express");
const router = express.Router();
const Order = require("../models/order");
const Cart = require("../models/cart");
const Product = require("../models/product");
const verifyToken = require("../middleware/verifyToken");
const multer = require("multer");
const path = require("path");
const User = require('../../BunA3-Backend/models/user');


// ✅ Checkout
router.post("/checkout", verifyToken, async (req, res) => {
    const { items, catatanPelanggan } = req.body;

    try {
        if(!items || items.length === 0) {
            return res.status(400).json({ message: "Item pesanan tidak boleh kosong" });
        }

        let total = 0;
        const orderItems = [];

        for (const item of items) {
            const { productId, qty, catatan } = item;
            const product = await Product.findById(productId);
            if(!product || product.stok < qty) {
                return res.status(400).json({ message: `stok tidak cukup untuk ${product?.nama || "produk tidak ditemukan"}` });
            }
            total += product.harga * qty;
            product.stok -= qty;
            await product.save();
            console.log("👉 Produk:", product.nama, "| Gambar:", product.gambar);

            orderItems.push({
                productId,
                nama: product.nama,
                harga: product.harga,
                qty,
                catatan,
                gambar: product.gambar
            });
        }

        const order = new Order({
            userId: req.user.id,
            items: orderItems,
            total,
            catatanPelanggan
        });

        await order.save();
        await Cart.findOneAndUpdate(
            { userId: req.user.id },
            { items: [], updatedAt: new Date() },
            { new: true } // ← tambahin opsi ini
          );

        res.status(201).json({ message: "Checkout Berhasil", order });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal checkout", error: err.message });
    }
});

// ✅ Riwayat order user
router.get("/", verifyToken, async (req, res) => {
    try {
        let orders;

        if (req.user.role === "admin" || req.user.role === "root") {
            orders = await Order.find().sort({ createdAt: -1 });
        } else {
            orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 });
        }
        
        const mappedOrders = orders.map(order => ({
            _id: order._id,
            namaUser: order.userId?.username || "Tanpa Nama",
            status: order.status,
            total: order.total,
            catatanPelanggan: order.catatanPelanggan,
            alasanBatal: order.alasanBatal,
            cancelledAt: order.cancelledAt,
            createdAt: order.createdAt,
            buktiBayar: order.buktiBayar || null,
            items: order.items.map(i => ({
              productId: i.productId,
              nama: i.nama,
              harga: i.harga,
              qty: i.qty,
              catatan: i.catatan,
              gambar: i.gambar?.startsWith('/') ? i.gambar : `/uploads/${i.gambar}`
            }))
          }));
          
        res.json({ orders: mappedOrders });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal ambil riwayat order", error: err.message });
    }
});

// ✅ Batalkan order
router.put("/:id/cancel", verifyToken, async (req, res) => {
    const {reason} = req.body;

    try{
        const order = await Order.findOne({ _id: req.params.id, userId: req.user.id });
        if(!order || order.status === "cancelled") {
            return res.status(404).json({ message: "Order tidak ditemukan atau sudah dibatalkan" });
        }

        for (const item of order.items) {
            const product = await Product.findById(item.productId);
            if(product){
                product.stok += item.qty;
                await product.save();
            }
        }

        order.status = "cancelled";
        order.alasanBatal = reason;
        order.cancelledAt = new Date();
        await order.save();

        res.json({ message: "Order dibatalkan" });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal batalkan order", error: err.message });
    }
});

// 📊 [Laporan Penjualan - Admin Only]
router.get("/admin/report", verifyToken, async (req, res) => {
    try {
        // ⛔ Cek role admin
        if (req.user.role !== "admin" && req.user.role !== "root") {
            return res.status(403).json({ message: "Akses Ditolak!" });
        }

        // ✅ Ambil semua order (baik yang completed maupun cancelled)
        const orders = await Order.find()
        .sort({ createdAt: -1 })
        .populate('userId', 'username');

        // 🧪 Debug total rusak
        orders.forEach(o => {
            if (typeof o.total !== "number") {
                console.warn("⚠️ Order total tidak valid:", o._id, o.total);
            }
        });

        const totalOrders = orders.length;
        const totalRevenue = orders
        .filter(o => ["paid", "completed"].includes(o.status) && typeof o.total === "number")
        .reduce((sum, o) => sum + o.total, 0);
      

        const cancelledOrders = orders.filter(o => o.status === "cancelled");
        const cancelledCount = cancelledOrders.length;
        const cancellReasons = cancelledOrders.map(o => o.alasanBatal).filter(Boolean);
        const recentOrders = orders.slice(0, 10);
        const pendingCount = orders.filter(o => o.status === "pending").length;
        const paidCount = orders.filter(o => o.status === "paid").length;
        const completedCount = orders.filter(o => o.status === "completed").length;



        res.json({
            totalOrders,
            totalRevenue,
            cancelledCount,
            cancellReasons,
            recentOrders, // Tetap ada
            // 🔽 tambahan baru
            pendingCount,
            paidCount,
            completedCount
        });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal mengambil laporan", error: err.message });
    }
});

// ✅ Ubah status pesanan (admin only)
router.put("/:id/status", verifyToken, async (req, res) => {
    try {
        if (req.user.role !== "admin" && req.user.role !== "root") {
            return res.status(403).json({ message: "Akses ditolak!" });
        }

        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: "Order tidak ditemukan" });

        order.status = req.body.status;
        await order.save();

        res.json({ success: true });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal update status", error: err.message });
    }
});

// ✅ Ambil semua order untuk admin
router.get("/admin/orders", verifyToken, async (req, res) => {
    try {
        if (req.user.role !== "admin" && req.user.role !== "root") {
            return res.status(403).json({ message: "Akses ditolak!" });
        }

        const orders = await Order.find().sort({ createdAt: -1 });
        res.json({ orders });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal ambil pesanan", error: err.message });
    }
});

// ✅ Route upload bukti pembayaran
// Konfigurasi storage
const buktiStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, "../../BunA3-User/assets/img/bukti"));
    },
    filename: function (req, file, cb) {
        const userId = req.user?.id || "user";
        const ext = path.extname(file.originalname);
        const uniqueName = `bukti-${userId}-${Date.now()}${ext}`;
        cb(null, uniqueName);
    }
});

const uploadBukti = multer({ storage: buktiStorage });

// ✅ Endpoint: Upload Bukti Pembayaran
router.post("/:id/upload-bukti", verifyToken, uploadBukti.single("buktiBayar"), async (req, res) => {
    try {
        const order = await Order.findOne({ _id: req.params.id, userId: req.user.id });
        if(!order || order.status !== "pending") {
            return res.status(404).json({ message: "Order tidak ditemukan atau sudah dibayar/dibatalkan" });
        }
        
        if (!req.file) {
            return res.status(400).json({ message: "File bukti pembayaran tidak ditemukan" });
        }

        order.buktiBayar = req.file.filename;
        order.status = "pending"; // atau 'waiting-verification' jika ada proses verifikasi manual
        await order.save();

        res.json({ message: "Bukti pembayaran berhasil diupload", bukti: order.buktiBayar });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal upload bukti pembayaran", error: err.message });
    }
});
  

module.exports = router;