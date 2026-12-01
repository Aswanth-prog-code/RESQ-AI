import React, { useState } from "react";
import { Satellite } from "lucide-react";

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = "",
  fallbackTitle = "EO / SAR Telemetry Viewport",
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-surface-container-lowest via-surface-container to-surface-container-high text-on-surface-variant p-6 text-center ${className}`}
      >
        <Satellite className="w-8 h-8 text-primary-container mb-2" />
        <span className="font-mono text-xs uppercase tracking-wider text-primary">
          {fallbackTitle}
        </span>
        <span className="text-xs text-outline mt-1 max-w-xs">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
