const Marks = require('../models/Marks');
const User = require('../models/User');
const Class = require('../models/Class');
const Enrollment = require('../models/Enrollment');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');

/**
 * Generate marks report with student details for all formats
 * Includes: Email, Roll No, Section
 */

// Helper to get complete student details
async function getStudentDetails(studentId) {
    const student = await User.findById(studentId).select('name email rollNumber section department');
    return {
        name: student.name,
        email: student.email,
        rollNumber: student.rollNumber || 'N/A',
        section: student.section || 'N/A',
        department: student.department || 'N/A'
    };
}

// @desc    Generate marks report (JSON/PDF/Excel/CSV)
// @route   GET /api/reports/marks/download
// @access  Private
exports.downloadMarksReport = async (req, res) => {
    try {
        const { classId, format = 'json', role = req.user.role, userId = req.user._id } = req.query;
        
        let query = {};
        if (classId) query.classId = classId;

        // Authorization checks
        if (role === 'Faculty') {
            const classes = await Class.find({ facultyId: userId });
            const classIds = classes.map(c => c._id);
            query.classId = { $in: classIds };
        }

        const marks = await Marks.find(query)
            .populate('studentId', 'name email rollNumber section department')
            .populate('classId', 'className subject')
            .sort({ date: -1 });

        const reportData = marks.map(mark => ({
            studentName: mark.studentId.name,
            studentEmail: mark.studentId.email,
            rollNumber: mark.studentId.rollNumber || 'N/A',
            section: mark.studentId.section || 'N/A',
            department: mark.studentId.department || 'N/A',
            className: mark.classId.className,
            subject: mark.classId.subject || mark.subject,
            examType: mark.examType,
            totalMarks: mark.totalMarks,
            obtainedMarks: mark.obtainedMarks,
            percentage: mark.percentage.toFixed(2),
            grade: mark.grade,
            remarks: mark.remarks,
            date: new Date(mark.date).toLocaleDateString('en-IN')
        }));

        if (format === 'json') {
            return res.json(reportData);
        }

        if (format === 'csv') {
            const csv = convertToCSV(reportData);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=marks-report-${new Date().toISOString().split('T')[0]}.csv`);
            return res.send(csv);
        }

        if (format === 'pdf') {
            return generatePdfMarksReport(res, reportData);
        }

        if (format === 'xlsx' || format === 'excel') {
            return generateExcelMarksReport(res, reportData);
        }

        res.status(400).json({ message: 'Invalid format' });
    } catch (error) {
        res.status(500).json({ message: 'Error generating report', error: error.message });
    }
};

// Convert array of objects to CSV
function convertToCSV(data) {
    if (!data || data.length === 0) return '';

    const headers = Object.keys(data[0]);
    const csv = [headers.join(',')];

    data.forEach(row => {
        const values = headers.map(header => {
            const value = row[header];
            // Escape quotes and wrap in quotes if contains comma
            return `"${String(value).replace(/"/g, '""')}"`;
        });
        csv.push(values.join(','));
    });

    return csv.join('\n');
}

