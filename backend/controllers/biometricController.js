const biometricService = require('../services/biometricService');
const User = require('../models/User');

exports.registerFace = async (req, res) => {
    try {
        const user = await biometricService.registerFace(req.user.id, req.body.embeddings);
        res.json({ message: 'Face registered successfully', user });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.verifyFace = async (req, res) => {
    try {
        const result = await biometricService.verifyFace(req.user.id, req.body.embeddings);
        res.json(result);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.identifyFace = async (req, res) => {
    try {
        const result = await biometricService.identifyFace(req.body.embeddings);
        res.json(result);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.registerFingerprint = async (req, res) => {
    try {
        const user = await biometricService.registerFingerprint(req.user.id, req.body.biometricId);
        res.json({ message: 'Fingerprint registered successfully', user });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.getBiometricStatus = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('faceEmbedding biometricId');
        const faceRegistered = user?.faceEmbedding && user.faceEmbedding.length > 0;
        const fingerprintRegistered = !!user?.biometricId;
        
        res.json({
            faceRegistered,
            fingerprintRegistered,
            lastScanDate: user?.lastBiometricScan || null,
            lastScanStatus: faceRegistered ? 'Success' : null
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
