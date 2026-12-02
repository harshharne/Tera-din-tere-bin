// Who's playing. Change names here — ids ('h', 'u') are what's stored.
export const PLAYERS = {
  h: { id: 'h', name: 'हर्षवर्धन', tone: 'blush' },
  u: { id: 'u', name: 'रमा', tone: 'sage' },
};

export const partnerOf = (id) => (id === 'h' ? 'u' : 'h');

export const TOTAL_DAYS = 13;
