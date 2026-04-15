const analyticsService = require('../services/analyticsService');

exports.getStudentAnalytics = async (req, res) => {
    try {
        const analytics = await analyticsService.getStudentAnalytics(req.params.id || req.user.id);
        res.json(analytics);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.getClassAnalytics = async (req, res) => {
    try {
        const analytics = await analyticsService.getClassAnalytics(req.params.id);
        res.json(analytics);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.getInstitutionAnalytics = async (req, res) => {
    try {
        const analytics = await analyticsService.getInstitutionAnalytics();
        res.json(analytics);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.getDetailedInstitutionAnalytics = async (req, res) => {
    try {
        const analytics = await analyticsService.getDetailedInstitutionAnalytics();
        res.json(analytics);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.getFacultyAnalytics = async (req, res) => {
    try {
        const analytics = await analyticsService.getFacultyAnalytics(req.user.id);
        res.json(analytics);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
