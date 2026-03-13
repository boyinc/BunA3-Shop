const express = require("express");
const router = express.Router();
const Cart = require("../models/cart");
const Product = require("../models/product");
const verifyToken = require("../middleware/verifyToken");
const { route } = require("./chat.routes");

// ✅ Tambah item ke keranjang
router.post("/add", verifyToken, async (req, res) => {
    const { productId, qty } = req.body;

    try{
        const product = await Product.findById(productId);
        console.log("🧪 Produk ditemukan:", product);
        if(!product) return res.status(404).json({ message: "Produk tidak ditemukan" });
        
        const cart = await Cart.findOne({ userId: req.user.id});

        const item ={
            productId,
            nama: product.nama,
            harga: product.harga,
            gambar: product.gambar,
            stok: product.stok,
            qty: parseInt(qty) || 1
    };

    if (cart) {
        //Kalau udah punya kerangjang, cek itemnya
        const existingItem = cart.items.find(i => i.productId.equals(productId));
        if(existingItem){
            existingItem.qty += item.qty;
        }
        else {
            cart.items.push(item);
        }
        cart.updatedAt = new Date();
        await cart.save();
    }
    else {
        // Kalau Belum punya keranjang
        const newCart = new Cart({
            userId: req.user.id,
            items: [item]
        });
        await newCart.save();
    }

    res.json({ message: "Produk ditambahkan ke keranjang" });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal menambahkan product ke keranjang", error: err.message });
    }
});

// ✅ Lihat isi keranjang
router.get("/", verifyToken, async (req, res) => {
    try {
        const cart = await Cart.findOne({ userId: req.user.id });

        // 🔧 Tambahin modifikasi di sini:
        const items = (cart?.items || []).map(item => ({
            ...item._doc, // ini penting buat dapetin isi aslinya (kalau model Mongoose)
            gambar: item.gambar?.startsWith('/') ? item.gambar : `/uploads/${item.gambar}`
        }));

        res.json({
            items,
            count: items.reduce((acc, i) => acc + i.qty, 0)
        });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal ambil keranjang", error: err.message });
    }
});


// ✅ Hapus keranjang
router.delete("/:productId", verifyToken, async (req, res) => {
    try {
        const cart = await Cart.findOne({ userId: req.user.id });
        if(!cart) return res.status(404).json({ message: "Keranjang tidak ditemukan" });
        cart.items = cart.items.filter(item => !item.productId.equals(req.params.productId ));
        cart.uptadedAt = new Date();
        await cart.save();

        res.json({ message: "Item dihapus dari keranjang" });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal menghapus item dari keranjang", error: err.message });
    }
});

// ✅ Update qty item di keranjang
router.post("/update", verifyToken, async (req, res) => {
    const { productId, qty } = req.body;

    try {
        const cart = await Cart.findOne({ userId: req.user.id});
        if (!cart) return res.status(404).json({ message: "Keranjang tidak ditemukan" });

        const item = cart.items.find(item => item.productId.equals(productId));
        if(!item) return res.status(404).json({ message: "Item tidak ditemukan di keranjang" });

        if(qty <= 0) {
            cart.items = cart.items.filter(item => !item.productId.equals(productId));
        }
        else {
            item.qty = qty;
        }

        cart.updatedAt = new Date();
        await cart.save();

        res.json({ message: "Qty berhasil diperbarui", items: cart.items });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal memperbarui qty", error: err.message });
    }
});

module.exports = router;