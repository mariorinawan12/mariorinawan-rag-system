const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth.middleware');
const documentController = require('../controllers/document.controller');
const chatController = require('../controllers/chat.controller');

router.use(authenticateToken);


router.post('/knowledge/deletefiles', documentController.deleteMultipleFiles);

router.post('/session/update-documents', chatController.updateSessionDocuments);
router.post('/session/create', chatController.createChatSession);
router.post('/session/list', chatController.getSessions);
router.post('/session/history', chatController.getSessionMessages);
router.post('/session/delete', chatController.deleteSession);
router.post('/session/update-documents', chatController.updateSessionDocuments);
router.post('/chunks/texts', chatController.getChunkTexts);
router.post('/chunks/highlights', chatController.getChunkHighlights);
router.post('/session/delete-message', chatController.deleteMessage)

module.exports = router;