import React from 'react';

const BLUE = 'var(--cf-icon-blue, #1d4ed8)';
const RED = 'var(--cf-icon-red, #dc2626)';
const INK = 'var(--cf-icon-ink, #111827)';

const Dot = ({ cx, cy, fill = BLUE, r = 2.6 }) => (
  <circle cx={cx} cy={cy} r={r} fill={fill} stroke={INK} strokeWidth={1.2} />
);

/**
 * Full ChalkFlow / GeoGebra vector icons ported from GeoGebraMiniIcon.tsx.
 */
export const ConstructionMiniIcon = ({ id }) => {
  const renderGraphic = () => {
    switch (id) {
      case 'move-point':
        return (
          <path
            d="M 8 5 L 8 21.5 L 12.6 17.4 L 15.8 23.2 L 18.2 21.9 L 15 16.2 L 20.6 15.6 Z"
            fill="var(--cf-icon-surface, #ffffff)"
            stroke={INK}
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
        );

      case 'point':
        return (
          <>
            <Dot cx={10.5} cy={19} r={3.1} />
            <text
              x={17.5}
              y={14}
              textAnchor="middle"
              fontFamily="Inter, sans-serif"
              fontWeight={700}
              fontSize={12.5}
              fill={BLUE}
            >
              A
            </text>
          </>
        );

      case 'point-on-object':
        return (
          <>
            <path d="M 4 21 Q 13 4 24 19" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
            <Dot cx={13.5} cy={12.4} fill={BLUE} r={2.9} />
          </>
        );

      case 'point-on-line':
        return (
          <>
            <line x1={3} y1={22} x2={25} y2={6} stroke={INK} strokeWidth={1.5} />
            <Dot cx={7.5} cy={18.7} r={2.2} />
            <Dot cx={20.5} cy={9.3} r={2.2} />
            <Dot cx={15.2} cy={13.1} fill={RED} r={2.8} />
          </>
        );

      case 'midpoint':
        return (
          <>
            <line x1={6} y1={21} x2={22} y2={7} stroke={INK} strokeWidth={1.5} />
            <Dot cx={6} cy={21} r={2.3} />
            <Dot cx={22} cy={7} r={2.3} />
            <Dot cx={14} cy={14} fill={RED} r={2.8} />
          </>
        );

      case 'projection':
        return (
          <>
            <line x1={3} y1={22} x2={25} y2={17} stroke={INK} strokeWidth={1.6} />
            <line x1={12.5} y1={7} x2={15.4} y2={19.2} stroke={RED} strokeWidth={1.5} strokeDasharray="2.2 1.8" />
            <path d="M 14.5 15.8 L 17.8 15.1 L 18.5 18.4" fill="none" stroke={RED} strokeWidth={1.1} />
            <Dot cx={12.5} cy={7} r={2.5} />
            <Dot cx={15.4} cy={19.2} fill={RED} r={2.4} />
          </>
        );

      case 'intersection':
        return (
          <>
            <line x1={4} y1={22} x2={24} y2={6} stroke={INK} strokeWidth={1.5} />
            <line x1={5} y1={7} x2={23} y2={22} stroke={INK} strokeWidth={1.5} />
            <Dot cx={14} cy={14.2} fill={RED} r={2.9} />
          </>
        );

      case 'parallelogram-4th':
        return (
          <>
            <polygon
              points="5.5,20.5 18,20.5 22.5,8.5 10,8.5"
              fill="none"
              stroke={INK}
              strokeWidth={1.35}
              strokeDasharray="2.5 2"
            />
            <line x1={5.5} y1={20.5} x2={18} y2={20.5} stroke={INK} strokeWidth={1.55} />
            <line x1={18} y1={20.5} x2={22.5} y2={8.5} stroke={INK} strokeWidth={1.55} />
            <Dot cx={5.5} cy={20.5} r={2.2} />
            <Dot cx={18} cy={20.5} r={2.2} />
            <Dot cx={22.5} cy={8.5} r={2.2} />
            <Dot cx={10} cy={8.5} fill={RED} r={2.5} />
          </>
        );

      case 'segment-2pt':
        return (
          <>
            <line x1={6.5} y1={20.5} x2={21.5} y2={7.5} stroke={INK} strokeWidth={1.6} />
            <Dot cx={6.5} cy={20.5} />
            <Dot cx={21.5} cy={7.5} />
          </>
        );

      case 'line-2pt':
        return (
          <>
            <line x1={2.5} y1={23} x2={25.5} y2={5} stroke={INK} strokeWidth={1.6} />
            <Dot cx={9.5} cy={17.5} />
            <Dot cx={18.5} cy={10.5} />
          </>
        );

      case 'ray-2pt':
        return (
          <>
            <line x1={6.5} y1={21} x2={25.5} y2={5.5} stroke={INK} strokeWidth={1.6} />
            <Dot cx={6.5} cy={21} />
            <Dot cx={17.5} cy={12} />
          </>
        );

      case 'vector-2pt':
        return (
          <>
            <line x1={6} y1={21.5} x2={20.2} y2={8.8} stroke={INK} strokeWidth={1.6} />
            <polygon points="22.8,6.5 16.5,8.2 20.1,12.2" fill={INK} />
            <Dot cx={6} cy={21.5} />
          </>
        );

      case 'perp-line':
        return (
          <>
            <line x1={2.5} y1={21.5} x2={25.5} y2={16.5} stroke={INK} strokeWidth={1.6} />
            <line x1={11.5} y1={2.5} x2={16.5} y2={25.5} stroke={RED} strokeWidth={1.6} />
            <Dot cx={13.1} cy={9.8} />
          </>
        );

      case 'perp-segment':
        return (
          <>
            <line x1={2.5} y1={21.5} x2={25.5} y2={16.5} stroke={INK} strokeWidth={1.6} />
            <line x1={12.4} y1={6.6} x2={14.8} y2={18.8} stroke={RED} strokeWidth={1.6} />
            <polyline points="14.1,15.3 17.6,14.6 18.3,18.1" fill="none" stroke={RED} strokeWidth={1.1} />
            <Dot cx={12.4} cy={6.6} />
          </>
        );

      case 'perp-plane':
        return (
          <>
            <polygon
              points="7.5,14.5 24,14.5 20.5,22 4,22"
              fill="var(--cf-icon-muted, #f1f5f9)"
              stroke={INK}
              strokeWidth={1.45}
              strokeLinejoin="round"
            />
            <line x1={14} y1={5} x2={14} y2={18.2} stroke={RED} strokeWidth={1.6} />
            <polyline points="14,15 17.2,15 17.2,18.2" fill="none" stroke={RED} strokeWidth={1.1} />
            <Dot cx={14} cy={5} />
            <Dot cx={14} cy={18.2} r={2} fill={RED} />
          </>
        );

      case 'parallel-line':
        return (
          <>
            <line x1={3} y1={22.5} x2={25} y2={13} stroke={INK} strokeWidth={1.6} />
            <line x1={3} y1={14} x2={25} y2={4.5} stroke={RED} strokeWidth={1.6} />
            <Dot cx={14} cy={9.2} />
          </>
        );

      case 'angle-bisector':
        return (
          <>
            <line x1={5} y1={19} x2={23.5} y2={6.5} stroke={INK} strokeWidth={1.45} />
            <line x1={5} y1={19} x2={24.5} y2={23} stroke={INK} strokeWidth={1.45} />
            <line x1={5} y1={19} x2={25} y2={14.6} stroke={RED} strokeWidth={1.6} />
            <Dot cx={5} cy={19} r={2.4} />
          </>
        );

      case 'angle-bisector-segment':
        return (
          <>
            <line x1={4.5} y1={18.5} x2={21} y2={6} stroke={INK} strokeWidth={1.4} />
            <line x1={4.5} y1={18.5} x2={23} y2={22.5} stroke={INK} strokeWidth={1.4} />
            <line x1={21} y1={6} x2={23} y2={22.5} stroke={INK} strokeWidth={1.2} strokeDasharray="2 1.5" />
            <line x1={4.5} y1={18.5} x2={21.9} y2={13.5} stroke={RED} strokeWidth={1.65} />
            <Dot cx={4.5} cy={18.5} r={2.3} />
            <Dot cx={21.9} cy={13.5} r={2.1} fill={RED} />
          </>
        );

      case 'plane-select':
      case 'polygon-free':
        return (
          <>
            <polygon
              points="9,6 22.5,14.5 7,22"
              fill="#e9c8b4"
              fillOpacity={0.85}
              stroke="#9a3412"
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
            <Dot cx={9} cy={6} />
            <Dot cx={22.5} cy={14.5} />
            <Dot cx={7} cy={22} />
          </>
        );

      case 'circle-center-pt':
        return (
          <>
            <circle cx={14} cy={14.5} r={9} fill="none" stroke={INK} strokeWidth={1.6} />
            <Dot cx={14} cy={14.5} />
            <Dot cx={20.5} cy={8.2} />
          </>
        );

      case 'circumcircle':
        return (
          <>
            <circle cx={14} cy={14.5} r={8.8} fill="none" stroke={INK} strokeWidth={1.6} />
            <Dot cx={6.4} cy={10.1} r={2.4} />
            <Dot cx={21.6} cy={10.1} r={2.4} />
            <Dot cx={14} cy={23.3} r={2.4} />
          </>
        );

      case 'angle-mark':
        return (
          <>
            <path d="M 7 18 L 15.6 11.4 A 11 11 0 0 1 17.5 21.1 Z" fill="#fecaca" stroke={RED} strokeWidth={1.3} />
            <line x1={7} y1={18} x2={19.5} y2={8} stroke={INK} strokeWidth={1.5} />
            <line x1={7} y1={18} x2={22} y2={22.5} stroke={INK} strokeWidth={1.5} />
            <Dot cx={7} cy={18} r={2.3} />
            <Dot cx={19.5} cy={8} r={2.3} />
            <Dot cx={22} cy={22.5} r={2.3} />
            <text x={21.5} y={17.5} textAnchor="middle" fontFamily="serif" fontSize={9.5} fontWeight={700} fill={RED}>
              α
            </text>
          </>
        );

      case 'angle-double':
        return (
          <>
            <path d="M 14.4 12.1 A 9.5 9.5 0 0 1 16.1 20.7" fill="none" stroke={RED} strokeWidth={1.3} />
            <path d="M 16.6 10.3 A 12.4 12.4 0 0 1 18.8 21.6" fill="none" stroke={RED} strokeWidth={1.3} />
            <line x1={7} y1={18} x2={20} y2={7.5} stroke={INK} strokeWidth={1.5} />
            <line x1={7} y1={18} x2={22.5} y2={22.5} stroke={INK} strokeWidth={1.5} />
            <Dot cx={7} cy={18} r={2.3} />
            <Dot cx={20} cy={7.5} r={2.2} />
            <Dot cx={22.5} cy={22.5} r={2.2} />
          </>
        );

      case 'equal-angle-mark':
        return (
          <>
            <path d="M 15.6 11.1 A 11 11 0 0 1 17.5 21.1" fill="none" stroke={RED} strokeWidth={1.4} />
            <line x1={15.6} y1={16.1} x2={20.4} y2={15.2} stroke={RED} strokeWidth={1.5} />
            <line x1={7} y1={18} x2={20} y2={7.5} stroke={INK} strokeWidth={1.5} />
            <line x1={7} y1={18} x2={22.5} y2={22.5} stroke={INK} strokeWidth={1.5} />
            <Dot cx={7} cy={18} r={2.3} />
            <Dot cx={20} cy={7.5} r={2.2} />
            <Dot cx={22.5} cy={22.5} r={2.2} />
          </>
        );

      case 'angle-double-tick':
        return (
          <>
            <path d="M 15.6 11.1 A 11 11 0 0 1 17.5 21.1" fill="none" stroke={RED} strokeWidth={1.4} />
            <line x1={15.2} y1={14.5} x2={19.8} y2={13.0} stroke={RED} strokeWidth={1.4} />
            <line x1={15.9} y1={17.4} x2={20.6} y2={16.9} stroke={RED} strokeWidth={1.4} />
            <line x1={7} y1={18} x2={20} y2={7.5} stroke={INK} strokeWidth={1.5} />
            <line x1={7} y1={18} x2={22.5} y2={22.5} stroke={INK} strokeWidth={1.5} />
            <Dot cx={7} cy={18} r={2.3} />
            <Dot cx={20} cy={7.5} r={2.2} />
            <Dot cx={22.5} cy={22.5} r={2.2} />
          </>
        );

      case 'right-angle-mark':
        return (
          <>
            <rect x={8} y={13} width={7} height={7} fill="#fecaca" stroke={RED} strokeWidth={1.3} />
            <line x1={8} y1={20} x2={8} y2={6} stroke={INK} strokeWidth={1.5} />
            <line x1={8} y1={20} x2={22.5} y2={20} stroke={INK} strokeWidth={1.5} />
            <Dot cx={8} cy={20} r={2.3} />
            <Dot cx={8} cy={6} r={2.2} />
            <Dot cx={22.5} cy={20} r={2.2} />
          </>
        );

      case 'fixed-angle':
        return (
          <>
            <path d="M 7 18 L 15.6 11.4 A 11 11 0 0 1 17.5 21.1 Z" fill="#fecaca" stroke={RED} strokeWidth={1.3} />
            <line x1={7} y1={18} x2={22} y2={22.5} stroke={INK} strokeWidth={1.5} />
            <Dot cx={7} cy={18} r={2.3} />
            <Dot cx={22} cy={22.5} r={2.3} />
            <Dot cx={19.5} cy={8} fill={RED} r={2.4} />
            <text x={21.5} y={17.5} textAnchor="middle" fontFamily="serif" fontSize={9.5} fontWeight={700} fill={RED}>
              α
            </text>
          </>
        );

      case 'reflect-axis':
        return (
          <>
            <line x1={4} y1={4} x2={24} y2={24} stroke={INK} strokeWidth={1.6} />
            <Dot cx={8} cy={19.5} r={2.6} />
            <Dot cx={20} cy={8.5} fill={RED} r={2.6} />
          </>
        );

      case 'reflect-center':
        return (
          <>
            <Dot cx={7} cy={21} r={2.5} />
            <Dot cx={14} cy={14} r={2.5} />
            <Dot cx={21} cy={7} fill={RED} r={2.5} />
          </>
        );

      case 'reflect-circle':
        return (
          <>
            <path d="M 9 3.5 A 16 16 0 0 0 24.5 19" fill="none" stroke={INK} strokeWidth={1.6} />
            <Dot cx={7} cy={20.5} r={2.6} />
            <Dot cx={20} cy={9.5} fill={RED} r={2.6} />
          </>
        );

      case 'rotate-pt':
        return (
          <>
            <path d="M 8 21 L 11 11.5 A 10 10 0 0 1 18 19 Z" fill="var(--cf-icon-soft, #e2e8f0)" stroke={INK} strokeWidth={1.1} />
            <text x={13.2} y={17.6} textAnchor="middle" fontFamily="serif" fontSize={8.5} fontWeight={700} fill="var(--cf-icon-sub, #475569)">
              α
            </text>
            <Dot cx={8} cy={21} r={2.4} />
            <Dot cx={21} cy={19} r={2.4} />
            <Dot cx={12} cy={7} fill={RED} r={2.5} />
          </>
        );

      case 'translate-vec':
        return (
          <>
            <line x1={6.5} y1={16.5} x2={18.5} y2={7.5} stroke="var(--cf-icon-sub, #64748b)" strokeWidth={1.4} />
            <polygon points="20.5,6 15,7.2 17.8,10.8" fill="var(--cf-icon-sub, #64748b)" />
            <line x1={11} y1={22.5} x2={22.5} y2={13.5} stroke={INK} strokeWidth={1.7} />
            <polygon points="24.8,11.8 18.8,13.4 21.8,17.1" fill={INK} />
            <Dot cx={6.5} cy={16.5} r={2.3} />
            <Dot cx={20.5} cy={6} fill={RED} r={2.3} />
          </>
        );

      case 'homothety-pt':
        return (
          <>
            <line x1={6.5} y1={21.5} x2={21.5} y2={6.5} stroke="var(--cf-icon-sub, #64748b)" strokeWidth={1.25} strokeDasharray="1.8 1.6" />
            <text x={12} y={12} textAnchor="middle" fontFamily="sans-serif" fontSize={8.5} fontWeight={700} fill="var(--cf-icon-sub, #64748b)">
              k
            </text>
            <Dot cx={6.5} cy={21.5} r={2.3} />
            <Dot cx={12.5} cy={15.5} r={2.3} />
            <Dot cx={21.5} cy={6.5} fill={RED} r={2.5} />
          </>
        );

      case 'text-with-number':
        return (
          <>
            <rect
              x={3.5}
              y={5}
              width={21}
              height={18}
              rx={3}
              fill="var(--cf-icon-surface, #ffffff)"
              stroke={INK}
              strokeWidth={1.3}
              strokeDasharray="2.4 1.6"
            />
            <text
              x={13.5}
              y={18.5}
              textAnchor="middle"
              fontFamily="Georgia, serif"
              fontWeight={700}
              fontSize={13.5}
              fill={BLUE}
            >
              A
            </text>
            <line x1={20} y1={8.5} x2={20} y2={19.5} stroke={RED} strokeWidth={1.5} strokeLinecap="round" />
          </>
        );

      default:
        return (
          <>
            <polygon points="14,5 23,22 5,22" fill="none" stroke={INK} strokeWidth={1.5} />
            <Dot cx={14} cy={15} fill={RED} r={2.4} />
          </>
        );
    }
  };

  return (
    <span className="cf-mini-icon-box">
      <svg viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">
        {renderGraphic()}
      </svg>
    </span>
  );
};
