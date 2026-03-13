const mongoose = require("mongoose");

const ProductSchema = new mongoose.Schema({
    nama: {
        type: String,
        required: true
    },
    harga: {
        type: Number,
        required: true
    },
    stok: {
        type: Number,
        required: true
    },
    deskripsi: {
        type: String,
        default: ""
    },
    kategori: {
        type: String,
        enum: ["Ready", "PO"], // Untuk membedakan status makanan yang dijual
    },
    gambar: {
        type: String,
        default: "" // Bisa diisi link untuk gambar atau nama file
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("product", ProductSchema);