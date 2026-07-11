import React from 'react';
import { STATUS_MAP } from './data.js';

export const Avatar = ({ name, status }) => {
  const s = STATUS_MAP[status];
  const c = s ? `var(--${s.tone})` : 'var(--ink-3)';
  const bg = s ? `var(--${s.tone}-bg)` : 'var(--bg-2)';
  return (
    <div style={{
      width: 34, height: 34, borderRadius: '50%',
      background: bg, color: c,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 700, fontSize: 14, flexShrink: 0,
      border: `1px solid color-mix(in oklab, ${c} 22%, transparent)`,
    }}>
      {name.charAt(0)}
    </div>
  );
};
