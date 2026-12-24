import React from 'react';

interface OrbitronLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<OrbitronLogoProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-lg',
  sm: 'w-9 h-9 rounded-xl',
  md: 'w-11 h-11 rounded-xl',
  lg: 'w-14 h-14 rounded-2xl',
  xl: 'w-20 h-20 rounded-2xl',
};

export const OrbitronLogo: React.FC<OrbitronLogoProps> = ({ size = 'sm', className = '' }) => {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-[#0B1220] border border-[#293A54] shadow-[0_0_18px_rgba(39,137,216,0.22)] ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src="/orbitron-logo.jpg"
        alt="ORBITRON Logo"
        className="w-full h-full object-contain select-none pointer-events-none"
        draggable={false}
      />
    </span>
  );
};

export const OrbitronWordmark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`font-display font-bold tracking-[0.08em] text-[#F6F8FC] ${className}`}>
    ORBIT<span className="text-[#F4A12F]">RON</span>
  </span>
);
