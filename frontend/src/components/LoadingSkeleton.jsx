import React from 'react';
import { motion } from 'framer-motion';

const LoadingSkeleton = ({ className }) => {
  return (
    <div className={`overflow-hidden bg-muted/50 rounded-lg ${className}`}>
      <motion.div
        className="w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent"
        animate={{
          x: ['-100%', '100%'],
        }}
        transition={{
          repeat: Infinity,
          duration: 1.5,
          ease: 'linear',
        }}
      />
    </div>
  );
};

export default LoadingSkeleton;
