const express = require('express');
const router = express.Router();
const { createClass, getClasses, updateClass, getClassStudents, deleteClass, enrollStudent, getClassesByFaculty, getMyFacultyClasses, getClassesByDepartment } = require('../controllers/classController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/')
    .post(protect, authorize('Admin', 'Faculty'), createClass)
    .get(protect, getClasses);

router.route('/:id')
    .put(protect, authorize('Admin', 'Faculty'), updateClass)
    .delete(protect, authorize('Admin', 'Faculty'), deleteClass);

router.get('/faculty/my-classes', protect, authorize('Faculty'), getMyFacultyClasses);
router.get('/faculty/:facultyId', protect, getClassesByFaculty);
router.get('/department/:dept', protect, getClassesByDepartment);

router.route('/:id/students')
    .get(protect, getClassStudents);

router.post('/:id/enroll', protect, authorize('Student'), enrollStudent);

module.exports = router;
