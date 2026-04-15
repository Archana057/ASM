const User = require('../models/User');
const tokenService = require('./tokenService');

class AuthService {
    async registerUser(userData) {
        const { email, role } = userData;
        
        const userExists = await User.findOne({ email });
        if (userExists) {
            throw new Error('User already exists');
        }

        const user = await User.create({
            ...userData,
            rollNumber: role === 'Student' ? (userData.rollNumber || userData.collegeId) : undefined,
            department: ['Student', 'Faculty'].includes(role) ? userData.department : undefined,
            subjects: role === 'Faculty' ? userData.subjects : undefined,
        });

        const token = tokenService.generateAuthToken(user._id, user.role);
        return { user, token };
    }

    async loginUser(email, password) {
        const user = await User.findOne({ email });
        if (user && (await user.comparePassword(password))) {
            if (user.isActive === false) {
                throw new Error('Your account has been deactivated. Please contact the administrator.');
            }
            const token = tokenService.generateAuthToken(user._id, user.role);
            return { user, token };
        }
        throw new Error('Invalid email or password');
    }

    async updateProfile(userId, updateData) {
        const user = await User.findByIdAndUpdate(userId, updateData, { new: true }).select('-password');
        if (!user) throw new Error('User not found');
        return user;
    }
}

module.exports = new AuthService();
