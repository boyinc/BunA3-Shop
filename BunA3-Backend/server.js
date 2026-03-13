require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const verifyToken = require("./middleware/verifyToken");
const fs = require('fs');
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Koneksi MongoDB
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
}).then(() => console.log("MongoDB Connected"))
.catch((err) => console.log("❌ MongoDB Error:", err));

// =============== FRONTEND STATIC FILES =============== //

// Serve frontend Admin
app.use("/admin", express.static(path.join(__dirname, "../BunA3-Admin")));
app.get("/admin/dashboard", verifyToken, (req, res) => {
    if(req.user.role !== "admin" && req.user.role !== "root"){
        return res.status(403).send("403 Forbidden: Akses ditolak")
    }
    res.sendFile(path.join(__dirname, "../BunA3-Admin/index.html"));
});

// Serve frontend User
app.use("/user", express.static(path.join(__dirname, "../BunA3-User")));
app.get("/user/dashboard", verifyToken, (req, res) => {
    if(req.user.role !== "user" && req.user.role !== "root"){
        return res.status(403).send("403 Forbidden: Akses ditolak")
    }
    res.sendFile(path.join(__dirname, "../BunA3-User/index.html"));
});

// Root → tampilkan katalog user (guest)
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../BunA3-User/katalog.html"));
});

// =============== BACKEND ROUTES =============== //
app.use("/api/product", require("./routes/product.routes"));
app.use("/api/cart", require("./routes/cart.routes"));
app.use("/api/order", require("./routes/order.routes"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/user", require("./routes/user.routes"));
app.use("/api/chat", require("./routes/chat.routes"));
const UPLOADS = path.join(__dirname, 'uploads');

// Root baru
app.use('/uploads', express.static(UPLOADS));
app.use("/uploads", express.static(path.join(__dirname, "../BunA3-User/assets/img/menu")));
app.use("/uploads/bukti", express.static(path.join(__dirname, "../BunA3-User/assets/img/bukti")));
app.use("/uploads/user", express.static(path.join(__dirname, "../BunA3-User/assets/img/user")));


// Verify token route
app.get("/verify-token", verifyToken, (req, res) => {
    res.json({ user: req.user });
});

// Jalankan server
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
    console.log(`BunA3 Shop Backend aktif di http://localhost:${PORT}`);
});
