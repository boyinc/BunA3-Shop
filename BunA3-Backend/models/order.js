const mongoose = require("mongoose");
const router = require("../routes/chat.routes");

const OrderItemSchema = new mongoose.Schema({
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "product"
    },
    nama: String,
    harga: Number,
    qty: Number,
    catatan: String, // Catatan per Item
    gambar: String
});

const OrderSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    items: [OrderItemSchema],
    total: Number,
    status: {
        type: String,
        default: "pending"
    },
    buktiBayar: {
        type: String,
        default: ""
    },
    catatanPelanggan: String,   // Catatan Global untuk order
    alasanBatal: String,
    cancelledAt: Date,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Order", OrderSchema);