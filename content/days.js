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
// Days 1–4 are final. Days 5–13 are DRAFTS — we'll rewrite them around who you two are.
// Each night you can also each leave one prompt for tomorrow from inside the game.

export const DAYS = [
  {
    day: 1,
    title: 'Pehla Din',
    // played through YouTube's embedded player while you play this day
    song: { id: 'Vuz9nlFPm20', title: 'Yatra Begins', artist: 'Suyash Kelkar & Swapnil Kulkarni', volume: 40 },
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
    title: 'Sitare',
    // horoscopes for Fri 4 Dec 2026 — हर्षवर्धन is Cancer ♋, रमा is Aquarius ♒.
    // Prompts with { h, u } show each of you your own version; `label` is what the reveal shows.
    song: { id: 'GAHlAcsLlJY', title: 'Hoshwalon Ko Khabar Kya', artist: 'Jagjit Singh', volume: 40 },
    prompts: [
      {
        id: 'd3-obey',
        type: 'slider',
        label: 'Odds I obey my horoscope today',
        text: {
          h: 'My horoscope (♋ Cancer) says: speak up today, no hiding in my shell. Odds I actually do it?',
          u: 'My horoscope (♒ Aquarius) says: go slow, keep the day light. Odds I actually chill?',
        },
        lo: { h: 'crab in shell', u: 'chaos goblin' },
        hi: { h: 'loudspeaker', u: 'full sloth' },
      },
      {
        id: 'd3-power',
        type: 'pick',
        label: 'My sign’s secret superpower',
        text: {
          h: 'My secret ♋ Cancer superpower',
          u: 'My secret ♒ Aquarius superpower',
        },
        options: {
          h: ['Crying at a reel in 4 seconds flat', 'Remembering a fight from 2019, word for word', 'Mothering strangers in public', 'Becoming a blanket burrito'],
          u: ['Being weird on purpose', 'Saying “I’m detached” while caring a lot', '47 open tabs of random facts', 'Saving the world, forgetting to reply'],
        },
      },
      {
        id: 'd3-evening',
        type: 'free',
        text: 'The stars are shipping us tonight. My ideal evening, just us two, is…',
      },
      {
        id: 'd3-orders',
        type: 'free',
        label: 'What the stars want from me today',
        text: {
          h: 'The stars say I should learn something new with you. What do I want us to learn?',
          u: 'The stars say I owe someone a sorry today. Who’s getting it?',
        },
      },
      {
        id: 'd3-sign',
        type: 'doodle',
        text: 'Draw the other one as their sign — ♋ a crab or ♒ a water-bearer. 30 seconds.',
        timer: 30,
      },
    ],
  },
  {
    day: 4,
    title: 'Filmy',
    // Saturday. Romance through a Bollywood lens — playful on the surface, telling underneath.
    // First voice-note day. No fixed song: whatever either of you adds the night before plays here.
    prompts: [
      {
        id: 'd4-character',
        type: 'pick',
        text: 'The film character I secretly am',
        options: [
          'Geet — talks non-stop, zero filter',
          'Rancho — fixes everyone’s life except mine',
          'Poo — main character, everyone else is extras',
          'Bunny — runs from feelings, returns with a speech',
        ],
      },
      {
        id: 'd4-filmy',
        type: 'slider',
        text: 'How filmy am I in real life?',
        lo: 'documentary',
        hi: 'slow-mo hair flip',
      },
      {
        id: 'd4-ending',
        type: 'thisthat',
        text: 'Our film ends with…',
        options: ['A run on the railway platform', 'A confession at the airport'],
      },
      {
        id: 'd4-title',
        type: 'free',
        text: 'If our story were a film, the title would be…',
      },
      {
        id: 'd4-dialogue',
        type: 'voice',
        text: 'Deliver one iconic filmy dialogue. Full drama. Background score optional.',
      },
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
