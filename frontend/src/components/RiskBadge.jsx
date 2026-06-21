import React from 'react';

const COLORS = {
  LOW: { bg: '#103620', fg: '#4ade80', border: '#1e5e36' },
  MEDIUM: { bg: '#3a2f0c', fg: '#fbbf24', border: '#6b5413' },
  HIGH: { bg: '#3a1212', fg: '#f87171', border: '#6b1f1f' }
};

export default function RiskBadge({ level, score }) {
  const palette = COLORS[level] || COLORS.LOW;
  return (
    <span
      className="risk-badge"
      style={{
        backgroundColor: palette.bg,
        color: palette.fg,
        borderColor: palette.border
      }}
    >
      {level}
      {typeof score === 'number' ? ` · ${score}` : ''}
    </span>
  );
}
