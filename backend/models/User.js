const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['Admin', 'Faculty', 'Student'], required: true },
    profileImage: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    
    // Biometric fields
    biometricId: { type: String, unique: true, sparse: true },
    faceEmbeddings: { type: Array, default: [] }, // For face-api.js embeddings
    
    // Contact Information
    phone: { type: String, sparse: true },
    
    // Student specific fields
    rollNumber: { type: String, sparse: true, unique: true },
    department: { type: String },
    year: { type: String },
    section: { type: String },
    
    // Analytics & Stats (Real-time computation cache)
    attendanceStats: {
        percentage: { type: Number, default: 0 },
        totalClasses: { type: Number, default: 0 },
        presentCount: { type: Number, default: 0 }
    },
    riskLevel: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Low' },
    streak: { type: Number, default: 0 },
    achievements: [{ type: String }],

    // Faculty specific fields
    subjects: [{ type: String }],
    classes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Class' }],
    position: { 
        type: String, 
        enum: ['Professor', 'Assistant Professor', 'HOD', 'Principal'], 
        default: 'Professor' 
    },
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Method to verify password
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
