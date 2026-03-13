require("dotenv").config({ path: '../.env'});
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const validator = require("validator");
const multer = require("multer");
const path = require("path");
const fs = require("fs");           // <- tambahkan

const User = require('../models/user');
const verifyToken = require("../middleware/verifyToken");

const SECRET_KEY = process.env.SECRET_KEY;

// ===================
// Register User/Pelanggan
// ===================

router.post("/register", async (req, res) => {
  const { username, password, nama, alamat } = req.body;

  // Cek kelengkapan
  if (!username || !password || !nama || !alamat) {
    return res.status(400).json({ message: "Semua field wajib diisi" });
  }

  // Validasi username
  if (!/^[a-zA-Z0-9_]+$/.test(username))
    return res.status(400).json({ message: "Username hanya boleh huruf, angka, dan underscore" });

  if (username.length < 3 || username.length >8)
    return res.status(400).json({ message: "Username minimal 3-8 karakter" });

  if (!/^[a-z]/.test(username))
    return res.status(400).json({ message: "username tidak boleh huruf kapital" });

  // Validasi password
  if (password.length < 6)
    return res.status(400).json({ message: "Password minimal 6 karakter" });
  
  if (!/^[A-Z]/.test(password))
    return res.status(400).json({ message: "Password harus diawali huruf kapital" });
  
  if (!/\d/.test(password))
    return res.status(400).json({ message: "Password harus mengandung minimal 1 angka" });
  
  
    try {
        const existing = await User.findOne({ username });
        if(existing) return res.status(400).json({ message: "Username Sudah Terdaftar" });

        const hashedPassword = await bcrypt.hash( password, 10);

        const newUser = new User({
            username,
            password: hashedPassword,
            nama,
            alamat,
            role: "user"
        });

        await newUser.save();
        res.status(201).json({ message: "Registrasi Berhasil!" });
    }
    catch(err) {
        res.status(500).json({ message: "Error saat registrasi, ", error: err.message});
    }
});

// ================
// Login
// ================
router.post("/login", async (req, res) => {
    const { username, password } = req.body;

    try {
        const user = await User.findOne({ username });
        if(!user)  return res.status(404).type("application/json").json({ message: "Username atau Password salah" });

        const isMatch = await bcrypt.compare( password, user.password );
        console.log("⛳ Input dari login:", password);
        console.log("📦 Password dari DB:", user.password);
               
        
        if (!isMatch) {
            console.log("❌ Password salah untuk user:", username);
            return res.status(400).type("application/json").json({ message: "Username atau Password salah" });
          }

        const token = jwt.sign({ id: user._id, role: user.role }, SECRET_KEY, {
            expiresIn: "1h",
        });

        await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });
        res.json({
            token,
            username: user.username,
            role: user.role,
            message: "Login Berhasil"
        });
    }
    catch (err){
        res.status(500).json({ message: "Gagal Login!", error: err.message});
    }
});

// ================
// Verifikasi Token
// ================
router.get("/verify-token", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: "Terjadi kesalahan saat ambil data user" });
  }
});



// ✅ Route upload profile picture user
const AVATAR_DIR = path.join(__dirname, "../../BunA3-User/assets/img/user");
// pastikan folder ada
fs.mkdirSync(AVATAR_DIR, { recursive: true });
const userStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, AVATAR_DIR),
  filename: (req, file, cb) => {
    const ext = (path.extname(file.originalname) || ".png").toLowerCase();
    cb(null, `profil_${req.user.id}_${Date.now()}${ext}`);
  }
});

function imageFilter(req, file, cb) {
  const ok = /^image\/(png|jpe?g|webp|gif)$/i.test(file.mimetype);
  cb(ok ? null : new Error("Tipe file harus gambar (png/jpg/webp/gif)"), ok);
}

const uploadUserPic = multer({
  storage: userStorage,
  fileFilter: imageFilter,
  limits: { fileSize: 3 * 1024 * 1024 } // 3MB
});

router.post("/upload-avatar", verifyToken, uploadUserPic.single("avatar"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "File tidak ditemukan" });

    const rel = `/assets/img/user/${req.file.filename}`;

    const updated = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { avatar: rel } },
      { new: true, runValidators: true } // aman: required yg lain tidak ikut dicek
    );

    if (!updated) return res.status(404).json({ message: "User tidak ditemukan" });
    res.json({ message: "Foto profil berhasil diubah", avatar: updated.avatar });
  } catch (err) {
    console.error("Upload avatar error:", err);
    res.status(500).json({ message: "Gagal upload foto", error: err.message });
  }
});


module.exports = router;