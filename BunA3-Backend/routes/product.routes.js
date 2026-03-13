const express = require("express");
const router = express.Router();
const Product = require('../models/product');
const verifyToken = require('../middleware/verifyToken');
const multer = require("multer");
const path = require("path");

// Konfigurasi Upload
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, "../../BunA3-User/assets/img/menu"));
    },
    filename: function (req, file, cb) {
        // Ambil nama dari field form input
        let namaMenu = req.body.nama || "menu";
    
        // Bersihkan nama dari spasi, simbol aneh, dan karakter non-alfanumerik
        namaMenu = namaMenu
            .toLowerCase()
            .replace(/\s+/g, "-")         // spasi jadi tanda hubung
            .replace(/[^a-z0-9\-]/g, ""); // buang simbol aneh selain huruf/angka dan -
    
        // Ambil ekstensi file asli
        const ext = path.extname(file.originalname);
    
        // Gabungkan nama menu + waktu agar unik
        const uniqueName = `${namaMenu}-${Date.now()}${ext}`;
    
        cb(null, uniqueName);
    }    
});
const upload = multer({ storage });

//  Ambil semua produk
router.get("/", async (req, res) => {
    try{
        const products = await Product.find().sort({ created: -1 });
        res.json(products);
    }
    catch (err){
        res.status(500).json({ message: "Gagal ambil produk", error: err.message });
    }
});

//  Ambil detail produk by ID
router.get("/:id", async (req, res) => {
    try{
        const product = await Product.findById(req.params.id);
        if(!product) return res.status(404).json({ message: "Produk tidak ditemukan" });
        res.json(product);
    }
    catch (err) {
        res.status(500).json({ message: "Gagal ambil detail produk", error: err.message });
    }
});

// Tambah produk (admin only)
router.post("/add", verifyToken, upload.single("gambar"), async (req, res) => {
    const { nama, harga, stok, deskripsi, kategori } = req.body;
    let gambar = "";
    if (req.file) {
        gambar = `/uploads/${req.file.filename}`;
    }

    if(req.user.role !== "admin" && req.user.role !== "root") return res.status(403).json({ message: "Akses ditolak!" });

    try{
        console.log("Data produk:", { nama, harga, stok, kategori, gambar, deskripsi });
        console.log("File upload:", req.file);
        const newProduct = new Product({ 
            nama,
            harga,
            stok,  
            kategori, 
            gambar,
            deskripsi });
            console.log("Data produk:", { nama, harga, stok, kategori, gambar, deskripsi });
            console.log("File upload:", req.file);

        await newProduct.save();
        res.status(201).json({ message: "Produk berhasil ditambahkan" });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal tambahkan produk", error: err.message });
    }
});

//  Edit produk
router.put("/:id", verifyToken, upload.single("gambar"), async (req, res) => {
    if (req.user.role !== "admin" && req.user.role !== "root") {
        return res.status(403).json({ message: "Akses ditolak" });
    }

    try {
        const { nama, harga, stok, deskripsi, kategori } = req.body;

        const update = {
            nama,
            harga: parseInt(harga),
            stok: parseInt(stok),
            deskripsi,
            kategori,
        };

        if (req.file) {
            update.gambar = `/uploads/${req.file.filename}`;
        }

        const updated = await Product.findByIdAndUpdate(req.params.id, update, { new: true });

        if (!updated) return res.status(404).json({ message: "Produk tidak ditemukan" });

        res.json({ message: "Produk berhasil diupdate", product: updated });
    } catch (err) {
        res.status(500).json({ message: "Gagal update produk", error: err.message });
    }
});


//  Hapus produk
router.delete("/:id", verifyToken, async (req, res) => {
    if (req.user.role !== "admin" && req.user.role !== "root") return res.status(403).json({ message: "Akses ditolak!" });

    try {
        await Product.findByIdAndDelete(req.params.id);
        res.json({ message: "Berhasil menghapus produk"});
    }
    catch (err) {
        res.status(500).json({ message: "Gagal menghapus produk", error: err.message });
    }
});



module.exports = router;