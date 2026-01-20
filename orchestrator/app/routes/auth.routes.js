const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');

router.post('/signup', authController.handleSignupEmail);
router.post('/login', authController.handleLoginEmail);
router.post('/google', authController.handleGoogleAuth);
router.post('/logout', authController.handleLogout);

module.exports = router;
