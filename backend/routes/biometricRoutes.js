const express = require('express');
const router = express.Router();
const { registerFace, verifyFace, identifyFace, registerFingerprint, getBiometricStatus } = require('../controllers/biometricController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/status', protect, getBiometricStatus);
router.post('/face/register', protect, registerFace);
router.post('/face/verify', protect, verifyFace);
router.post('/face/identify', protect, authorize('Faculty', 'Admin'), identifyFace);
router.post('/fingerprint/register', protect, registerFingerprint);

module.exports = router;
