import { type ReactNode, useRef, useState } from 'react';

interface Tilt3DCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  onClick?: () => void;
  asButton?: boolean;
}

export function Tilt3DCard({
  children,
  className = '',
  maxTilt = 6,
  onClick,
  asButton = false,
}: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * maxTilt * 2;
    const rx = -(py - 0.5) * maxTilt * 2;
    setTilt({
      rx,
      ry,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      hovered: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });
  };

  const style: React.CSSProperties = {
    transform: tilt.hovered
      ? `perspective(950px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-3px)`
      : 'perspective(950px) rotateX(0deg) rotateY(0deg) translateY(0px)',
    transition: tilt.hovered
      ? 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 200ms ease'
      : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 260ms ease',
    willChange: 'transform',
  };

  const sheenStyle: React.CSSProperties = {
    background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(59, 130, 246, 0.12), transparent 58%)`,
    opacity: tilt.hovered ? 1 : 0,
    transition: 'opacity 180ms ease',
  };

  if (asButton && onClick) {
    return (
      <div
        ref={cardRef}
        style={style}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`relative rounded-xl glass-3d-surface overflow-hidden ${className}`}
      >
        <div
          aria-hidden="true"
          style={sheenStyle}
          className="pointer-events-none absolute inset-0"
        />
        <button
          type="button"
          onClick={onClick}
          className="relative z-10 w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-xl"
        >
          {children}
        </button>
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
      style={style}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative rounded-xl glass-3d-surface overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        style={sheenStyle}
        className="pointer-events-none absolute inset-0"
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
