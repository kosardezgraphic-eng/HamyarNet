import React from 'react';

export const HamyarWingLogo: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="wingTop" x1="8" y1="8" x2="54" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F59E0B" />
        <stop offset="50%" stopColor="#EC4899" />
        <stop offset="100%" stopColor="#6366F1" />
      </linearGradient>
      <linearGradient id="wingMid" x1="12" y1="22" x2="58" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="50%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#3B82F6" />
      </linearGradient>
      <linearGradient id="wingLow" x1="16" y1="36" x2="54" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#7C3AED" />
        <stop offset="100%" stopColor="#06B6D4" />
      </linearGradient>
    </defs>
    <path d="M10 14C24 10 40 16 54 30C40 27 25 28 13 24C10 22 8 17 10 14Z" fill="url(#wingTop)" />
    <path d="M14 26C29 24 44 30 56 42C41 39 27 40 16 35C12 33 11 29 14 26Z" fill="url(#wingMid)" />
    <path d="M19 38C32 37 44 42 52 51C39 48 28 49 20 45C17 43 17 40 19 38Z" fill="url(#wingLow)" />
    <path d="M13 19C17 11 26 9 32 13C24 15 19 20 15 26L13 19Z" fill="#FBBF24" opacity="0.9" />
  </svg>
);

export const GoogleGLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} xmlns="http://www.w3.org/2000/svg">
    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
    <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.04v3.14C3.05 21.18 7.21 24 12 24Z" />
    <path fill="#FBBC05" d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.04A11.97 11.97 0 0 0 0 11.68c0 1.94.46 3.77 1.04 5.5l3.99-3.14Z" />
    <path fill="#EA4335" d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.04 6.18l3.99 3.14c.98-2.94 3.73-4.57 6.97-4.57Z" />
  </svg>
);

export const GoogleLensLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M9 3H7a4 4 0 0 0-4 4v2" stroke="#EA4335" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M15 3h2a4 4 0 0 1 4 4v2" stroke="#FBBC05" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M3 15v2a4 4 0 0 0 4 4h2" stroke="#4285F4" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M21 15v2a4 4 0 0 1-4 4h-2" stroke="#34A853" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="12" cy="12" r="3.2" fill="#4285F4" />
    <circle cx="18.2" cy="18.2" r="1.7" fill="#34A853" />
  </svg>
);