// Generate PDF marks report
async function generatePdfMarksReport(res, reportData) {
    const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=marks-report-${new Date().toISOString().split('T')[0]}.pdf`);

    doc.pipe(res);

    // Header
    doc.fontSize(20).font('Helvetica-Bold').fillColor('#1e40af')
        .text('MARKS REPORT', { align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(10).font('Helvetica').fillColor('#64748b')
        .text(`Generated on: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}`, { align: 'center' });

    doc.moveDown(0.8);

    // Table
    const tableTop = doc.y;
    const pageHeight = doc.page.height;
    const margin = 40;
    const pageWidth = doc.page.width - 2 * margin;

    const columns = [
        { label: 'Name', width: 90 },
        { label: 'Email', width: 110 },
        { label: 'Roll No', width: 70 },
        { label: 'Section', width: 60 },
        { label: 'Subject', width: 80 },
        { label: 'Exam Type', width: 70 },
        { label: 'Marks', width: 50 },
        { label: 'Grade', width: 45 },
        { label: 'Date', width: 70 }
    ];

    // Table header
    let xPos = margin;
    doc.rect(margin, tableTop, pageWidth, 22).fill('#1e40af');
    doc.fillColor('#ffffff').fontSize(9).font('Helvetica-Bold');

    columns.forEach(col => {
        doc.text(col.label, xPos, tableTop + 6, { width: col.width, align: 'center' });
        xPos += col.width;
    });

    // Table rows
    let currentY = tableTop + 22;
    const rowHeight = 18;

    reportData.forEach((row, index) => {
        // Check if need to add new page
        if (currentY + rowHeight > pageHeight - margin) {
            doc.addPage();
            currentY = margin;
            
            // Repeat header on new page
            xPos = margin;
            doc.rect(margin, currentY, pageWidth, 22).fill('#1e40af');
            doc.fillColor('#ffffff').fontSize(9).font('Helvetica-Bold');
            columns.forEach(col => {
                doc.text(col.label, xPos, currentY + 6, { width: col.width, align: 'center' });
                xPos += col.width;
            });
            currentY += 22;
        }

        // Alternate row colors
        const rowColor = index % 2 === 0 ? '#f8fafc' : '#ffffff';
        doc.rect(margin, currentY, pageWidth, rowHeight).fill(rowColor);

        xPos = margin;
        doc.fillColor('#334155').fontSize(8).font('Helvetica');

        const marksText = `${row.obtainedMarks}/${row.totalMarks}`;
        const rowData = [
            row.studentName,
            row.studentEmail,
            row.rollNumber,
            row.section,
            row.subject,
            row.examType,
            marksText,
            row.grade,
            row.date
        ];

        rowData.forEach((data, i) => {
            doc.text(String(data).substring(0, 20), xPos, currentY + 3, { width: columns[i].width, align: 'center' });
            xPos += columns[i].width;
        });

        currentY += rowHeight;
    });

    // Footer
    doc.fontSize(8).fillColor('#94a3b8').font('Helvetica')
        .text('This is an automatically generated report from the Smart Attendance Management System.', margin, doc.page.height - 30, { align: 'center' });

    doc.end();
}

// Generate Excel marks report
async function generateExcelMarksReport(res, reportData) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Marks Report', {
        properties: { tabColor: { argb: '3B82F6' } }
    });

    // Title
    worksheet.mergeCells('A1:I1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'MARKS REPORT';
    titleCell.font = { size: 18, bold: true, color: { argb: '1E40AF' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    worksheet.getRow(1).height = 30;

    // Generated date
    worksheet.mergeCells('A2:I2');
    const dateCell = worksheet.getCell('A2');
    dateCell.value = `Generated on: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}`;
    dateCell.font = { size: 10, color: { argb: '64748B' } };
    dateCell.alignment = { horizontal: 'center' };

    worksheet.getRow(3).height = 5;

    // Headers
    const headers = ['Student Name', 'Email', 'Roll Number', 'Section', 'Subject', 'Exam Type', 'Obtained/Total', 'Percentage', 'Grade', 'Date'];
    const headerRow = worksheet.getRow(4);
    headers.forEach((header, index) => {
        const cell = headerRow.getCell(index + 1);
        cell.value = header;
        cell.font = { size: 11, bold: true, color: { argb: 'FFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E40AF' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    });
    headerRow.height = 25;

    // Set column widths
    worksheet.columns = [
        { width: 25 },
        { width: 30 },
        { width: 15 },
        { width: 12 },
        { width: 20 },
        { width: 15 },
        { width: 18 },
        { width: 12 },
        { width: 10 },
        { width: 12 }
    ];

    // Data rows
    reportData.forEach((row, index) => {
        const dataRow = worksheet.getRow(5 + index);
        const marksText = `${row.obtainedMarks}/${row.totalMarks}`;

        dataRow.values = [
            row.studentName,
            row.studentEmail,
            row.rollNumber,
            row.section,
            row.subject,
            row.examType,
            marksText,
            row.percentage + '%',
            row.grade,
            row.date
        ];

        // Alternate row colors
        const fillColor = index % 2 === 0 ? { argb: 'F8FAFC' } : { argb: 'FFFFFF' };
        dataRow.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: fillColor };
            cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            cell.font = { size: 10 };
            cell.border = {
                top: { style: 'thin', color: { argb: 'E2E8F0' } },
                bottom: { style: 'thin', color: { argb: 'E2E8F0' } },
                left: { style: 'thin', color: { argb: 'E2E8F0' } },
                right: { style: 'thin', color: { argb: 'E2E8F0' } }
            };
        });
        dataRow.height = 18;
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=marks-report-${new Date().toISOString().split('T')[0]}.xlsx`);

    await workbook.xlsx.write(res);
    res.end();
}
