const User = require('../models/User');

class BiometricService {
    async registerFace(userId, faceEmbeddings) {
        const user = await User.findByIdAndUpdate(
            userId,
            { faceEmbeddings, method: 'face' },
            { new: true }
        );
        if (!user) throw new Error('User not found');
        return user;
    }

    async verifyFace(userId, currentEmbeddings) {
        const user = await User.findById(userId);
        if (!user || !user.faceEmbeddings || user.faceEmbeddings.length === 0) {
            throw new Error('Biometric data not found');
        }

        const distance = this.euclideanDistance(user.faceEmbeddings, currentEmbeddings);
        const isMatch = distance < 0.6;
        
        return { success: isMatch, distance, match: 1 - distance };
    }

    async identifyFace(currentEmbeddings) {
        // Fetch users who have registered their face
        const users = await User.find({ role: 'Student', faceEmbeddings: { $ne: [] } });
        let bestMatch = null;
        let minDistance = 0.55; // Threshold for face-api matching

        for (const user of users) {
             const distance = this.euclideanDistance(user.faceEmbeddings, currentEmbeddings);
             if (distance < minDistance) {
                 minDistance = distance;
                 bestMatch = user;
             }
        }

        if (bestMatch) {
            return { 
                success: true, 
                user: { id: bestMatch._id, name: bestMatch.name, rollNumber: bestMatch.rollNumber, department: bestMatch.department }, 
                distance: minDistance 
            };
        }
        
        throw new Error('Face not recognized or no match found within threshold.');
    }

    // Support function to calculate Euclidean Distance
    euclideanDistance(arr1, arr2) {
        if (!arr1 || !arr2 || arr1.length !== arr2.length) return Number.MAX_VALUE;
        let sum = 0;
        for (let i = 0; i < arr1.length; i++) {
            sum += Math.pow(arr1[i] - arr2[i], 2);
        }
        return Math.sqrt(sum);
    }

    async registerFingerprint(userId, biometricId) {
        const user = await User.findByIdAndUpdate(
            userId,
            { biometricId, method: 'fingerprint' },
            { new: true }
        );
        return user;
    }
}

module.exports = new BiometricService();
