const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth.middleware');
const { checkQueryQuota, checkUploadQuota } = require('../middleware/quota.middleware');
const knowledgeController = require('../controllers/knowledge.controller');
const documentController = require('../controllers/document.controller');

router.use(authenticateToken);

router.post('/generate', checkQueryQuota, knowledgeController.handleGenerate);
router.post('/generate/stream', checkQueryQuota, knowledgeController.handleGenerateStream);
router.post('/knowledge/upload', checkUploadQuota, documentController.handleFileUpload);
router.post('/knowledge/run-ingest', documentController.handleBulkIngest)
router.post('/knowledge/delete', documentController.deleteMultipleFiles)
router.post('/knowledge/list', documentController.listUserDocuments)
router.post('/get-presigned-url', documentController.getDocumentUrl);


module.exports = router;