import React from 'react';
import { Edit2, Trash2, Eye } from 'lucide-react';
import { motion } from 'framer-motion';

const MarksTable = ({ 
    marks = [], 
    onEdit, 
    onDelete, 
    onView,
    currentUser = null,
    loading = false,
    sortBy = 'date',
    sortOrder = 'desc'
}) => {
    const getStudentName = (mark) => mark.studentId?.name || currentUser?.name || '--';
    const getStudentEmail = (mark) => mark.studentId?.email || currentUser?.email || '--';
    const getStudentRoll = (mark) =>
        mark.studentId?.rollNumber ||
        mark.studentId?.collegeId ||
        currentUser?.rollNumber ||
        currentUser?.collegeId ||
        '--';
    const getSubjectName = (mark) =>
        mark.subject ||
        mark.classId?.subject ||
        mark.classId?.subjectId?.name ||
        mark.classId?.className ||
        mark.classId?.name ||
        'Subject Not Assigned';

    const getGradeColor = (grade) => {
        switch (grade) {
            case 'A': return 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-300';
            case 'B': return 'bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-300';
            case 'C': return 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300 border border-yellow-300';
            case 'D': return 'bg-orange-500/20 text-orange-700 dark:text-orange-300 border border-orange-300';
            case 'F': return 'bg-red-500/20 text-red-700 dark:text-red-300 border border-red-300';
            default: return 'bg-gray-500/20 text-gray-700 dark:text-gray-300 border border-gray-300';
        }
    };

    const getExamTypeColor = (examType) => {
        switch (examType) {
            case 'Internal': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
            case 'Midterm': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
            case 'Practical': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
            case 'Final': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
            case 'Assignment': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
            default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
        }
    };

    if (loading) {
        return (
            <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-16 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse" />
                ))}
            </div>
        );
    }

    if (!marks || marks.length === 0) {
        return (
            <div className="text-center py-12">
                <p className="text-slate-500 dark:text-slate-400 text-lg">No marks records found</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="md:hidden space-y-3">
                {marks.map((mark, index) => (
                    <motion.div
                        key={mark._id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.04 }}
                        className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-soft-md"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-sm font-bold text-slate-900 dark:text-white">
                                    {getStudentName(mark)}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 break-all">
                                    {getStudentEmail(mark)}
                                </p>
                            </div>
                            <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${getGradeColor(mark.grade)}`}>
                                Grade {mark.grade || '--'}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                            <div>
                                <p className="text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wide">Roll No</p>
                                <p className="text-slate-700 dark:text-slate-200 font-semibold">{getStudentRoll(mark)}</p>
                            </div>
                            <div>
                                <p className="text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wide">Subject</p>
                                <p className="text-slate-700 dark:text-slate-200 font-semibold">{getSubjectName(mark)}</p>
                            </div>
                            <div>
                                <p className="text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wide">Exam</p>
                                <span className={`inline-block mt-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${getExamTypeColor(mark.examType)}`}>
                                    {mark.examType}
                                </span>
                            </div>
                            <div>
                                <p className="text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wide">Marks</p>
                                <p className="text-slate-900 dark:text-white font-bold">
                                    {mark.obtainedMarks}/{mark.totalMarks} ({Number(mark.percentage || 0).toFixed(1)}%)
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 flex items-center justify-end gap-2">
                            {onView && (
                                <button
                                    onClick={() => onView(mark)}
                                    className="p-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors text-blue-600 dark:text-blue-400"
                                    title="View details"
                                >
                                    <Eye size={16} />
                                </button>
                            )}
                            {onEdit && (
                                <button
                                    onClick={() => onEdit(mark)}
                                    className="p-2 hover:bg-amber-100 dark:hover:bg-amber-900/30 rounded-lg transition-colors text-amber-600 dark:text-amber-400"
                                    title="Edit marks"
                                >
                                    <Edit2 size={16} />
                                </button>
                            )}
                            {onDelete && (
                                <button
                                    onClick={() => onDelete(mark._id)}
                                    className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors text-red-600 dark:text-red-400"
                                    title="Delete marks"
                                >
                                    <Trash2 size={16} />
                                </button>
                            )}
                        </div>
                    </motion.div>
                ))}
            </div>

            <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg">
                <table className="w-full min-w-[900px]">
                <thead>
                    <tr className="bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-900 border-b border-slate-200 dark:border-slate-700">
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Student</th>
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Email</th>
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Roll No</th>
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Subject</th>
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Exam Type</th>
                        <th className="px-6 py-4 text-center text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Marks</th>
                        <th className="px-6 py-4 text-center text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">%</th>
                        <th className="px-6 py-4 text-center text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Grade</th>
                        <th className="px-6 py-4 text-center text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {marks.map((mark, index) => (
                        <motion.tr
                            key={mark._id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                            <td className="px-6 py-4 text-sm font-semibold text-slate-900 dark:text-white">
                                {getStudentName(mark)}
                            </td>
                            <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                                {getStudentEmail(mark)}
                            </td>
                            <td className="px-6 py-4 text-sm font-medium text-slate-700 dark:text-slate-300">
                                {getStudentRoll(mark)}
                            </td>
                            <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                                {getSubjectName(mark)}
                            </td>
                            <td className="px-6 py-4 text-center">
                                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${getExamTypeColor(mark.examType)}`}>
                                    {mark.examType}
                                </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                                <span className="text-sm font-bold text-slate-900 dark:text-white">
                                    {mark.obtainedMarks}/{mark.totalMarks}
                                </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                                    mark.percentage >= 80 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200' :
                                    mark.percentage >= 60 ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                                    'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                }`}>
                                    {mark.percentage.toFixed(1)}%
                                </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${getGradeColor(mark.grade)}`}>
                                    {mark.grade}
                                </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                                <div className="flex items-center justify-center gap-2">
                                    {onView && (
                                        <button
                                            onClick={() => onView(mark)}
                                            className="p-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors text-blue-600 dark:text-blue-400"
                                            title="View details"
                                        >
                                            <Eye size={16} />
                                        </button>
                                    )}
                                    {onEdit && (
                                        <button
                                            onClick={() => onEdit(mark)}
                                            className="p-2 hover:bg-amber-100 dark:hover:bg-amber-900/30 rounded-lg transition-colors text-amber-600 dark:text-amber-400"
                                            title="Edit marks"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                    )}
                                    {onDelete && (
                                        <button
                                            onClick={() => onDelete(mark._id)}
                                            className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors text-red-600 dark:text-red-400"
                                            title="Delete marks"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </td>
                        </motion.tr>
                    ))}
                </tbody>
            </table>
            </div>
        </div>
    );
};

export default MarksTable;
