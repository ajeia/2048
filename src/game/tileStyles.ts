import type React from 'react';

export function getTileThemeStyle(value: number): React.CSSProperties {
  const key = value <= 2048 ? String(value) : 'hi';
  return {
    '--tile-bg': `var(--t-${key}-bg)`,
    '--tile-fg': `var(--t-${key}-fg)`,
  } as React.CSSProperties;
}

export function getTileFontSizeClasses(value: number): string {
  if (value < 100) return 'text-[clamp(2rem,9.5vw,3rem)]';
  if (value < 1000) return 'text-[clamp(1.65rem,7.8vw,2.55rem)]';
  if (value < 10000) return 'text-[clamp(1.35rem,6.1vw,2.05rem)]';
  return 'text-[clamp(1.1rem,4.8vw,1.6rem)]';
}
