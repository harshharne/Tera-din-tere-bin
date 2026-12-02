// The 13 days. Every prompt is written in first person — "me" is whoever is answering.
// The other person guesses. Types:
//   slider   — 0–10, with lo/hi labels. Exact = in sync, ±1 = close.
//   pick     — one of `options`.
//   thisthat — one of two `options`.
//   open     — words. The person it's about judges the guess.
//   free     — words, scored automatically by how similar the guess is (they can still overrule).
//   doodle   — both draw (optional `timer` in seconds). No guessing.
//   photo    — both send a photo. No guessing.
//   voice    — both send a voice note (max 60s). No guessing.
//
// Day 1 is final. Days 2–13 are DRAFTS — we'll rewrite them around who you two are.
// Each night you can also each leave one prompt for tomorrow from inside the game.

export const DAYS = [
  {
    day: 1,
    title: 'Pehla Din',
    // played through YouTube's embedded player while you play this day
    song: { id: 'Vuz9nlFPm20', title: 'Yatra Begins', by: 'Suyash Kelkar & Swapnil Kulkarni', volume: 40 },
    prompts: [
      {
        id: 'd1-drama',
        type: 'slider',
        text: 'How dramatic am I, honestly?',
        lo: 'monk',
        hi: 'Ekta Kapoor serial',
      },
      {
        id: 'd1-arrest',
        type: 'free',
        text: 'If I got arrested today, the charge would be…',
      },
      {
        id: 'd1-draw',
        type: 'doodle',
        text: 'Draw the other one. 20 seconds. No mercy.',
        timer: 20,
      },
    ],
  },
  {
    day: 2,
    title: 'Another Life',
    prompts: [
      { id: 'd2-job', type: 'pick', text: 'My job in a parallel universe', options: ['Chai stall with a cult following', 'A villain’s assistant', 'Wedding DJ', 'Monk who quit on day 3'] },
      { id: 'd2-7am', type: 'open', text: 'What animal am I at 7am?' },
      { id: 'd2-view', type: 'photo', text: 'Your view right now. No tidying, no angles.' },
    ],
  },
  {
    day: 3,
    title: 'Crimes & Grudges',
    prompts: [
      { id: 'd3-grudge', type: 'open', text: 'The pettiest grudge I’m still holding' },
      { id: 'd3-crack', type: 'pick', text: 'How long before I crack under interrogation?', options: ['10 seconds', 'An hour', 'Never', 'I’d confess to things I didn’t do'] },
      { id: 'd3-laugh', type: 'voice', text: 'Your best villain laugh. Commit to it.' },
    ],
  },
  {
    day: 4,
    title: 'Main Character',
    prompts: [
      { id: 'd4-song', type: 'open', text: 'My entry song when I walk into a room' },
      { id: 'd4-ad', type: 'slider', text: 'How likely am I to cry at an ad?', lo: 'stone', hi: 'already crying' },
      { id: 'd4-tt', type: 'thisthat', text: 'Pick one forever', options: ['Chai', 'Cold coffee'] },
    ],
  },
  {
    day: 5,
    title: 'Chhota Me',
    prompts: [
      { id: 'd5-want', type: 'open', text: 'What 8-year-old me wanted to be' },
      { id: 'd5-meet', type: 'pick', text: 'Kid-me meets current-me and is…', options: ['Impressed', 'Confused', 'Politely disappointed', '“Where’s my pet dinosaur?”'] },
      { id: 'd5-draw', type: 'doodle', text: 'Draw yourself at 8. From memory.' },
    ],
  },
  {
    day: 6,
    title: 'No One’s Watching',
    prompts: [
      { id: 'd6-smell', type: 'open', text: 'A smell that teleports me somewhere' },
      { id: 'd6-alone', type: 'slider', text: 'How much do I secretly love being alone?', lo: 'hate it', hi: 'paradise' },
      { id: 'd6-desk', type: 'photo', text: 'Whatever’s in front of you. Right now. No tidying.' },
    ],
  },
  {
    day: 7,
    title: 'Halfway',
    prompts: [
      { id: 'd7-imp', type: 'voice', text: '10-second impression of the other one.' },
      { id: 'd7-ten', type: 'open', text: 'The tiny thing that makes my day 10% better' },
      { id: 'd7-proud', type: 'open', text: 'Something I’m quietly proud of but never say' },
    ],
  },
  {
    day: 8,
    title: 'Under the Hood',
    prompts: [
      { id: 'd8-need', type: 'pick', text: 'When I’m upset, what I need but never ask for', options: ['Space', 'Food', 'A hug, no questions', 'Someone to rant with'] },
      { id: 'd8-tell', type: 'open', text: 'My tell when I’m pretending I’m fine' },
    ],
  },
  {
    day: 9,
    title: 'Exhibit A',
    prompts: [
      { id: 'd9-fight', type: 'open', text: 'Our most ridiculous fight was about…' },
      { id: 'd9-baby', type: 'thisthat', text: 'Bigger baby when sick', options: ['Me', 'You'] },
      { id: 'd9-us', type: 'doodle', text: 'Draw us. Stick figures allowed.' },
    ],
  },
  {
    day: 10,
    title: 'Noticed',
    prompts: [
      { id: 'd10-attr', type: 'open', text: 'The weirdly specific thing about you I find attractive' },
      { id: 'd10-love', type: 'pick', text: 'How I say “I love you” without saying it', options: ['Feeding you', 'Sending reels', 'Fixing your stuff', 'Bullying you'] },
    ],
  },
  {
    day: 11,
    title: 'Fine Print',
    prompts: [
      { id: 'd11-safe', type: 'open', text: 'Finish it: “I feel safest when…”' },
      { id: 'd11-miss', type: 'slider', text: 'How much do I miss you right now?', lo: 'a little', hi: 'off the scale' },
    ],
  },
  {
    day: 12,
    title: 'Zero-Problem Day',
    prompts: [
      { id: 'd12-day', type: 'open', text: 'One full day, zero problems — the first thing I’d do' },
      { id: 'd12-know', type: 'voice', text: 'Something you’ve wanted to say but never found the moment for.' },
    ],
  },
  {
    day: 13,
    title: 'Tere Bin',
    prompts: [
      { id: 'd13-movie', type: 'open', text: 'If these 13 days were a movie, the title is…' },
      { id: 'd13-line', type: 'voice', text: 'Record the line you’d want me to hear on a bad day.' },
    ],
  },
];

export const dayContent = (d) => DAYS.find((x) => x.day === d);
