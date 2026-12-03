'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { duckAmbient, isMuted } from '@/lib/sound';
import { PLAYERS } from '@/content/config';

// A song for the day, played through YouTube's own embedded player (so the
// track stays licensed through YouTube). YouTube needs the player to be visible
// and at least 200×200, so it sits as a taped polaroid at the bottom of the day.
// The sitar ambient steps aside while it plays.

let apiPromise = null;
function loadYT() {
  if (typeof window === 'undefined') return Promise.reject();
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((res, rej) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); res(window.YT); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { apiPromise = null; rej(); };
      document.head.appendChild(s);
      setTimeout(() => rej(), 10000);
    });
  }
  return apiPromise;
}

// songs: [{ id, title?, by? (player id), volume? }] — the day's own song first, then any added the night before
export default function Song({ songs }) {
  const song = songs[0];
  const ids = songs.map((x) => x.id);
  const host = useRef(null);
  const player = useRef(null);
  const [blocked, setBlocked] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [nowId, setNowId] = useState(song.id);
  const [liveTitle, setLiveTitle] = useState('');

  useEffect(() => {
    let dead = false;
    loadYT().then((YT) => {
      if (dead || !host.current) return;
      player.current = new YT.Player(host.current, {
        videoId: song.id,
        width: 200, height: 200,
        playerVars: { autoplay: isMuted() ? 0 : 1, loop: 1, playlist: ids.join(','), playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: (e) => { e.target.setVolume(song.volume ?? 40); if (!isMuted()) e.target.playVideo(); },
          onStateChange: (e) => {
            const on = e.data === YT.PlayerState.PLAYING;
            setPlaying(on);
            try { const v = e.target.getVideoData(); if (v?.video_id) { setNowId(v.video_id); setLiveTitle(v.title || ''); } } catch {}
            duckAmbient(on);
          },
          onError: () => { setBlocked(true); duckAmbient(false); },
        },
      });
    }).catch(() => setBlocked(true));
    return () => { dead = true; duckAmbient(false); try { player.current?.destroy(); } catch {} };
  }, [ids.join(','), song.volume]); // eslint-disable-line

  const now = songs.find((x) => x.id === nowId) || song;
  const link = `https://music.youtube.com/watch?v=${now.id}`;
  const title = now.title || liveTitle || 'a song for today';
  const credit = now.by ? `added by ${PLAYERS[now.by]?.name || ''}` : now.artist || '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: -1.5 }} transition={{ delay: 0.4, type: 'spring', stiffness: 200, damping: 22 }}
      style={{ alignSelf: 'center', marginTop: 18, padding: '10px 10px 12px', background: '#fbf4e6', border: '1.2px solid rgba(43,35,31,.4)', boxShadow: '0 6px 18px -10px rgba(43,35,31,.45)', position: 'relative', width: 222 }}
    >
      <span style={{ position: 'absolute', top: -10, left: '50%', width: 74, height: 22, transform: 'translateX(-50%) rotate(-3deg)', background: 'rgba(221,179,65,.55)', mixBlendMode: 'multiply' }} />
      {blocked ? (
        <a href={link} target="_blank" rel="noreferrer" className="p-sage hand"
          style={{ width: 200, height: 200, display: 'grid', placeItems: 'center', textAlign: 'center', fontSize: 19, color: 'var(--ink)', textDecoration: 'none', border: '1.2px solid var(--line)' }}>
          ♪<br />play it on<br />YouTube Music
        </a>
      ) : (
        <div style={{ width: 200, height: 200, background: 'var(--ink)' }}><div ref={host} /></div>
      )}
      <div className="hand" style={{ marginTop: 8, fontSize: 15, lineHeight: 1.2, textAlign: 'center' }}>
        <span style={{ color: 'var(--red)' }}>{playing ? '♪ playing' : songs.length > 1 ? `♪ today’s songs (${songs.length})` : '♪ today’s song'}</span><br />
        {title} {credit && <span style={{ color: 'var(--ink-soft)' }}>· {credit}</span>}
      </div>
    </motion.div>
  );
}
