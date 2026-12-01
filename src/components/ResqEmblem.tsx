import React from "react";

interface ResqEmblemProps {
  className?: string;
}

export const ResqEmblem: React.FC<ResqEmblemProps> = ({ className = "w-8 h-8" }) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="6"
        fill="#050e1c"
        stroke="#00d9ff"
        strokeWidth="1.5"
        strokeOpacity="0.6"
      />
      <circle cx="20" cy="20" r="12" stroke="#00d9ff" strokeWidth="1.2" strokeDasharray="3 2" />
      <circle cx="20" cy="20" r="7" stroke="#44ddc2" strokeWidth="1.4" />
      <path d="M20 4V10M20 30V36M4 20H10M30 20H36" stroke="#00d9ff" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M20 20L28 12" stroke="#44ddc2" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="20" cy="20" r="2.5" fill="#00d9ff" />
    </svg>
  );
};
