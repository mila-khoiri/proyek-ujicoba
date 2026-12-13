const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];

    const token = authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : authHeader;

    if(!token) {
        return res.status(401).json({message: 'Akses ditolak, token tidak tersedia'});
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if(err) {
            return res.status(401).json({message: 'Token tidak valid atau sudah kadaluwarsa'});
        }

        req.user = decoded;
        next();
    });
};

module.exports = verifyToken;