import React, { useState, useEffect } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const MarksEntryModal = ({ isOpen, onClose, onSubmit, mark, students = [], classes = [], selectedClass = 'all' }) => {
    const [formData, setFormData] = useState({
        studentId: '',
        classId: '',
        subject: '',
        examType: 'Internal',
        totalMarks: 100,
        obtainedMarks: '',
        remarks: ''
    });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const defaultClassId = selectedClass !== 'all' ? selectedClass : (classes[0]?._id || '');

        if (mark) {
            setFormData({
                studentId: mark.studentId?._id || mark.studentId || '',
                classId: mark.classId?._id || mark.classId || defaultClassId,
                subject: mark.subject || '',
                examType: mark.examType || 'Internal',
                totalMarks: mark.totalMarks || 100,
                obtainedMarks: mark.obtainedMarks || '',
                remarks: mark.remarks || ''
            });
        } else {
            resetForm(defaultClassId);
        }
    }, [mark, isOpen, classes, selectedClass]);

    const resetForm = (defaultClassId = '') => {
        setFormData({
            studentId: '',
            classId: defaultClassId,
            subject: '',
            examType: 'Internal',
            totalMarks: 100,
            obtainedMarks: '',
            remarks: ''
        });
        setErrors({});
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.studentId) newErrors.studentId = 'Student is required';
        if (!formData.classId) newErrors.classId = 'Class is required';
        if (!formData.subject) newErrors.subject = 'Subject is required';
        if (formData.obtainedMarks === '' || formData.obtainedMarks === null || formData.obtainedMarks === undefined) {
            newErrors.obtainedMarks = 'Obtained marks is required';
        }
        if (formData.obtainedMarks > formData.totalMarks) {
            newErrors.obtainedMarks = 'Cannot exceed total marks';
        }
        if (formData.obtainedMarks < 0) newErrors.obtainedMarks = 'Marks cannot be negative';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!validateForm()) return;

        setLoading(true);
        try {
            await onSubmit(formData);
            resetForm();
            onClose();
        } catch (error) {
            // Parent handles error messaging
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'totalMarks' || name === 'obtainedMarks' ? parseInt(value) || '' : value
        }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={onClose}
                >
                     <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl shadow-2xl max-w-xs sm:max-w-sm md:max-w-md w-full max-h-[85vh] sm:max-h-[90vh] overflow-y-auto"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-4 sm:px-6 py-3 sm:py-4 flex justify-between items-center border-b border-blue-400">
                            <h2 className="text-lg sm:text-xl font-black text-white truncate">
                                {mark ? 'Update Marks' : 'Enter Marks'}
                            </h2>
                            <button
                                onClick={onClose}
                                className="p-1.5 sm:p-2 hover:bg-blue-500 rounded-lg transition-colors text-white flex-shrink-0"
                            >
                                <X size={18} className="sm:w-5 sm:h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4 md:space-y-5">
                            {/* Student Selection */}
                            <div>
                                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5 sm:mb-2">
                                    Student <span className="text-red-500">*</span>
                                </label>
                                <select
                                    name="studentId"
                                    value={formData.studentId}
                                    onChange={handleChange}
                                    disabled={!!mark}
                                    className={`w-full px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm rounded-lg border-2 transition-colors bg-white dark:bg-slate-800 ${
                                        errors.studentId
                                            ? 'border-red-500'
                                            : 'border-slate-200 dark:border-slate-700 focus:border-blue-500'
                                    }`}
                                >
                                    <option value="">Select a student</option>
                                    {students.map(student => (
                                        <option key={student._id} value={student._id}>
                                            {student.name} ({student.rollNumber})
                                        </option>
                                    ))}
                                </select>
                                {errors.studentId && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.studentId}
                                    </p>
                                )}
                            </div>

                            {/* Class Selection */}
                            <div>
                                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5 sm:mb-2">
                                    Class <span className="text-red-500">*</span>
                                </label>
                                <select
                                    name="classId"
                                    value={formData.classId}
                                    onChange={handleChange}
                                    disabled={!!mark || classes.length <= 1}
                                    className={`w-full px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm rounded-lg border-2 transition-colors bg-white dark:bg-slate-800 ${
                                        errors.classId
                                            ? 'border-red-500'
                                            : 'border-slate-200 dark:border-slate-700 focus:border-blue-500'
                                    }`}
                                >
                                    <option value="">Select a class</option>
                                    {classes.map(cls => (
                                        <option key={cls._id} value={cls._id}>
                                            {cls.className} - {cls.subject}
                                        </option>
                                    ))}
                                </select>
                                {errors.classId && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.classId}
                                    </p>
                                )}
                            </div>

                            {/* Subject */}
                            <div>
                                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5 sm:mb-2">
                                    Subject <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="subject"
                                    value={formData.subject}
                                    onChange={handleChange}
                                    placeholder="e.g., Mathematics"
                                    className={`w-full px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm rounded-lg border-2 transition-colors bg-white dark:bg-slate-800 ${
                                        errors.subject
                                            ? 'border-red-500'
                                            : 'border-slate-200 dark:border-slate-700 focus:border-blue-500'
                                    }`}
                                />
                                {errors.subject && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.subject}
                                    </p>
                                )}
                            </div>

                            {/* Exam Type */}
                            <div>
                                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5 sm:mb-2">
                                    Exam Type
                                </label>
                                <select
                                    name="examType"
                                    value={formData.examType}
                                    onChange={handleChange}
                                    className="w-full px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm rounded-lg border-2 border-slate-200 dark:border-slate-700 focus:border-blue-500 transition-colors bg-white dark:bg-slate-800"
                                >
                                    <option>Internal</option>
                                    <option>Midterm</option>
                                    <option>Practical</option>
                                    <option>Final</option>
                                    <option>Assignment</option>
                                </select>
                            </div>

                            {/* Total Marks */}
                            <div>
                                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5 sm:mb-2">
                                    Total Marks
                                </label>
                                <input
                                    type="number"
                                    name="totalMarks"
                                    value={formData.totalMarks}
                                    onChange={handleChange}
                                    min="0"
                                    className="w-full px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm rounded-lg border-2 border-slate-200 dark:border-slate-700 focus:border-blue-500 transition-colors bg-white dark:bg-slate-800"
                                />
                            </div>

                            {/* Obtained Marks */}
                            <div>
                                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5 sm:mb-2">
                                    Obtained Marks <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    name="obtainedMarks"
                                    value={formData.obtainedMarks}
                                    onChange={handleChange}
                                    min="0"
                                    max={formData.totalMarks}
                                    placeholder="Enter marks"
                                    className={`w-full px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm rounded-lg border-2 transition-colors bg-white dark:bg-slate-800 ${
                                        errors.obtainedMarks
                                            ? 'border-red-500'
                                            : 'border-slate-200 dark:border-slate-700 focus:border-blue-500'
                                    }`}
                                />
                                {formData.obtainedMarks && (
                                    <p className="text-xs mt-1.5 sm:mt-2 text-slate-600 dark:text-slate-400">
                                        Percentage: <span className="font-bold">{((formData.obtainedMarks / formData.totalMarks) * 100).toFixed(1)}%</span>
                                    </p>
                                )}
                                {errors.obtainedMarks && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.obtainedMarks}
                                    </p>
                                )}
                            </div>

                            {/* Remarks */}
                            <div>
                                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5 sm:mb-2">
                                    Remarks
                                </label>
                                <textarea
                                    name="remarks"
                                    value={formData.remarks}
                                    onChange={handleChange}
                                    placeholder="Add any remarks (optional)"
                                    rows="2"
                                    className="w-full px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm rounded-lg border-2 border-slate-200 dark:border-slate-700 focus:border-blue-500 transition-colors bg-white dark:bg-slate-800 resize-none"
                                />
                            </div>

                            {/* Action Buttons */}
                            <div className="flex flex-col xs:flex-row gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-slate-200 dark:border-slate-700">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="flex-1 px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm rounded-lg border-2 border-slate-300 dark:border-slate-600 font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                                >
                                    <Save size={16} className="sm:w-[18px] sm:h-[18px]" />
                                    {loading ? 'Saving...' : 'Save'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default MarksEntryModal;
