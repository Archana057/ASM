const jwt = require('jsonwebtoken');

class TokenService {
    generateAuthToken(userId, role) {
        return jwt.sign(
            { id: userId, role },
            process.env.JWT_SECRET || 'secret',
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );
    }

    generateRefreshToken(userId) {
        return jwt.sign(
            { id: userId },
            process.env.JWT_REFRESH_SECRET || 'refresh_secret',
            { expiresIn: '30d' }
        );
    }

    verifyToken(token, secret) {
        return jwt.verify(token, secret || process.env.JWT_SECRET);
    }
}

module.exports = new TokenService();
