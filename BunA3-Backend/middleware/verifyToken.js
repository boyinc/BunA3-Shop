require("dotenv").config( { path : '../.env'});
const jwt = require("jsonwebtoken");
const SECRET_KEY = process.env.SECRET_KEY;

module.exports = function (req, res, next) {
    const token = req.headers.authorization?.split(" ")[1];     // Format Bearer <token>

    if (!token) {
        return res.status(401).json({ message: "Token tidak ditemukan" });
    }

    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        req.user = decoded; // (ID, Role)
        next();
    }
    catch {
        return res.status(403).json({ message: "Token tidak valid atau sudah kadaluarsa" });
    }
};