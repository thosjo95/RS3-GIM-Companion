import React from 'react';

// The five clue scroll tiers, in the order the server sends them ([easy, medium, hard, elite, master]),
// with their wiki pictures. Used by the clue board and the spotlight pop-over.
export const CLUE_TIERS = [
  { name: 'Easy', file: 'Clue_scroll_%28easy%29.png', color: '#8fd18f' },
  { name: 'Medium', file: 'Clue_scroll_%28medium%29.png', color: '#7eb8f7' },
  { name: 'Hard', file: 'Clue_scroll_%28hard%29.png', color: '#d07ef7' },
  { name: 'Elite', file: 'Sealed_clue_scroll_%28elite%29.png', color: '#f7c97e' },
  { name: 'Master', file: 'Clue_scroll_%28master%29.png', color: '#f77e7e' },
];

export const ClueIcon = ({ tier, size = 22 }) => (
  <img src={`https://runescape.wiki/images/${CLUE_TIERS[tier].file}`} alt="" width={size} height={size} loading="lazy" style={{ objectFit: 'contain', flexShrink: 0 }} />
);
