'use client';
import { motion } from 'motion/react';

// Like a doodle slowly growing on a letter: every day you both finish
// adds one little mark to the title. By day 13 it's covered in you two.
const MARKS = [
  'M48 34 c4 -6 12 -4 11 2 c-1 5 -8 5 -8 1 c0 -2 3 -3 4 -1',          // 1 spiral
  'M150 22 l3 0 M158 18 l3 0 M166 22 l3 0',                              // 2 dots
  'M300 52 l6 -7 l5 7 l6 -7 l5 7',                                       // 3 zigzag
  'M118 18 l-3 -8 M125 16 l0 -9 M132 18 l3 -8',                          // 4 lashes
  'M22 132 l10 -6 l0 12 z',                                              // 5 triangle
  'M318 74 a6 6 0 1 0 0.1 0 M318 74 l0 0.1',                              // 6 eye
  'M214 38 c-6 -6 -14 0 -9 7 c3 4 9 2 8 -2',                             // 7 curl
  'M318 112 l6 -10 M325 114 l6 -10 M332 116 l6 -10',                     // 8 hatch
  'M98 150 l0 -12 M92 144 l12 0 M94 139 l8 10 M102 139 l-8 10',          // 9 star
  'M170 152 q5 -6 10 0 t10 0 t10 0',                                     // 10 wave
  'M286 18 c-3 -5 -10 -2 -7 3 l7 7 l7 -7 c3 -5 -4 -8 -7 -3',             // 11 heart
  'M8 62 l0 8 M14 58 l0 12 M20 62 l0 8',                                 // 12 bars
  'M258 136 c6 -10 18 -10 22 0 M262 132 l-2 -6 M269 129 l0 -7 M276 132 l2 -6', // 13 rising sun
];

export default function Logo({ earned = 0, fresh = -1 }) {
  return (
    <svg viewBox="0 0 340 162" style={{ width: '100%', display: 'block', overflow: 'visible' }} role="img" aria-label="13 din tere bin">
      <text x="30" y="76" fontFamily="Yatra One, serif" fontSize="74" fill="var(--red)">13 दिन</text>
      <text x="64" y="150" fontFamily="Yatra One, serif" fontSize="74" fill="var(--red)">तेरे बिन</text>
      <g fill="none" stroke="#7a1d10" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {MARKS.map((d, i) =>
          i < earned ? (
            <motion.path
              key={i}
              d={d}
              initial={i === fresh ? { pathLength: 0 } : false}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.9, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
            />
          ) : null
        )}
      </g>
    </svg>
  );
}
