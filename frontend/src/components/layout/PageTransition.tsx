import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { isValidElement, cloneElement } from 'react';
import type { ReactNode } from 'react';

interface PageTransitionProps {
  children: ReactNode;
}

export default function PageTransition({ children }: PageTransitionProps) {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ filter: 'blur(10px)', opacity: 1 }}
        animate={{ filter: 'blur(0px)', opacity: 1 }}
        exit={{ display: 'none', transition: { duration: 0 } }}
        transition={{ 
          duration: 0.3, 
          ease: "easeOut"
        }}
        className="h-full w-full"
      >
        {isValidElement(children) 
          ? cloneElement(children as React.ReactElement<any>, { location: location }) 
          : children}
      </motion.div>
    </AnimatePresence>
  );
}
