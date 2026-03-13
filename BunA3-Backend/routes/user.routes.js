const express = require("express");
const router = express.Router();
const User = require("../models/user");
const verifyToken = require("../middleware/verifyToken");
const { route } = require("./chat.routes");

// Ambil semua user (khusus admin)
router.get("/", verifyToken, async (req, res) => {
    const users = await User.find({ role: "user"});
    res.json(users);
})

// 📅 Endpoint: Pengunjung hari ini (berdasarkan lastLogin hari ini)
router.get("/today-visitors", verifyToken, async(req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Set ke jam 00:00

        const count = await User.countDocuments({
            lastLogin: { $gte: today }
        });

        res.json({ pengunjungHariIni: count });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal ambil pengungjung hari ini", error: err.message });
    }
});

module.exports = router;