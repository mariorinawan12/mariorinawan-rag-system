const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ 
        error: 'No token provided',
        code: 'TOKEN_MISSING'
    });

    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = {
            user_id: decoded.user_id,
            tenant_id: decoded.tenant_id,
            role: decoded.user_role
        }
        
        next();
    } catch (error) {
        return res.status(401).json({ 
            error: 'Token expired or invalid - please login again',
            code: error.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID'
        });
    }
};

module.exports = authenticateToken;

