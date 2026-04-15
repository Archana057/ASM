import React from 'react';
import { motion } from 'framer-motion';

const GlassCard = ({ children, className = '', delay = 0, hover = true, ...props }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay, ease: [0.16, 1, 0.3, 1] }}
            className={`glass-card ${hover ? 'hover-lift' : ''} ${className}`}
            {...props}
        >
            {children}
        </motion.div>
    );
};

export default GlassCard;
