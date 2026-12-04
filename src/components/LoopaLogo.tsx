import React from 'react';

interface LoopaLogoProps {
  size?: number;
  className?: string;
}

export const LoopaLogo: React.FC<LoopaLogoProps> = ({
  size = 24,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="14" fill="#151917" stroke="#2B3430" strokeWidth="2" />
    <path
      d="M21 19H35.5C43.5 19 50 25.5 50 33.5C50 41.5 43.5 48 35.5 48H24.5"
      stroke="#22C55E"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19 16V41.5C19 43.4 20.6 45 22.5 45H36"
      stroke="#E6ECE8"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="35.5" cy="32" r="4.8" fill="#22C55E" />
    <circle cx="35.5" cy="32" r="2" fill="#0B0D0C" />
  </svg>
);
