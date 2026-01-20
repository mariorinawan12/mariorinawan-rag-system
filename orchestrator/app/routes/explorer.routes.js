// routes/explorer.routes.js
const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth.middleware');
const explorerController = require('../controllers/explorer.controller');

router.use(authenticateToken);

// ============ TAGS ============
router.post('/tags/list', explorerController.listTags);
router.post('/tags/create', explorerController.createTag);
router.post('/tags/delete', explorerController.deleteTag);

// ============ DOCUMENTS ============
router.post('/documents/list', explorerController.listDocuments);
router.post('/documents/create-folder', explorerController.createFolder);
router.post('/documents/update', explorerController.updateDocument);
router.post('/documents/delete', explorerController.deleteDocuments);

// ============ DOCUMENT TAGS ============
router.post('/documents/tags/add', explorerController.addTagToDocument);
router.post('/documents/tags/remove', explorerController.removeTagFromDocument);

module.exports = router;