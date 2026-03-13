console.log("📩 routes/chat.routes.js loaded");

const express = require("express");
const router = express.Router();
const Chat = require("../models/chat.model");
const verifyToken = require("../middleware/verifyToken");

// Kirim Pesan (User/Admin)
router.post("/send", verifyToken, async (req, res) => {
    const { message, userId } = req.body;
    const senderRole = (req.user.role === "root") ? "admin" : req.user.role;

    if(!message || senderRole === "admin" && !userId) return res.status(400).json({ message: "Pesan dan user wajib diisi" });

    try {
        const chat = new Chat({
            userId: senderRole === "admin" ? userId : req.user.id,
            senderRole,
            message,
            isRead: false,
            timestamp: new Date()
        });

        await chat.save();
        res.status(201).json({ message: "Pesan Terkirim" });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal kirim pesan", error: err.message });
    }
});

// Ambil semua chat user yang login
router.get("/history", verifyToken, async (req, res) => {
    const senderRole = req.user.role;
    const targetUserId = senderRole === "admin" || senderRole === "root" ? req.query.userId : req.user.id;

    try {
        const chatLogs = await Chat.find({ userId: targetUserId }).sort({ timestamp: 1 });
        await Chat.updateMany({ userId: req.query.userId, senderRole: "user", isRead: false }, { $set: { isRead: true } });
        res.json(chatLogs);
    }
    catch (err) {
        res.status(500).json({ message: "Gagal ambil chat", error: err.message});
    }
});

// Ambil pesan yang belum dibaca
router.get("/unread-count", verifyToken, async (req, res) => {
    if (req.user.role !== "admin" && req.user.role !== "root") return res.status(403).json({ message: "Akses Ditolak!" });

    try {
        const unreadByUser = await Chat.aggregate([
            { $match: { senderRole: "user", isRead: false } },
            { $group: { _id: "$userId", count: { $sum: 1 } } }
        ]);

        const total = unreadByUser.reduce((sum, u) => sum + u.count, 0);
        res.json({ total, detail: unreadByUser });
    }
    catch (err) {
        res.status(500).json({ message: "Gagal ambil read count", error: err.message });
    }
});

module.exports = router;