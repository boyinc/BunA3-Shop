const mongoose = require("mongoose");
const product = require("./product");

const CartItemSchema = new mongoose.Schema({
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product"
    },
    nama: String,
    harga: Number,
    gambar: String,
    qty: {
        type: Number,
        default: 1
    }
});

const CartSchema = new mongoose.Schema({
    userId: {
        type : mongoose.Schema.Types.ObjectId,
        ref: "User",
        unique: true
    },
    items: [CartItemSchema],
    uptadedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Cart", CartSchema);