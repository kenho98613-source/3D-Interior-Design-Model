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
 * Covers all ~40 catalog models including L-shape sofas, 8+ wardrobe/hanging styles,
 * legless floating vanity with backlit mirror, PC workstations, and movable Helper Room units.
 */
export const FurnitureThumbnailSvg: React.FC<FurnitureThumbnailSvgProps> = ({
  category,
  generatorKey = '',
  colorHex,
  sourceType = 'procedural',
  className = 'h-16 w-24',
}) => {
  const stroke = '#6E5C4D';
  const oak = '#D8B890';
  const shadow = 'rgba(44, 38, 33, 0.08)';
  const accent = '#9E5834';
  const glassFill = '#E7F1F6';
  const glassStroke = '#7CA2B5';
  const ledGlow = '#FFE3B3';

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

  // --- HELPER'S ROOM MOVABLE MODULAR FURNITURE ---
  if (category === 'helper' || generatorKey.startsWith('helper_')) {
    if (generatorKey === 'helper_loft_bed') {
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="59" rx="35" ry="3.5" fill={shadow} />
          {/* 3000K upper warm LED glow */}
          <rect x="20" y="9" width="56" height="8" rx="4" fill={ledGlow} fillOpacity="0.65" />
          {/* Tall side posts */}
          <rect x="16" y="12" width="64" height="45" rx="2.5" fill="#F6F1EA" stroke={stroke} strokeWidth="1.25" />
          {/* Upper loft bed mattress & oak guardrail */}
          <rect x="18" y="19" width="60" height="7" rx="2" fill="#FAF7F2" stroke={stroke} strokeWidth="1.1" />
          <rect x="17" y="25" width="62" height="8" rx="3" fill={oak} stroke={stroke} strokeWidth="1.25" />
          {/* Pill-shaped guardrail cutout */}
          <rect x="44" y="27.5" width="24" height="3" rx="1.5" fill="#FAF7F2" />
          {/* Lower sheer curtain hint */}
          <rect x="46" y="33" width="30" height="23" fill="#EFE7DC" fillOpacity="0.7" />
          <line x1="56" y1="33" x2="56" y2="56" stroke={stroke} strokeOpacity="0.25" strokeWidth="1" />
          <line x1="66" y1="33" x2="66" y2="56" stroke={stroke} strokeOpacity="0.25" strokeWidth="1" />
          {/* Vertical climb ladder on left */}
          <line x1="25" y1="26" x2="25" y2="57" stroke={stroke} strokeWidth="1.8" />
          <line x1="39" y1="26" x2="39" y2="57" stroke={stroke} strokeWidth="1.8" />
          <line x1="25" y1="34" x2="39" y2="34" stroke={oak} strokeWidth="2.2" />
          <line x1="25" y1="41" x2="39" y2="41" stroke={oak} strokeWidth="2.2" />
          <line x1="25" y1="48" x2="39" y2="48" stroke={oak} strokeWidth="2.2" />
          <line x1="25" y1="54" x2="39" y2="54" stroke={oak} strokeWidth="2.2" />
        </svg>
      );
    }

    if (generatorKey === 'helper_pantry_backlit') {
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="59" rx="28" ry="3.5" fill={shadow} />
          <rect x="22" y="10" width="52" height="47" rx="2.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          {/* Warm backlit interior recess */}
          <rect x="26" y="14" width="44" height="39" rx="1.5" fill={ledGlow} fillOpacity="0.55" stroke={oak} strokeWidth="1" />
          {/* 3 shelves with jars & basket */}
          <line x1="26" y1="26" x2="70" y2="26" stroke={stroke} strokeWidth="1.2" />
          <line x1="26" y1="39" x2="70" y2="39" stroke={stroke} strokeWidth="1.2" />
          <rect x="31" y="18" width="7" height="7.5" rx="1.5" fill="#D4A676" stroke={stroke} strokeWidth="0.9" />
          <rect x="42" y="19" width="6" height="6.5" rx="1.5" fill="#C49A6C" stroke={stroke} strokeWidth="0.9" />
          <rect x="53" y="29" width="12" height="9.5" rx="1.5" fill="#E8D8C3" stroke={stroke} strokeWidth="0.9" />
          <rect x="30" y="42" width="20" height="10" rx="2" fill="#D8B890" stroke={stroke} strokeWidth="1" />
        </svg>
      );
    }

    if (generatorKey === 'helper_bunny_shoe') {
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="59" rx="20" ry="3.5" fill={shadow} />
          <rect x="32" y="8" width="32" height="50" rx="2.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          {/* Recessed oak bunny display niche */}
          <rect x="35" y="24" width="26" height="17" rx="1.5" fill={oak} stroke={stroke} strokeWidth="1" />
          <rect x="36" y="25" width="24" height="4" fill={ledGlow} fillOpacity="0.7" />
          {/* Cute minimalist white bunny silhouette */}
          <ellipse cx="48" cy="37" rx="4.5" ry="3.5" fill="#FFFFFF" stroke={stroke} strokeWidth="0.8" />
          <circle cx="48" cy="32.5" r="2.6" fill="#FFFFFF" stroke={stroke} strokeWidth="0.8" />
          <ellipse cx="46.7" cy="28.5" rx="0.9" ry="2.6" fill="#FFFFFF" stroke={stroke} strokeWidth="0.7" />
          <ellipse cx="49.3" cy="28.5" rx="0.9" ry="2.6" fill="#FFFFFF" stroke={stroke} strokeWidth="0.7" />
          {/* Door split lines */}
          <line x1="32" y1="22" x2="64" y2="22" stroke={stroke} strokeOpacity="0.35" strokeWidth="1" />
          <line x1="32" y1="43" x2="64" y2="43" stroke={stroke} strokeOpacity="0.35" strokeWidth="1" />
        </svg>
      );
    }

    if (generatorKey === 'helper_coffee_bar') {
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="59" rx="28" ry="3.5" fill={shadow} />
          {/* Upper hanging cabinet */}
          <rect x="22" y="9" width="52" height="16" rx="2" fill={colorHex} stroke={stroke} strokeWidth="1.3" />
          <line x1="48" y1="9" x2="48" y2="25" stroke={stroke} strokeWidth="1" />
          {/* Warm LED underglow + back panel */}
          <rect x="23" y="25" width="50" height="16" fill={ledGlow} fillOpacity="0.45" />
          {/* Espresso machine & mug */}
          <rect x="30" y="30" width="13" height="11" rx="1.8" fill="#5A4B40" stroke={stroke} strokeWidth="1" />
          <rect x="52" y="35" width="7" height="6" rx="1.2" fill="#FAF7F2" stroke={stroke} strokeWidth="1" />
          {/* Countertop + lower cabinet */}
          <rect x="21" y="40.5" width="54" height="3.5" rx="1" fill={oak} stroke={stroke} strokeWidth="1" />
          <rect x="22" y="44" width="52" height="14" rx="2" fill={colorHex} stroke={stroke} strokeWidth="1.3" />
          <line x1="48" y1="44" x2="48" y2="58" stroke={stroke} strokeWidth="1" />
        </svg>
      );
    }

    // Default helper_bed_storage
    return (
      <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
        <ellipse cx="48" cy="57" rx="30" ry="4" fill={shadow} />
        <rect x="21" y="16" width="54" height="16" rx="3.5" fill={oak} stroke={stroke} strokeWidth="1.3" />
        <rect x="33" y="22" width="30" height="9" rx="3" fill="#FAF7F2" stroke={stroke} strokeWidth="1.15" />
        <rect x="19" y="30" width="58" height="15" rx="3" fill={colorHex} stroke={stroke} strokeWidth="1.3" />
        {/* 3 storage drawers */}
        <rect x="18" y="44" width="60" height="10" rx="1.5" fill={oak} stroke={stroke} strokeWidth="1.2" />
        <line x1="38" y1="44" x2="38" y2="54" stroke={stroke} strokeWidth="1" />
        <line x1="58" y1="44" x2="58" y2="54" stroke={stroke} strokeWidth="1" />
      </svg>
    );
  }

  // --- MASTER BEDROOM LEGLESS FLOATING VANITY ---
  if (category === 'vanity' || generatorKey === 'vanity_floating_legless') {
    return (
      <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
        {/* Soft floor shadow far below — emphasizing STRICTLY ZERO LEGS! */}
        <ellipse cx="48" cy="59" rx="28" ry="3.2" fill={shadow} />
        {/* 3000K Backlit Arched Mirror */}
        <path
          d="M36 33 L36 19 A12 12 0 0 1 60 19 L60 33 Z"
          fill={ledGlow}
          fillOpacity="0.65"
        />
        <path
          d="M38 33 L38 20 A10 10 0 0 1 58 20 L58 33 Z"
          fill={glassFill}
          stroke={stroke}
          strokeWidth="1.25"
        />
        {/* Floating cantilevered drawer — clean open air gap beneath */}
        <rect x="16" y="35" width="64" height="10.5" rx="4" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
        <rect x="17" y="34" width="62" height="3" rx="1.5" fill={oak} stroke={stroke} strokeWidth="0.9" />
        <line x1="48" y1="37" x2="48" y2="45.5" stroke={stroke} strokeOpacity="0.4" strokeWidth="1" />
        {/* Subtle floating indicator line */}
        <line x1="28" y1="51" x2="68" y2="51" stroke={oak} strokeDasharray="3 3" strokeWidth="1" />
      </svg>
    );
  }

  switch (category) {
    case 'sofa': {
      const isLShape =
        generatorKey === 'sofa_l_left' ||
        generatorKey === 'sofa_l_right' ||
        generatorKey === 'sofa_oak_l_corner';
      if (isLShape) {
        const rightChaise = generatorKey === 'sofa_l_right';
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="57" rx="38" ry="5" fill={shadow} />
            {/* Oak base plinth */}
            <rect x="13" y="44" width="70" height="4" rx="1.5" fill={oak} stroke={stroke} strokeWidth="1.1" />
            {/* Main backrest */}
            <rect x="14" y="15" width="68" height="18" rx="5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
            {/* Main seat cushions */}
            <rect x="15" y="31" width="22" height="13" rx="3.5" fill={colorHex} stroke={stroke} strokeWidth="1.3" />
            <rect x="37" y="31" width="22" height="13" rx="3.5" fill={colorHex} stroke={stroke} strokeWidth="1.3" />
            <rect x="59" y="31" width="22" height="13" rx="3.5" fill={colorHex} stroke={stroke} strokeWidth="1.3" />
            {/* Chaise extension (Left or Right) */}
            <rect
              x={rightChaise ? 59 : 15}
              y="36"
              width="23"
              height="19"
              rx="4"
              fill={colorHex}
              stroke={stroke}
              strokeWidth="1.35"
            />
            {/* Armrests */}
            <rect x="10" y="24" width="7" height="22" rx="3" fill={colorHex} stroke={stroke} strokeWidth="1.3" />
            <rect x="79" y="24" width="7" height="22" rx="3" fill={colorHex} stroke={stroke} strokeWidth="1.3" />
            {/* Cognac accent throw pillow */}
            <rect
              x={rightChaise ? 63 : 20}
              y="22"
              width="11"
              height="10"
              rx="2.5"
              transform={`rotate(${rightChaise ? 10 : -10} ${rightChaise ? 68 : 25} 27)`}
              fill={accent}
              stroke={stroke}
              strokeWidth="1"
            />
          </svg>
        );
      }

      const isCurved = generatorKey === 'sofa_curved';
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="56" rx="36" ry="5" fill={shadow} />
          <rect x="15" y="47" width="66" height="4" rx="1.5" fill={oak} stroke={stroke} strokeWidth="1.1" />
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
          <rect x="17" y="34" width="31" height="14" rx="4" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          <rect x="48" y="34" width="31" height="14" rx="4" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          <rect x="11" y="27" width="9" height="21" rx={isCurved ? 4.5 : 3} fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          <rect x="76" y="27" width="9" height="21" rx={isCurved ? 4.5 : 3} fill={colorHex} stroke={stroke} strokeWidth="1.35" />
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

    case 'table':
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

    case 'tv':
    case 'tv_console': {
      const isSlatted = generatorKey === 'tv_slatted_low';
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="56" rx="36" ry="4" fill={shadow} />
          <rect x="27" y="10" width="42" height="22" rx="2" fill="#2C2621" fillOpacity="0.82" />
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
      const isSingle = generatorKey.includes('single');
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="57" rx={isSingle ? 28 : 35} ry="4.5" fill={shadow} />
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
          {isSingle ? (
            <rect x="34" y="21" width="28" height="10" rx="3.5" fill="#FAF7F2" stroke={stroke} strokeWidth="1.2" />
          ) : (
            <>
              <rect x="22" y="21" width="23" height="10" rx="3.5" fill="#FAF7F2" stroke={stroke} strokeWidth="1.2" />
              <rect x="51" y="21" width="23" height="10" rx="3.5" fill="#FAF7F2" stroke={stroke} strokeWidth="1.2" />
            </>
          )}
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
      // HK U-Shape Bridge Overhead Hanging Cabinets + Twin Wardrobes
      if (generatorKey === 'wardrobe_bridge' || generatorKey === 'wardrobe_bridge_overhead') {
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="59" rx="36" ry="3.5" fill={shadow} />
            {/* Overhead 3-door bridge */}
            <rect x="14" y="9" width="68" height="14" rx="2" fill={colorHex} stroke={stroke} strokeWidth="1.3" />
            <line x1="36.5" y1="9" x2="36.5" y2="23" stroke={stroke} strokeWidth="1" />
            <line x1="59.5" y1="9" x2="59.5" y2="23" stroke={stroke} strokeWidth="1" />
            {/* Warm alcove glow */}
            <rect x="30" y="23" width="36" height="5" fill={ledGlow} fillOpacity="0.65" />
            {/* Left & Right flanking towers */}
            <rect x="14" y="23" width="16" height="34" rx="1.5" fill={colorHex} stroke={stroke} strokeWidth="1.3" />
            <rect x="66" y="23" width="16" height="34" rx="1.5" fill={colorHex} stroke={stroke} strokeWidth="1.3" />
            {/* Subtle bedhead oak accent in center alcove */}
            <rect x="32" y="42" width="32" height="15" rx="2" fill={oak} fillOpacity="0.5" stroke={stroke} strokeOpacity="0.4" strokeWidth="1" />
          </svg>
        );
      }

      // C-Shape Hanging Wardrobe with 3000K Backlit Display Niche
      if (generatorKey === 'wardrobe_c_shape' || generatorKey === 'wardrobe_c_shape_hanging') {
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="59" rx="30" ry="3.5" fill={shadow} />
            <rect x="20" y="9" width="56" height="48" rx="2.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
            {/* Top overhead hanging doors */}
            <line x1="20" y1="21" x2="76" y2="21" stroke={stroke} strokeWidth="1.15" />
            <line x1="48" y1="9" x2="48" y2="21" stroke={stroke} strokeWidth="1" />
            {/* Left tall door */}
            <line x1="39" y1="21" x2="39" y2="57" stroke={stroke} strokeWidth="1.1" />
            {/* C-shape backlit pale-oak open niche */}
            <rect x="41" y="23" width="33" height="18" rx="1.5" fill={oak} stroke={stroke} strokeWidth="1" />
            <rect x="42" y="24" width="31" height="4.5" fill={ledGlow} fillOpacity="0.75" />
            {/* Lower drawers under niche */}
            <line x1="39" y1="43" x2="76" y2="43" stroke={stroke} strokeWidth="1" />
            <line x1="39" y1="50" x2="76" y2="50" stroke={stroke} strokeWidth="1" />
          </svg>
        );
      }

      // Overhead Top Hanging + 2-Door or Sliding Wardrobe
      if (
        generatorKey === 'wardrobe_top_hanging' ||
        generatorKey === 'wardrobe_sliding' ||
        generatorKey === 'wardrobe_sliding_overhead'
      ) {
        const isSliding = generatorKey.includes('sliding');
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="59" rx="28" ry="3.5" fill={shadow} />
            <rect x="22" y="9" width="52" height="48" rx="2.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
            {/* Overhead hanging cabinet section */}
            <line x1="22" y1="22" x2="74" y2="22" stroke={stroke} strokeWidth="1.25" />
            <line x1="48" y1="9" x2="48" y2="57" stroke={stroke} strokeWidth="1.1" />
            {isSliding ? (
              <>
                <line x1="26" y1="25" x2="70" y2="25" stroke={oak} strokeWidth="1.5" />
                <line x1="44" y1="36" x2="44" y2="45" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
                <line x1="52" y1="36" x2="52" y2="45" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="44" cy="15.5" r="1.2" fill={oak} />
                <circle cx="52" cy="15.5" r="1.2" fill={oak} />
                <line x1="44" y1="34" x2="44" y2="44" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
                <line x1="52" y1="34" x2="52" y2="44" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
              </>
            )}
          </svg>
        );
      }

      // L-Corner Wardrobe with Overhead Hanging Doors
      if (generatorKey === 'wardrobe_l_corner' || generatorKey === 'wardrobe_l_corner_hanging') {
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="59" rx="32" ry="3.5" fill={shadow} />
            <path
              d="M20 10 L74 10 L74 56 L52 56 L52 52 L20 52 Z"
              fill={colorHex}
              stroke={stroke}
              strokeWidth="1.35"
              strokeLinejoin="round"
            />
            <line x1="20" y1="22" x2="74" y2="22" stroke={stroke} strokeWidth="1.15" />
            <line x1="52" y1="10" x2="52" y2="56" stroke={stroke} strokeWidth="1.25" />
            <line x1="36" y1="10" x2="36" y2="52" stroke={stroke} strokeOpacity="0.5" strokeWidth="1" />
            <rect x="55" y="25" width="16" height="28" rx="1" fill={oak} fillOpacity="0.28" />
          </svg>
        );
      }

      // Slim Helper Wardrobe
      if (generatorKey === 'wardrobe_helper_slim') {
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="59" rx="18" ry="3.2" fill={shadow} />
            <rect x="35" y="9" width="26" height="48" rx="2.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
            <line x1="35" y1="21" x2="61" y2="21" stroke={stroke} strokeWidth="1.1" />
            <line x1="56" y1="32" x2="56" y2="42" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );
      }

      const isReeded =
        generatorKey === 'wardrobe_reeded' ||
        generatorKey === 'wardrobe_glass' ||
        generatorKey === 'wardrobe_reeded_glass';
      return (
        <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="59" rx="26" ry="3.5" fill={shadow} />
          <rect x="24" y="10" width="48" height="47" rx="2.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
          <line x1="48" y1="10" x2="48" y2="57" stroke={stroke} strokeWidth="1.15" />
          {isReeded ? (
            <>
              <rect x="51" y="14" width="17" height="39" rx="1" fill={glassFill} stroke={glassStroke} strokeWidth="1" />
              <line x1="55" y1="14" x2="55" y2="53" stroke={glassStroke} strokeWidth="0.8" />
              <line x1="59.5" y1="14" x2="59.5" y2="53" stroke={glassStroke} strokeWidth="0.8" />
              <line x1="64" y1="14" x2="64" y2="53" stroke={glassStroke} strokeWidth="0.8" />
            </>
          ) : (
            <rect x="52" y="25" width="16" height="16" rx="1.5" fill={oak} stroke={stroke} strokeWidth="1" />
          )}
          <line x1="44" y1="30" x2="44" y2="39" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    }

    case 'desk':
    case 'chair':
    case 'desk_chair': {
      // Flip-top Floating Vanity + PC Dual Desk (legless)
      if (generatorKey === 'vanity_pc_flip' || generatorKey === 'vanity_pc_flip_floating') {
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="58" rx="26" ry="3.2" fill={shadow} />
            {/* Open flip-top mirror lid */}
            <rect x="33" y="14" width="30" height="19" rx="2.5" fill={glassFill} stroke={stroke} strokeWidth="1.25" />
            <rect x="35" y="16" width="26" height="15" rx="1.5" fill={ledGlow} fillOpacity="0.45" />
            {/* Legless floating body */}
            <rect x="18" y="34" width="60" height="10" rx="3.5" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
            <line x1="38" y1="34" x2="38" y2="44" stroke={stroke} strokeOpacity="0.35" strokeWidth="1" />
            <line x1="58" y1="34" x2="58" y2="44" stroke={stroke} strokeOpacity="0.35" strokeWidth="1" />
          </svg>
        );
      }

      // PC Workstation / Compact Floating PC / L-Corner Dual Monitor
      if (
        generatorKey === 'desk_pc_workstation' ||
        generatorKey === 'desk_pc_compact' ||
        generatorKey === 'desk_pc_compact_floating' ||
        generatorKey === 'desk_pc_l_corner'
      ) {
        const isFloating = generatorKey.includes('compact');
        const isDual = generatorKey.includes('l_corner');
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="57" rx="34" ry="4" fill={shadow} />
            {/* Monitor(s) */}
            {isDual ? (
              <>
                <rect x="20" y="14" width="26" height="15" rx="2" fill="#2C2621" stroke={stroke} strokeWidth="1" />
                <rect x="22" y="16" width="22" height="11" rx="1" fill="#F2DEC1" fillOpacity="0.85" />
                <rect x="49" y="14" width="26" height="15" rx="2" fill="#2C2621" stroke={stroke} strokeWidth="1" />
                <rect x="51" y="16" width="22" height="11" rx="1" fill="#E3D7C7" fillOpacity="0.85" />
              </>
            ) : (
              <>
                <rect x="26" y="13" width="44" height="16" rx="2.2" fill="#2C2621" stroke={stroke} strokeWidth="1.1" />
                <rect x="28" y="15" width="40" height="12" rx="1" fill="#F2DEC1" fillOpacity="0.88" />
                <line x1="48" y1="29" x2="48" y2="35" stroke={stroke} strokeWidth="2" />
              </>
            )}
            {/* Keyboard hint */}
            <rect x="37" y="34" width="22" height="2.6" rx="1" fill="#FAF7F2" stroke={stroke} strokeWidth="0.9" />
            {/* Tabletop */}
            <rect x="14" y="36.5" width="68" height="6.5" rx="2" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
            {/* Legs only if not floating compact PC */}
            {!isFloating && (
              <>
                <line x1="20" y1="43" x2="20" y2="56" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
                <line x1="76" y1="43" x2="76" y2="56" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
                {/* Compact white SFF PC tower */}
                <rect x="65" y="25" width="11" height="11.5" rx="1.5" fill="#FAF7F2" stroke={stroke} strokeWidth="1" />
              </>
            )}
          </svg>
        );
      }

      // Ergonomic Swivel Office Chair
      if (generatorKey === 'chair_ergo' || generatorKey === 'chair_ergo_cream') {
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="58" rx="18" ry="3.5" fill={shadow} />
            {/* Backrest */}
            <rect x="35" y="13" width="26" height="22" rx="6" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
            {/* Armrests */}
            <path d="M31 28 L31 38 L36 38" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M65 28 L65 38 L60 38" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
            {/* Seat */}
            <rect x="34" y="36" width="28" height="6.5" rx="3" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
            {/* 5-star swivel pedestal */}
            <line x1="48" y1="42.5" x2="48" y2="53" stroke={stroke} strokeWidth="2.2" />
            <line x1="34" y1="56" x2="48" y2="52" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
            <line x1="62" y1="56" x2="48" y2="52" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
            <line x1="48" y1="52" x2="48" y2="57" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        );
      }

      // Boucle Vanity Ottoman
      if (generatorKey === 'ottoman_tuck' || generatorKey === 'ottoman_tuck_boucle') {
        return (
          <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
            <ellipse cx="48" cy="55" rx="20" ry="4.5" fill={shadow} />
            <rect x="32" y="29" width="32" height="22" rx="8" fill={colorHex} stroke={stroke} strokeWidth="1.35" />
            <ellipse cx="48" cy="31" rx="16" ry="5.5" fill="#FAF7F2" stroke={stroke} strokeWidth="1.2" />
            <rect x="35" y="48" width="26" height="4" rx="1.5" fill={oak} stroke={stroke} strokeWidth="1" />
          </svg>
        );
      }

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
          <circle cx="48" cy="24" r="16" fill={ledGlow} fillOpacity="0.55" />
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
          <path
            d="M38 41 L40 55 Q48 58 56 55 L58 41 Z"
            fill="#F4EFE8"
            stroke={stroke}
            strokeWidth="1.35"
          />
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
