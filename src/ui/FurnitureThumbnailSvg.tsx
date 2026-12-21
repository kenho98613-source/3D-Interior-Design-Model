import React from 'react';
import type { FurnitureCategory } from '../types/model';

interface FurnitureThumbnailSvgProps {
  category: FurnitureCategory;
  generatorKey?: string;
  colorHex: string;
  sourceType?: 'procedural' | 'glb';
  className?: string;
}

/**
 * Minimalist Warm Cream Atelier vector illustration for each furniture catalog item.
 * Visually echoes the clean editorial silhouettes in Style 1 (Cream Atelier).
 */
export const FurnitureThumbnailSvg: React.FC<FurnitureThumbnailSvgProps> = ({
  category,
  generatorKey,
  colorHex,
  sourceType = 'procedural',
  className = 'h-16 w-24',
}) => {
  const stroke = '#6E5C4D';
  const oak = '#D8B890';
  const shadow = 'rgba(44, 38, 33, 0.08)';
  const accent = '#9E5834';

  if (sourceType === 'glb') {
    return (
      <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
        <ellipse cx="48" cy="56" rx="28" ry="5" fill={shadow} />
        <polygon
          points="48,12 74,25 48,38 22,25"
          fill={colorHex}
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <polygon
          points="22,25 48,38 48,55 22,42"
          fill="#E5DACB"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <polygon
          points="74,25 48,38 48,55 74,42"
          fill={oak}
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <text
          x="48"
          y="28"
          textAnchor="middle"
          fill="#2C2621"
          fontSize="8.5"
          fontWeight="700"
          fontFamily="Inter, sans-serif"
        >
          GLB
        </text>
      </svg>
    );
  }

  switch (category) {
    case 'sofa': {
      const isCurved = generatorKey === 'sofa_curved';
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="56" rx="36" ry="5" fill={shadow} />
          {/* Wooden plinth */}
          <rect x="15" y="47" width="66" height="4" rx="1.5" fill={oak} stroke={stroke} strokeWidth="1.1" />
          {/* Backrest */}
          <rect
            x="16"
            y="18"
            width="64"
            height="20"
            rx={isCurved ? 10 : 5}
            fill={colorHex}
            stroke={stroke}
            strokeWidth="1.35"
          />
          {/* Seat cushions */}
          <rect x="17" y="34" width="31" height="14" rx="4" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          <rect x="48" y="34" width="31" height="14" rx="4" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          {/* Armrests */}
          <rect x="11" y="27" width="9" height="21" rx={isCurved ? 4.5 : 3} fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          <rect x="76" y="27" width="9" height="21" rx={isCurved ? 4.5 : 3} fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          {/* Terracotta accent pillow */}
          <rect
            x="61"
            y="24"
            width="12"
            height="11"
            rx="2.5"
            transform="rotate(9 67 29.5)"
            fill={accent}
            stroke={stroke}
            strokeWidth="1"
          />
        </svg>
      );
    }

    case 'coffee_table': {
      const isOval = generatorKey === 'table_oval_lift';
      const isNesting = generatorKey === 'table_nesting';
      if (isNesting) {
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="44" cy="56" rx="28" ry="4.5" fill={shadow} />
            <line x1="28" y1="32" x2="28" y2="51" stroke={stroke} strokeWidth="1.5" />
            <line x1="56" y1="32" x2="56" y2="51" stroke={stroke} strokeWidth="1.5" />
            <ellipse cx="42" cy="29" rx="23" ry="8.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
            <line x1="54" y1="40" x2="54" y2="54" stroke={stroke} strokeWidth="1.4" />
            <line x1="72" y1="40" x2="72" y2="54" stroke={stroke} strokeWidth="1.4" />
            <ellipse cx="63" cy="38" rx="15" ry="6" fill={oak} stroke={stroke} strokeWidth="1.3" />
          </svg>
        );
      }
      if (isOval) {
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="56" rx="34" ry="5" fill={shadow} />
            <line x1="25" y1="36" x2="21" y2="53" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="71" y1="36" x2="75" y2="53" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
            <rect x="24" y="34" width="48" height="6" rx="2" fill={oak} stroke={stroke} strokeWidth="1.2" />
            <ellipse cx="48" cy="29" rx="31" ry="9" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="56" rx="24" ry="4.5" fill={shadow} />
          {/* Sculptural pedestal base */}
          <path
            d="M36 33 L39 52 Q48 56 57 52 L60 33 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <ellipse cx="48" cy="30" rx="25" ry="9.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          <ellipse cx="48" cy="29" rx="18" ry="5.5" stroke={stroke} strokeOpacity="0.28" strokeWidth="1" />
        </svg>
      );
    }

    case 'tv_console': {
      const isSlatted = generatorKey === 'tv_slatted_low';
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="56" rx="36" ry="4" fill={shadow} />
          {/* Wall-mounted TV hint */}
          <rect x="27" y="10" width="42" height="22" rx="2" fill="#2C2621" fillOpacity="0.82" />
          {/* Console body */}
          <rect
            x="11"
            y="38"
            width="74"
            height="13"
            rx={isSlatted ? 2.5 : 6}
            fill={colorHex}
            stroke={stroke}
            strokeWidth="1.35"
          />
          {/* Oak top trim */}
          <rect x="12" y="36.5" width="72" height="3.5" rx="1.5" fill={oak} stroke={stroke} strokeWidth="1" />
          {isSlatted ? (
            <>
              <line x1="22" y1="41" x2="22" y2="50" stroke={stroke} strokeOpacity="0.45" strokeWidth="1" />
              <line x1="28" y1="41" x2="28" y2="50" stroke={stroke} strokeOpacity="0.45" strokeWidth="1" />
              <line x1="34" y1="41" x2="34" y2="50" stroke={stroke} strokeOpacity="0.45" strokeWidth="1" />
              <line x1="62" y1="41" x2="62" y2="50" stroke={stroke} strokeOpacity="0.45" strokeWidth="1" />
              <line x1="68" y1="41" x2="68" y2="50" stroke={stroke} strokeOpacity="0.45" strokeWidth="1" />
              <line x1="74" y1="41" x2="74" y2="50" stroke={stroke} strokeOpacity="0.45" strokeWidth="1" />
            </>
          ) : (
            <>
              <line x1="36" y1="40" x2="36" y2="50" stroke={stroke} strokeOpacity="0.35" strokeWidth="1" />
              <line x1="60" y1="40" x2="60" y2="50" stroke={stroke} strokeOpacity="0.35" strokeWidth="1" />
            </>
          )}
        </svg>
      );
    }

    case 'bed': {
      const isSingle = generatorKey?.includes('single');
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="57" rx={isSingle ? 28 : 35} ry="4.5" fill={shadow} />
          {/* Headboard */}
          <rect
            x={isSingle ? 24 : 16}
            y="14"
            width={isSingle ? 48 : 64}
            height="19"
            rx="4"
            fill={oak}
            stroke={stroke}
            strokeWidth="1.35"
          />
          {/* Pillows */}
          {isSingle ? (
            <rect x="34" y="21" width="28" height="10" rx="3.5" fill="#FAF7F2" stroke={stroke} strokeWidth="1.2" />
          ) : (
            <>
              <rect x="22" y="21" width="23" height="10" rx="3.5" fill="#FAF7F2" stroke={stroke} strokeWidth="1.2" />
              <rect x="51" y="21" width="23" height="10" rx="3.5" fill="#FAF7F2" stroke={stroke} strokeWidth="1.2" />
            </>
          )}
          {/* Mattress + Duvet */}
          <rect
            x={isSingle ? 22 : 14}
            y="30"
            width={isSingle ? 52 : 68}
            height="19"
            rx="3.5"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="1.35"
          />
          {/* Platform storage base */}
          <rect
            x={isSingle ? 21 : 13}
            y="47"
            width={isSingle ? 54 : 70}
            height="7"
            rx="1.5"
            fill={oak}
            stroke={stroke}
            strokeWidth="1.25"
          />
        </svg>
      );
    }

    case 'wardrobe': {
      const isReeded = generatorKey === 'wardrobe_reeded';
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="59" rx="26" ry="3.5" fill={shadow} />
          <rect x="24" y="10" width="48" height="47" rx="2.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          <line x1="48" y1="10" x2="48" y2="57" stroke={stroke} strokeWidth="1.15" />
          {isReeded ? (
            <>
              <rect x="51" y="14" width="17" height="39" rx="1" fill="#E9EFF2" stroke={stroke} strokeWidth="1" />
              <line x1="55" y1="14" x2="55" y2="53" stroke="#9DB0BC" strokeWidth="0.8" />
              <line x1="59.5" y1="14" x2="59.5" y2="53" stroke="#9DB0BC" strokeWidth="0.8" />
              <line x1="64" y1="14" x2="64" y2="53" stroke="#9DB0BC" strokeWidth="0.8" />
            </>
          ) : (
            <rect x="52" y="25" width="16" height="16" rx="1.5" fill={oak} stroke={stroke} strokeWidth="1" />
          )}
          <line x1="44" y1="30" x2="44" y2="39" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    }

    case 'desk_chair': {
      if (generatorKey === 'chair_boucle') {
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="57" rx="19" ry="4" fill={shadow} />
            <line x1="36" y1="41" x2="33" y2="55" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="60" y1="41" x2="63" y2="55" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
            <path
              d="M31 24 C31 16, 65 16, 65 24 L65 38 C65 41, 31 41, 31 38 Z"
              fill={colorHex}
              stroke={stroke}
              strokeWidth="1.35"
            />
            <rect x="33" y="36" width="30" height="7" rx="3" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          </svg>
        );
      }
      if (generatorKey === 'nightstand_rounded') {
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="57" rx="20" ry="4" fill={shadow} />
            <line x1="34" y1="49" x2="34" y2="55" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="62" y1="49" x2="62" y2="55" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
            <rect x="30" y="21" width="36" height="29" rx="5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
            <line x1="30" y1="35" x2="66" y2="35" stroke={stroke} strokeWidth="1.1" />
            <rect x="44" y="26.5" width="8" height="2.2" rx="1" fill={oak} />
            <rect x="44" y="41" width="8" height="2.2" rx="1" fill={oak} />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="56" rx="34" ry="4.5" fill={shadow} />
          <line x1="20" y1="29" x2="20" y2="54" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="76" y1="29" x2="76" y2="54" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <rect x="16" y="22" width="64" height="9" rx="2.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          <line x1="48" y1="22" x2="48" y2="31" stroke={stroke} strokeOpacity="0.4" strokeWidth="1" />
          <circle cx="32" cy="26.5" r="1.2" fill={stroke} />
          <circle cx="64" cy="26.5" r="1.2" fill={stroke} />
        </svg>
      );
    }

    case 'dining':
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="56" rx="34" ry="4.5" fill={shadow} />
          <line x1="26" y1="30" x2="24" y2="54" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="70" y1="30" x2="72" y2="54" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <rect x="18" y="23" width="60" height="7" rx="2.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          {/* Side chair silhouettes */}
          <rect x="10" y="34" width="12" height="19" rx="2" fill="#F2ECE4" stroke={stroke} strokeWidth="1.15" />
          <rect x="74" y="34" width="12" height="19" rx="2" fill="#F2ECE4" stroke={stroke} strokeWidth="1.15" />
        </svg>
      );

    case 'rug': {
      const isRound = generatorKey === 'rug_round';
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          {isRound ? (
            <>
              <ellipse cx="48" cy="36" rx="30" ry="18" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
              <ellipse cx="48" cy="36" rx="22" ry="12.5" stroke={stroke} strokeOpacity="0.3" strokeDasharray="3 2" strokeWidth="1" />
            </>
          ) : (
            <>
              <polygon
                points="22,22 76,22 86,48 12,48"
                fill={colorHex}
                stroke={stroke}
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              <polygon
                points="27,27 71,27 79,43 19,43"
                stroke={stroke}
                strokeOpacity="0.32"
                strokeDasharray="3 2"
                strokeWidth="1"
              />
            </>
          )}
        </svg>
      );
    }

    case 'lighting':
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="57" rx="15" ry="3.5" fill={shadow} />
          {/* Warm glow halo */}
          <circle cx="48" cy="24" r="16" fill="#FFE6C2" fillOpacity="0.55" />
          <line x1="48" y1="27" x2="48" y2="55" stroke={stroke} strokeWidth="1.8" />
          <ellipse cx="48" cy="56" rx="10" ry="2.5" fill={oak} stroke={stroke} strokeWidth="1.2" />
          <path
            d="M36 28 L41 14 L55 14 L60 28 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <line x1="44" y1="14" x2="42" y2="28" stroke={stroke} strokeOpacity="0.3" strokeWidth="1" />
          <line x1="48" y1="14" x2="48" y2="28" stroke={stroke} strokeOpacity="0.3" strokeWidth="1" />
          <line x1="52" y1="14" x2="54" y2="28" stroke={stroke} strokeOpacity="0.3" strokeWidth="1" />
        </svg>
      );

    case 'decor':
    default:
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="57" rx="15" ry="3.5" fill={shadow} />
          {/* Cream ceramic planter */}
          <path
            d="M38 41 L40 55 Q48 58 56 55 L58 41 Z"
            fill="#F4EFE8"
            stroke={stroke}
            strokeWidth="1.35"
          />
          {/* Olive trunk & leaves */}
          <path d="M48 41 L48 22" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="41" cy="25" rx="7" ry="4.5" transform="rotate(-25 41 25)" fill={colorHex} stroke={stroke} strokeWidth="1.1" />
          <ellipse cx="55" cy="23" rx="7.5" ry="4.5" transform="rotate(20 55 23)" fill={colorHex} stroke={stroke} strokeWidth="1.1" />
          <ellipse cx="48" cy="16" rx="6.5" ry="4.5" fill={colorHex} stroke={stroke} strokeWidth="1.1" />
          <ellipse cx="43" cy="33" rx="5.5" ry="3.5" transform="rotate(-15 43 33)" fill={colorHex} stroke={stroke} strokeWidth="1" />
          <ellipse cx="54" cy="32" rx="5.5" ry="3.5" transform="rotate(18 54 32)" fill={colorHex} stroke={stroke} strokeWidth="1" />
        </svg>
      );
  }
};
