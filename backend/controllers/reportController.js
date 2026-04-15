const Attendance = require('../models/Attendance');
const Enrollment = require('../models/Enrollment');
const Class = require('../models/Class');
const Request = require('../models/Request');
const User = require('../models/User');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');

// @desc    Get class attendance report
// @route   GET /api/reports/class/:id
// @access  Private/Faculty/Admin
exports.getClassReport = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({ classId: req.params.id }).populate('studentId', 'name email rollNumber section collegeId');
        const attendanceRecords = await Attendance.find({ classId: req.params.id });

        const report = enrollments.map(enrollment => {
            const studentAttendance = attendanceRecords.filter(a => a.studentId.toString() === enrollment.studentId._id.toString());
            const total = studentAttendance.length;
            const present = studentAttendance.filter(a => a.status === 'Present').length;
            const percentage = total === 0 ? 0 : ((present / total) * 100).toFixed(2);

            return {
                name: enrollment.studentId.name,
                email: enrollment.studentId.email,
                rollNumber: enrollment.studentId.collegeId || enrollment.studentId.rollNumber,
                section: enrollment.studentId.section || 'N/A',
                totalClasses: total,
                presentCount: present,
                percentage: `${percentage}%`
            };
        });

        res.json(report);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get department reports
// @route   GET /api/reports/department/:dept
// @access  Private/Admin
exports.getDepartmentReport = async (req, res) => {
    try {
        const classes = await Class.find({ department: req.params.dept });
        const classIds = classes.map(c => c._id);
        
        const attendanceStats = await Attendance.aggregate([
            { $match: { classId: { $in: classIds } } },
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);

        res.json({ department: req.params.dept, classesCount: classes.length, stats: attendanceStats });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get overall attendance
// @route   GET /api/reports/attendance
exports.getOverallAttendance = async (req, res) => {
    try {
        const stats = await Attendance.aggregate([
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);
        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get enrollment reports
// @route   GET /api/reports/enrollments
exports.getEnrollmentReport = async (req, res) => {
    try {
        const enrollments = await Enrollment.find()
            .populate('studentId', 'name rollNumber collegeId department')
            .populate('classId', 'className subject department');
        res.json(enrollments);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get Institutional Analytics for Admin Dashboard
// @route   GET /api/reports/institution
exports.getInstitutionStats = async (req, res) => {
    try {
        const totalStudents = await User.countDocuments({ role: 'Student' });
        const facultyStrength = await User.countDocuments({ role: 'Faculty' });
        
        const attendanceStats = await Attendance.aggregate([
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);
        
        const presentCount = attendanceStats.find(s => s._id === 'Present')?.count || 0;
        const totalAttendance = attendanceStats.reduce((acc, curr) => acc + curr.count, 0);
        const avgAttendance = totalAttendance === 0 ? 0 : ((presentCount / totalAttendance) * 100).toFixed(1);

        // Real department trends from actual data
        const deptStats = await User.aggregate([
            { $match: { role: 'Student' } },
            { $group: { _id: "$department", studentIds: { $push: "$_id" } } }
        ]);

        const departmentTrends = await Promise.all(deptStats.map(async (dept) => {
            if (!dept._id) return null;
            const attendance = await Attendance.find({ studentId: { $in: dept.studentIds } });
            const total = attendance.length;
            const present = attendance.filter(a => a.status === 'Present').length;
            const avg = total === 0 ? 0 : Math.round((present / total) * 100);
            const risk = avg < 75 ? 25 : avg < 85 ? 15 : 5;

            return {
                dept: dept._id,
                attendance: avg,
                risk
            };
        }));

        // Filter out null entries and ensure we have data
        const filteredDeptTrends = departmentTrends.filter(d => d !== null);

        // Real risk distribution from actual student data
        const students = await User.find({ role: 'Student' });
        const riskCounts = { Low: 0, Medium: 0, High: 0 };

        for (const s of students) {
            const studentAttendance = await Attendance.find({ studentId: s._id });
            const total = studentAttendance.length;
            const present = studentAttendance.filter(a => a.status === 'Present').length;
            const percentage = total === 0 ? 100 : (present / total) * 100;
            
            if (percentage < 75) riskCounts.High++;
            else if (percentage < 85) riskCounts.Medium++;
            else riskCounts.Low++;
        }

        const riskDistribution = [
            { name: 'LOW RISK', value: riskCounts.Low, color: '#10b981' },
            { name: 'MODERATE', value: riskCounts.Medium, color: '#fbbf24' },
            { name: 'HIGH RISK', value: riskCounts.High, color: '#ef4444' }
        ];

        const recentUsers = await User.find().sort({ updatedAt: -1 }).limit(5).select('name role department updatedAt');

        res.json({
            totalStudents,
            facultyStrength,
            avgAttendance,
            criticalAlerts: riskCounts.High,
            departmentTrends: filteredDeptTrends,
            riskDistribution,
            recentUsers
        });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get request reports
// @route   GET /api/reports/requests
exports.getRequestReport = async (req, res) => {
    try {
        const requests = await Request.find().populate('student', 'name rollNumber');
        res.json(requests);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get student attendance report
// @route   GET /api/reports/student/:id
// @access  Private
exports.getStudentReport = async (req, res) => {
    try {
        const studentId = req.params.id || req.user.id;
        const format = req.query.format || 'json';
        
        const student = await User.findById(studentId).select('name email collegeId department year section');
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }
        
        const attendanceRecords = await Attendance.find({ studentId })
            .populate('classId', 'className subject')
            .sort({ date: -1 });
        
        const total = attendanceRecords.length;
        const present = attendanceRecords.filter(a => a.status === 'Present').length;
        const absent = attendanceRecords.filter(a => a.status === 'Absent').length;
        const late = attendanceRecords.filter(a => a.status === 'Late').length;
        const percentage = total === 0 ? 0 : ((present / total) * 100).toFixed(2);
        
        const reportData = {
            student: {
                name: student.name,
                email: student.email,
                rollNumber: student.collegeId,
                department: student.department,
                year: student.year,
                section: student.section
            },
            summary: {
                totalClasses: total,
                present,
                absent,
                late,
                percentage: `${percentage}%`,
                eligibleForExams: parseFloat(percentage) >= 75
            },
            records: attendanceRecords.map(r => ({
                date: r.date,
                subject: r.classId?.className || r.classId?.subject || 'Unknown',
                status: r.status,
                method: r.method || 'Manual'
            })),
            generatedAt: new Date().toISOString()
        };
        
        if (format === 'json') {
            return res.json(reportData);
        }
        
        // Generate PDF Report
        if (format === 'pdf') {
            const doc = new PDFDocument({ margin: 50, size: 'A4' });
            
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename=attendance-report-${student.name.replace(/\s+/g, '_')}.pdf`);
            
            doc.pipe(res);
            
            // Header
            doc.fontSize(24).font('Helvetica-Bold').fillColor('#1e40af')
               .text('ATTENDANCE REPORT', { align: 'center' });
            doc.moveDown(0.5);
            doc.fontSize(10).font('Helvetica').fillColor('#64748b')
               .text(`Generated on: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}`, { align: 'center' });
            
            doc.moveDown(1.5);
            
            // Student Info Box
            doc.roundedRect(50, doc.y, 495, 100, 8).fillAndStroke('#f1f5f9', '#e2e8f0');
            const studentInfoY = doc.y + 15;
            doc.fillColor('#334155').fontSize(12).font('Helvetica-Bold')
               .text('STUDENT INFORMATION', 70, studentInfoY);
            doc.moveDown(0.5);
            doc.fontSize(10).font('Helvetica').fillColor('#475569');
            doc.text(`Name: ${reportData.student.name}`, 70);
            doc.text(`Roll Number: ${reportData.student.rollNumber || 'N/A'}`, 70);
            doc.text(`Department: ${reportData.student.department || 'N/A'}`, 300, studentInfoY + 30);
            doc.text(`Email: ${reportData.student.email}`, 300, studentInfoY + 45);
            
            doc.y = studentInfoY + 100;
            doc.moveDown(1);
            
            // Summary Section
            doc.fontSize(14).font('Helvetica-Bold').fillColor('#1e293b')
               .text('ATTENDANCE SUMMARY', 50);
            doc.moveDown(0.5);
            
            // Summary Grid
            const summaryY = doc.y;
            const cardWidth = 115;
            const cardHeight = 60;
            const gap = 10;
            
            // Total Classes Card
            doc.roundedRect(50, summaryY, cardWidth, cardHeight, 5).fillAndStroke('#dbeafe', '#93c5fd');
            doc.fillColor('#1e40af').fontSize(20).font('Helvetica-Bold')
               .text(total.toString(), 50, summaryY + 10, { width: cardWidth, align: 'center' });
            doc.fillColor('#3b82f6').fontSize(8).font('Helvetica')
               .text('TOTAL CLASSES', 50, summaryY + 35, { width: cardWidth, align: 'center' });
            
            // Present Card
            doc.roundedRect(50 + cardWidth + gap, summaryY, cardWidth, cardHeight, 5).fillAndStroke('#dcfce7', '#86efac');
            doc.fillColor('#166534').fontSize(20).font('Helvetica-Bold')
               .text(present.toString(), 50 + cardWidth + gap, summaryY + 10, { width: cardWidth, align: 'center' });
            doc.fillColor('#22c55e').fontSize(8).font('Helvetica')
               .text('PRESENT', 50 + cardWidth + gap, summaryY + 35, { width: cardWidth, align: 'center' });
            
            // Absent Card
            doc.roundedRect(50 + (cardWidth + gap) * 2, summaryY, cardWidth, cardHeight, 5).fillAndStroke('#fee2e2', '#fca5a5');
            doc.fillColor('#991b1b').fontSize(20).font('Helvetica-Bold')
               .text(absent.toString(), 50 + (cardWidth + gap) * 2, summaryY + 10, { width: cardWidth, align: 'center' });
            doc.fillColor('#ef4444').fontSize(8).font('Helvetica')
               .text('ABSENT', 50 + (cardWidth + gap) * 2, summaryY + 35, { width: cardWidth, align: 'center' });
            
            // Percentage Card
            const percentageColor = parseFloat(percentage) >= 75 ? '#166534' : '#991b1b';
            const percentageBg = parseFloat(percentage) >= 75 ? '#dcfce7' : '#fee2e2';
            const percentageBorder = parseFloat(percentage) >= 75 ? '#86efac' : '#fca5a5';
            doc.roundedRect(50 + (cardWidth + gap) * 3, summaryY, cardWidth, cardHeight, 5).fillAndStroke(percentageBg, percentageBorder);
            doc.fillColor(percentageColor).fontSize(20).font('Helvetica-Bold')
               .text(`${percentage}%`, 50 + (cardWidth + gap) * 3, summaryY + 10, { width: cardWidth, align: 'center' });
            doc.fillColor(parseFloat(percentage) >= 75 ? '#22c55e' : '#ef4444').fontSize(8).font('Helvetica')
               .text('ATTENDANCE %', 50 + (cardWidth + gap) * 3, summaryY + 35, { width: cardWidth, align: 'center' });
            
            doc.y = summaryY + cardHeight + 20;
            doc.moveDown(1);
            
            // Eligibility Status
            const isEligible = parseFloat(percentage) >= 75;
            doc.roundedRect(50, doc.y, 495, 35, 5)
               .fillAndStroke(isEligible ? '#dcfce7' : '#fee2e2', isEligible ? '#22c55e' : '#ef4444');
            doc.fillColor(isEligible ? '#166534' : '#991b1b').fontSize(12).font('Helvetica-Bold')
               .text(isEligible ? '✓ ELIGIBLE FOR EXAMINATIONS' : '✗ NOT ELIGIBLE FOR EXAMINATIONS (Below 75%)', 
                     50, doc.y - 25, { width: 495, align: 'center' });
            
            doc.moveDown(2);
            
            // Recent Attendance Records Table
            doc.fontSize(14).font('Helvetica-Bold').fillColor('#1e293b')
               .text('RECENT ATTENDANCE RECORDS', 50);
            doc.moveDown(0.5);
            
            // Table Header
            const tableTop = doc.y;
            const tableHeaders = ['Date', 'Subject', 'Status', 'Method'];
            const colWidths = [100, 200, 100, 95];
            let xPos = 50;
            
            doc.roundedRect(50, tableTop, 495, 25, 3).fill('#1e40af');
            doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold');
            tableHeaders.forEach((header, i) => {
                doc.text(header, xPos + 10, tableTop + 8, { width: colWidths[i] - 10 });
                xPos += colWidths[i];
            });
            
            // Table Rows
            let rowY = tableTop + 25;
            const recentRecords = reportData.records.slice(0, 15);
            
            recentRecords.forEach((record, index) => {
                const rowColor = index % 2 === 0 ? '#f8fafc' : '#ffffff';
                doc.rect(50, rowY, 495, 22).fill(rowColor);
                
                xPos = 50;
                doc.fillColor('#475569').fontSize(9).font('Helvetica');
                
                const dateStr = new Date(record.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                doc.text(dateStr, xPos + 10, rowY + 6, { width: colWidths[0] - 10 });
                xPos += colWidths[0];
                
                doc.text(record.subject.substring(0, 30), xPos + 10, rowY + 6, { width: colWidths[1] - 10 });
                xPos += colWidths[1];
                
                const statusColor = record.status === 'Present' ? '#22c55e' : record.status === 'Late' ? '#f59e0b' : '#ef4444';
                doc.fillColor(statusColor).font('Helvetica-Bold')
                   .text(record.status, xPos + 10, rowY + 6, { width: colWidths[2] - 10 });
                xPos += colWidths[2];
                
                doc.fillColor('#475569').font('Helvetica')
                   .text(record.method, xPos + 10, rowY + 6, { width: colWidths[3] - 10 });
                
                rowY += 22;
            });
            
            // Footer
            doc.y = 750;
            doc.fontSize(8).fillColor('#94a3b8').font('Helvetica')
               .text('This is an automatically generated report from the Smart Attendance Management System.', 50, doc.y, { align: 'center' });
            
            doc.end();
            return;
        }
        
        // Generate Excel Report
        if (format === 'xlsx' || format === 'excel') {
            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Smart Attendance System';
            workbook.created = new Date();
            
            const worksheet = workbook.addWorksheet('Attendance Report', {
                properties: { tabColor: { argb: '3B82F6' } }
            });
            
            // Title Row
            worksheet.mergeCells('A1:F1');
            const titleCell = worksheet.getCell('A1');
            titleCell.value = 'ATTENDANCE REPORT';
            titleCell.font = { size: 18, bold: true, color: { argb: '1E40AF' } };
            titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
            worksheet.getRow(1).height = 35;
            
            // Generated Date
            worksheet.mergeCells('A2:F2');
            const dateCell = worksheet.getCell('A2');
            dateCell.value = `Generated on: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}`;
            dateCell.font = { size: 10, color: { argb: '64748B' } };
            dateCell.alignment = { horizontal: 'center' };
            
            // Empty Row
            worksheet.getRow(3).height = 10;
            
            // Student Information Section
            worksheet.mergeCells('A4:F4');
            const infoHeader = worksheet.getCell('A4');
            infoHeader.value = 'STUDENT INFORMATION';
            infoHeader.font = { size: 12, bold: true, color: { argb: '1E293B' } };
            infoHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F1F5F9' } };
            
            worksheet.getCell('A5').value = 'Name:';
            worksheet.getCell('B5').value = reportData.student.name;
            worksheet.getCell('C5').value = 'Roll Number:';
            worksheet.getCell('D5').value = reportData.student.rollNumber || 'N/A';
            worksheet.getCell('A6').value = 'Department:';
            worksheet.getCell('B6').value = reportData.student.department || 'N/A';
            worksheet.getCell('C6').value = 'Email:';
            worksheet.getCell('D6').value = reportData.student.email;
            
            ['A5', 'C5', 'A6', 'C6'].forEach(cell => {
                worksheet.getCell(cell).font = { bold: true, color: { argb: '64748B' } };
            });
            
            // Empty Row
            worksheet.getRow(7).height = 15;
            
            // Summary Section
            worksheet.mergeCells('A8:F8');
            const summaryHeader = worksheet.getCell('A8');
            summaryHeader.value = 'ATTENDANCE SUMMARY';
            summaryHeader.font = { size: 12, bold: true, color: { argb: '1E293B' } };
            summaryHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F1F5F9' } };
            
            const summaryLabels = ['Total Classes', 'Present', 'Absent', 'Late', 'Percentage', 'Exam Eligibility'];
            const summaryValues = [total, present, absent, late, `${percentage}%`, isEligible ? 'Eligible' : 'Not Eligible'];
            
            summaryLabels.forEach((label, i) => {
                const col = String.fromCharCode(65 + i);
                worksheet.getCell(`${col}9`).value = label;
                worksheet.getCell(`${col}9`).font = { bold: true, size: 10 };
                worksheet.getCell(`${col}9`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'E0E7FF' } };
                worksheet.getCell(`${col}9`).alignment = { horizontal: 'center' };
                
                worksheet.getCell(`${col}10`).value = summaryValues[i];
                worksheet.getCell(`${col}10`).alignment = { horizontal: 'center' };
                
                if (i === 4) {
                    const percentNum = parseFloat(percentage);
                    worksheet.getCell(`${col}10`).font = { 
                        bold: true, 
                        color: { argb: percentNum >= 75 ? '166534' : '991B1B' } 
                    };
                }
                if (i === 5) {
                    worksheet.getCell(`${col}10`).font = { 
                        bold: true, 
                        color: { argb: isEligible ? '166534' : '991B1B' } 
                    };
                }
            });
            
            // Empty Row
            worksheet.getRow(11).height = 15;
            
            // Attendance Records Section
            worksheet.mergeCells('A12:F12');
            const recordsHeader = worksheet.getCell('A12');
            recordsHeader.value = 'ATTENDANCE RECORDS';
            recordsHeader.font = { size: 12, bold: true, color: { argb: '1E293B' } };
            recordsHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F1F5F9' } };
            
            // Table Headers
            const tableHeaderRow = worksheet.getRow(13);
            tableHeaderRow.values = ['S.No', 'Date', 'Subject', 'Status', 'Method', ''];
            tableHeaderRow.font = { bold: true, color: { argb: 'FFFFFF' } };
            tableHeaderRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E40AF' } };
            tableHeaderRow.alignment = { horizontal: 'center' };
            
            // Table Data
            reportData.records.forEach((record, index) => {
                const row = worksheet.getRow(14 + index);
                row.values = [
                    index + 1,
                    new Date(record.date).toLocaleDateString('en-IN'),
                    record.subject,
                    record.status,
                    record.method,
                    ''
                ];
                
                row.fill = { 
                    type: 'pattern', 
                    pattern: 'solid', 
                    fgColor: { argb: index % 2 === 0 ? 'F8FAFC' : 'FFFFFF' } 
                };
                
                const statusCell = row.getCell(4);
                statusCell.font = { 
                    bold: true,
                    color: { argb: record.status === 'Present' ? '22C55E' : record.status === 'Late' ? 'F59E0B' : 'EF4444' }
                };
            });
            
            // Set column widths
            worksheet.columns = [
                { width: 8 },
                { width: 15 },
                { width: 35 },
                { width: 12 },
                { width: 12 },
                { width: 10 }
            ];
            
            // Apply borders to table
            const lastRow = 13 + reportData.records.length;
            for (let row = 13; row <= lastRow; row++) {
                for (let col = 1; col <= 5; col++) {
                    const cell = worksheet.getCell(row, col);
                    cell.border = {
                        top: { style: 'thin', color: { argb: 'E2E8F0' } },
                        left: { style: 'thin', color: { argb: 'E2E8F0' } },
                        bottom: { style: 'thin', color: { argb: 'E2E8F0' } },
                        right: { style: 'thin', color: { argb: 'E2E8F0' } }
                    };
                }
            }
            
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', `attachment; filename=attendance-report-${student.name.replace(/\s+/g, '_')}.xlsx`);
            
            await workbook.xlsx.write(res);
            return;
        }
        
        res.json(reportData);
    } catch (error) {
        console.error('Report generation error:', error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Generate class report in PDF/Excel format
// @route   GET /api/reports/class/:id/download
// @access  Private/Faculty/Admin
exports.downloadClassReport = async (req, res) => {
    try {
        const format = req.query.format || 'pdf';
        const classId = req.params.id;
        
        const classInfo = await Class.findById(classId).populate('facultyId', 'name');
        if (!classInfo) {
            return res.status(404).json({ message: 'Class not found' });
        }
        
        const enrollments = await Enrollment.find({ classId }).populate('studentId', 'name email collegeId');
        const attendanceRecords = await Attendance.find({ classId });
        
        const reportData = enrollments.map(enrollment => {
            const studentAttendance = attendanceRecords.filter(a => a.studentId.toString() === enrollment.studentId._id.toString());
            const total = studentAttendance.length;
            const present = studentAttendance.filter(a => a.status === 'Present').length;
            const absent = studentAttendance.filter(a => a.status === 'Absent').length;
            const percentage = total === 0 ? 0 : ((present / total) * 100).toFixed(2);
            
            return {
                name: enrollment.studentId.name,
                email: enrollment.studentId.email,
                rollNumber: enrollment.studentId.collegeId,
                totalClasses: total,
                present,
                absent,
                percentage: parseFloat(percentage),
                eligible: parseFloat(percentage) >= 75
            };
        });
        
        if (format === 'pdf') {
            const doc = new PDFDocument({ margin: 50, size: 'A4' });
            
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename=class-report-${classInfo.className.replace(/\s+/g, '_')}.pdf`);
            
            doc.pipe(res);
            
            // Header
            doc.fontSize(22).font('Helvetica-Bold').fillColor('#1e40af')
               .text('CLASS ATTENDANCE REPORT', { align: 'center' });
            doc.moveDown(0.5);
            
            // Class Info
            doc.fontSize(14).font('Helvetica-Bold').fillColor('#334155')
               .text(classInfo.className, { align: 'center' });
            doc.fontSize(10).font('Helvetica').fillColor('#64748b')
               .text(`Subject: ${classInfo.subject} | Department: ${classInfo.department}`, { align: 'center' });
            doc.text(`Faculty: ${classInfo.facultyId?.name || 'N/A'}`, { align: 'center' });
            doc.moveDown(1);
            
            // Table Header
            const tableTop = doc.y;
            const colWidths = [30, 120, 60, 55, 55, 55, 70];
            let xPos = 50;
            
            doc.roundedRect(50, tableTop, 495, 25, 3).fill('#1e40af');
            doc.fillColor('#ffffff').fontSize(9).font('Helvetica-Bold');
            
            ['#', 'Student Name', 'Roll No.', 'Total', 'Present', 'Absent', 'Percentage'].forEach((header, i) => {
                doc.text(header, xPos + 5, tableTop + 8, { width: colWidths[i] - 5, align: 'center' });
                xPos += colWidths[i];
            });
            
            // Table Rows
            let rowY = tableTop + 25;
            reportData.forEach((student, index) => {
                if (rowY > 700) {
                    doc.addPage();
                    rowY = 50;
                }
                
                const rowColor = index % 2 === 0 ? '#f8fafc' : '#ffffff';
                doc.rect(50, rowY, 495, 20).fill(rowColor);
                
                xPos = 50;
                doc.fillColor('#475569').fontSize(8).font('Helvetica');
                
                const values = [
                    (index + 1).toString(),
                    student.name.substring(0, 20),
                    student.rollNumber || 'N/A',
                    student.totalClasses.toString(),
                    student.present.toString(),
                    student.absent.toString(),
                    `${student.percentage}%`
                ];
                
                values.forEach((val, i) => {
                    if (i === 6) {
                        doc.fillColor(student.eligible ? '#22c55e' : '#ef4444').font('Helvetica-Bold');
                    }
                    doc.text(val, xPos + 5, rowY + 6, { width: colWidths[i] - 5, align: 'center' });
                    xPos += colWidths[i];
                });
                
                rowY += 20;
            });
            
            doc.end();
            return;
        }
        
        if (format === 'xlsx' || format === 'excel') {
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Class Report');
            
            // Title
            worksheet.mergeCells('A1:G1');
            worksheet.getCell('A1').value = `CLASS REPORT: ${classInfo.className}`;
            worksheet.getCell('A1').font = { size: 16, bold: true, color: { argb: '1E40AF' } };
            worksheet.getCell('A1').alignment = { horizontal: 'center' };
            
            worksheet.mergeCells('A2:G2');
            worksheet.getCell('A2').value = `Subject: ${classInfo.subject} | Department: ${classInfo.department} | Faculty: ${classInfo.facultyId?.name || 'N/A'}`;
            worksheet.getCell('A2').alignment = { horizontal: 'center' };
            
            // Headers
            worksheet.getRow(4).values = ['#', 'Student Name', 'Roll Number', 'Total Classes', 'Present', 'Absent', 'Percentage'];
            worksheet.getRow(4).font = { bold: true, color: { argb: 'FFFFFF' } };
            worksheet.getRow(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E40AF' } };
            
            // Data
            reportData.forEach((student, index) => {
                const row = worksheet.getRow(5 + index);
                row.values = [
                    index + 1,
                    student.name,
                    student.rollNumber || 'N/A',
                    student.totalClasses,
                    student.present,
                    student.absent,
                    `${student.percentage}%`
                ];
                
                row.getCell(7).font = { 
                    bold: true, 
                    color: { argb: student.eligible ? '22C55E' : 'EF4444' } 
                };
            });
            
            worksheet.columns = [
                { width: 5 },
                { width: 25 },
                { width: 15 },
                { width: 12 },
                { width: 10 },
                { width: 10 },
                { width: 12 }
            ];
            
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', `attachment; filename=class-report-${classInfo.className.replace(/\s+/g, '_')}.xlsx`);
            
            await workbook.xlsx.write(res);
            return;
        }
        
        res.json(reportData);
    } catch (error) {
        console.error('Class report generation error:', error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Generate institution-wide report
// @route   GET /api/reports/institution/download
// @access  Private/Admin
exports.downloadInstitutionReport = async (req, res) => {
    try {
        const format = req.query.format || 'pdf';
        
        const totalStudents = await User.countDocuments({ role: 'Student' });
        const totalFaculty = await User.countDocuments({ role: 'Faculty' });
        const totalClasses = await Class.countDocuments();
        
        const attendanceStats = await Attendance.aggregate([
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);
        
        const presentCount = attendanceStats.find(s => s._id === 'Present')?.count || 0;
        const totalAttendance = attendanceStats.reduce((acc, curr) => acc + curr.count, 0);
        const avgAttendance = totalAttendance === 0 ? 0 : ((presentCount / totalAttendance) * 100).toFixed(1);
        
        // Department-wise stats
        const deptStats = await User.aggregate([
            { $match: { role: 'Student' } },
            { $group: { _id: "$department", count: { $sum: 1 } } }
        ]);
        
        const departmentData = await Promise.all(deptStats.map(async (dept) => {
            if (!dept._id) return null;
            const students = await User.find({ department: dept._id, role: 'Student' });
            const studentIds = students.map(s => s._id);
            const attendance = await Attendance.find({ studentId: { $in: studentIds } });
            const total = attendance.length;
            const present = attendance.filter(a => a.status === 'Present').length;
            const avg = total === 0 ? 0 : Math.round((present / total) * 100);
            
            return {
                department: dept._id,
                students: dept.count,
                attendance: avg,
                risk: avg < 75 ? 'High' : avg < 85 ? 'Medium' : 'Low'
            };
        }));
        
        const filteredDeptData = departmentData.filter(d => d !== null);
        
        if (format === 'pdf') {
            const doc = new PDFDocument({ margin: 50, size: 'A4' });
            
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', 'attachment; filename=institution-report.pdf');
            
            doc.pipe(res);
            
            // Header
            doc.fontSize(24).font('Helvetica-Bold').fillColor('#1e40af')
               .text('INSTITUTION ATTENDANCE REPORT', { align: 'center' });
            doc.moveDown(0.5);
            doc.fontSize(10).fillColor('#64748b')
               .text(`Generated: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}`, { align: 'center' });
            doc.moveDown(1.5);
            
            // Summary Cards
            const cardY = doc.y;
            const cardWidth = 115;
            const cardHeight = 55;
            
            const cards = [
                { label: 'TOTAL STUDENTS', value: totalStudents, color: '#3b82f6' },
                { label: 'FACULTY', value: totalFaculty, color: '#8b5cf6' },
                { label: 'CLASSES', value: totalClasses, color: '#10b981' },
                { label: 'AVG ATTENDANCE', value: `${avgAttendance}%`, color: '#f59e0b' }
            ];
            
            cards.forEach((card, i) => {
                const x = 50 + (cardWidth + 10) * i;
                doc.roundedRect(x, cardY, cardWidth, cardHeight, 5).fill('#f8fafc');
                doc.fillColor(card.color).fontSize(18).font('Helvetica-Bold')
                   .text(card.value.toString(), x, cardY + 10, { width: cardWidth, align: 'center' });
                doc.fillColor('#64748b').fontSize(7).font('Helvetica')
                   .text(card.label, x, cardY + 35, { width: cardWidth, align: 'center' });
            });
            
            doc.y = cardY + cardHeight + 30;
            
            // Department Table
            doc.fontSize(14).font('Helvetica-Bold').fillColor('#1e293b')
               .text('DEPARTMENT-WISE ATTENDANCE', 50);
            doc.moveDown(0.5);
            
            const tableTop = doc.y;
            doc.roundedRect(50, tableTop, 495, 25, 3).fill('#1e40af');
            doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold');
            doc.text('Department', 60, tableTop + 8);
            doc.text('Students', 200, tableTop + 8);
            doc.text('Attendance %', 300, tableTop + 8);
            doc.text('Risk Level', 420, tableTop + 8);
            
            let rowY = tableTop + 25;
            filteredDeptData.forEach((dept, index) => {
                doc.rect(50, rowY, 495, 22).fill(index % 2 === 0 ? '#f8fafc' : '#ffffff');
                doc.fillColor('#334155').fontSize(9).font('Helvetica');
                doc.text(dept.department, 60, rowY + 6);
                doc.text(dept.students.toString(), 200, rowY + 6);
                doc.fillColor(dept.attendance >= 75 ? '#22c55e' : '#ef4444').font('Helvetica-Bold')
                   .text(`${dept.attendance}%`, 300, rowY + 6);
                const riskColor = dept.risk === 'High' ? '#ef4444' : dept.risk === 'Medium' ? '#f59e0b' : '#22c55e';
                doc.fillColor(riskColor).text(dept.risk, 420, rowY + 6);
                rowY += 22;
            });
            
            doc.end();
            return;
        }
        
        if (format === 'xlsx' || format === 'excel') {
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Institution Report');
            
            worksheet.mergeCells('A1:D1');
            worksheet.getCell('A1').value = 'INSTITUTION ATTENDANCE REPORT';
            worksheet.getCell('A1').font = { size: 18, bold: true, color: { argb: '1E40AF' } };
            worksheet.getCell('A1').alignment = { horizontal: 'center' };
            
            worksheet.getCell('A3').value = 'Summary';
            worksheet.getCell('A3').font = { bold: true };
            worksheet.getCell('A4').value = 'Total Students:';
            worksheet.getCell('B4').value = totalStudents;
            worksheet.getCell('A5').value = 'Total Faculty:';
            worksheet.getCell('B5').value = totalFaculty;
            worksheet.getCell('A6').value = 'Total Classes:';
            worksheet.getCell('B6').value = totalClasses;
            worksheet.getCell('A7').value = 'Average Attendance:';
            worksheet.getCell('B7').value = `${avgAttendance}%`;
            
            worksheet.getCell('A9').value = 'Department-wise Attendance';
            worksheet.getCell('A9').font = { bold: true };
            
            worksheet.getRow(10).values = ['Department', 'Students', 'Attendance %', 'Risk Level'];
            worksheet.getRow(10).font = { bold: true, color: { argb: 'FFFFFF' } };
            worksheet.getRow(10).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E40AF' } };
            
            filteredDeptData.forEach((dept, index) => {
                const row = worksheet.getRow(11 + index);
                row.values = [dept.department, dept.students, `${dept.attendance}%`, dept.risk];
                row.getCell(3).font = { color: { argb: dept.attendance >= 75 ? '22C55E' : 'EF4444' } };
            });
            
            worksheet.columns = [
                { width: 20 },
                { width: 12 },
                { width: 15 },
                { width: 12 }
            ];
            
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', 'attachment; filename=institution-report.xlsx');
            
            await workbook.xlsx.write(res);
            return;
        }
        
        res.json({ totalStudents, totalFaculty, totalClasses, avgAttendance, departmentData: filteredDeptData });
    } catch (error) {
        console.error('Institution report error:', error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
