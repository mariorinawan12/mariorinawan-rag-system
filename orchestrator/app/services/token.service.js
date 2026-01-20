const jwt = require('jsonwebtoken');

const ACCESS_TOKEN_EXPIRY = '72h';

/**
 * Generate Access Token (JWT)
 * Long-lived token for demo purposes
 */
function generateAccessToken(user) {
    return jwt.sign(
        { 
            user_id: user.user_id,
            tenant_id: user.tenant_id,
            user_role: user.role 
        },
        process.env.JWT_SECRET,
        { expiresIn: ACCESS_TOKEN_EXPIRY }
    );
}

/**
 * Generate Token (Single Token for Demo)
 */
async function generateTokenPair(user) {
    const accessToken = generateAccessToken(user);
    
    return { accessToken };
}

module.exports = {
    generateAccessToken,
    generateTokenPair
};
