const express = require('express');
const router = express.Router();
const {
    getUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
    updateMe,
    getStudents
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Profile route
router.route('/profile')
    .put(protect, updateMe);

// Students route — MUST be before /:id
router.route('/students')
    .get(protect, authorize('Admin', 'Faculty'), getStudents);

// Root route
router.route('/')
    .get(protect, authorize('Admin', 'Faculty'), getUsers)
    .post(protect, authorize('Admin'), createUser);

// Single user route
router.route('/:id')
    .get(protect, authorize('Admin', 'Faculty'), getUserById)
    .put(protect, updateUser)
    .delete(protect, authorize('Admin'), deleteUser);

module.exports = router;