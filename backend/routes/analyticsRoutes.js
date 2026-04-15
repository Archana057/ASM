const express = require('express');
const router = express.Router();
const { getStudentAnalytics, getClassAnalytics, getInstitutionAnalytics, getFacultyAnalytics, getDetailedInstitutionAnalytics } = require('../controllers/analyticsController');
const { protect, admin, faculty } = require('../middleware/authMiddleware');

router.get('/student/:id?', protect, getStudentAnalytics);
router.get('/faculty', protect, faculty, getFacultyAnalytics);
router.get('/class/:id', protect, faculty, getClassAnalytics);
router.get('/institution', protect, admin, getInstitutionAnalytics);
router.get('/institution/detailed', protect, admin, getDetailedInstitutionAnalytics);

module.exports = router;
