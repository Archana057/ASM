const SystemSettings = require('../models/SystemSettings');

// @desc    Get global system settings
// @route   GET /api/settings
// @access  Private/Admin
exports.getSettings = async (req, res) => {
    try {
        const settings = await SystemSettings.getSingleton();
        res.json(settings);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Get only departments from system settings
// @route   GET /api/settings/departments
// @access  Public
exports.getDepartments = async (req, res) => {
    try {
        const settings = await SystemSettings.getSingleton();
        res.json({ departments: settings.departments || [] });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Update global system settings
// @route   PUT /api/settings
// @access  Private/Admin
exports.updateSettings = async (req, res) => {
    try {
        const { collegeName, attendanceThreshold, academicYear, semester, autoArchiving, departments, sections } = req.body;
        
        let settings = await SystemSettings.getSingleton();
        
        if (collegeName) settings.collegeName = collegeName;
        if (attendanceThreshold !== undefined) settings.attendanceThreshold = attendanceThreshold;
        if (academicYear) settings.academicYear = academicYear;
        if (semester) settings.semester = semester;
        if (autoArchiving !== undefined) settings.autoArchiving = autoArchiving;
        if (departments) settings.departments = departments;
        if (sections) settings.sections = sections;
        
        settings.lastUpdatedBy = req.user.id;
        
        const updatedSettings = await settings.save();
        res.json(updatedSettings);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
