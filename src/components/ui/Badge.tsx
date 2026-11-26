import { type ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  color?: string;
  bgColor?: string;
  className?: string;
}

export function Badge({ children, color, bgColor, className = '' }: BadgeProps) {
  const style = color && bgColor ? { color, backgroundColor: bgColor } : undefined;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        !style ? 'bg-gray-100 text-gray-700' : ''
      } ${className}`}
      style={style}
    >
      {children}
    </span>
  );
}
