const { OAuth2Client } = require('google-auth-library')
const authService = require('../services/auth.service');
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);


async function handleSignupEmail(req, res) {
    // Check if public signup is enabled
    const allowPublicSignup = process.env.ALLOW_PUBLIC_SIGNUP === 'true';
    
    if (!allowPublicSignup) {
        return res.status(403).json({ 
            success: false, 
            message: 'Public registration is currently disabled.' 
        });
    }
    
    try {
        const { name, email, password } = req.body;
        
        if (!email || !password) throw new Error("Email dan password wajib diisi.");

        const result = await authService.registerWithEmail({ name, email, password });
        res.status(201).json(result);
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
}

async function handleLoginEmail(req, res) {
    try {
        const { email, password } = req.body;
        const result = await authService.loginWithEmail(email, password);
        res.status(200).json(result);
    } catch (error) {
        res.status(401).json({ success: false, message: error.message });
    }
}

async function handleGoogleAuth(req, res) {
    // Check if public signup is enabled
    const allowPublicSignup = process.env.ALLOW_PUBLIC_SIGNUP === 'true';
    
    if (!allowPublicSignup) {
        return res.status(403).json({ 
            success: false, 
            message: 'Public registration is currently disabled.' 
        });
    }
    
    try {
        const { credential } = req.body;
        
        if (!credential) {
            return res.status(400).json({ success: false, message: 'Missing credential' });
        }

        // Verify Google token
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: GOOGLE_CLIENT_ID
        });
        
        const payload = ticket.getPayload();
        const { sub: googleId, email, name, picture } = payload;
        
        // Pass verified data to service
        const result = await authService.authenticateWithGoogle({ 
            googleId, 
            email, 
            name,
            picture 
        });
        
        res.status(200).json(result);
    } catch (error) {
        console.error('Google auth error:', error);
        res.status(401).json({ success: false, message: 'Invalid Google token' });
    }
}

async function handleLogout(req, res) {
    // For single token, logout is handled client-side by removing token
    res.status(200).json({ 
        success: true, 
        message: 'Logged out successfully' 
    });
}

module.exports = {
    handleSignupEmail,
    handleLoginEmail,
    handleGoogleAuth,
    handleLogout
};
