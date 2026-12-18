'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useAudioPlayer } from '@/context/AudioPlayerContext';

export function extractYouTubeId(inputUrlOrId?: string): string {
  if (!inputUrlOrId) return '';
  const match = inputUrlOrId.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  return match ? match[1] : inputUrlOrId.trim();
}

export function YouTubeEngine() {
  const audioContext = useAudioPlayer() as any;
  const {
    currentSong,
    isPlaying,
    isMuted,
    volume,
    setIsPlaying,
    setCurrentTime,
    setDuration,
    playNext,
    nextSong,
  } = audioContext;

  const playerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isReadyRef = useRef<boolean>(false);
  const timeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);

  const cleanVideoId = extractYouTubeId(currentSong?.youtubeId);
  const isYouTube = currentSong?.sourceType === 'youtube' && Boolean(cleanVideoId);

  // Load YouTube IFrame API script once
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as any;
    if (!win.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
    }
  }, []);

  // Initialize YT Player on song change
  useEffect(() => {
    let isMounted = true;

    if (timeIntervalRef.current) {
      clearInterval(timeIntervalRef.current);
    }

    if (!isYouTube || !cleanVideoId) {
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        try { playerRef.current.destroy(); } catch (e) {}
        playerRef.current = null;
      }
      isReadyRef.current = false;
      return;
    }

    function initPlayer() {
      const win = window as any;
      if (!win.YT || !win.YT.Player || !containerRef.current) return;

      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        try { playerRef.current.destroy(); } catch (e) {}
        playerRef.current = null;
      }

      isReadyRef.current = false;

      try {
        playerRef.current = new win.YT.Player(containerRef.current, {
          height: '100%',
          width: '100%',
          videoId: cleanVideoId,
          playerVars: {
            autoplay: isPlaying ? 1 : 0,
            controls: 1,
            disablekb: 0,
            enablejsapi: 1,
            fs: 1,
            iv_load_policy: 3,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            origin: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
          },
          events: {
            onReady: (event: any) => {
              if (!isMounted) return;
              isReadyRef.current = true;
              event.target.setVolume(isMuted ? 0 : Math.round((volume ?? 1) * 100));

              const dur = event.target.getDuration();
              if (dur && dur > 0 && typeof setDuration === 'function') {
                setDuration(dur);
              }

              if (isPlaying) {
                event.target.playVideo();
              } else {
                event.target.pauseVideo();
              }
            },
            onStateChange: (event: any) => {
              if (!isMounted) return;
              const winYT = (window as any).YT;
              if (!winYT) return;

              if (event.data === winYT.PlayerState.PLAYING) {
                if (typeof setIsPlaying === 'function') setIsPlaying(true);

                const dur = event.target.getDuration();
                if (dur && dur > 0 && typeof setDuration === 'function') {
                  setDuration(dur);
                }

                if (timeIntervalRef.current) clearInterval(timeIntervalRef.current);
                timeIntervalRef.current = setInterval(() => {
                  if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
                    const curr = playerRef.current.getCurrentTime();
                    if (typeof setCurrentTime === 'function') {
                      setCurrentTime(curr);
                    }
                  }
                }, 500);
              } else if (event.data === winYT.PlayerState.PAUSED) {
                if (typeof setIsPlaying === 'function') setIsPlaying(false);
                if (timeIntervalRef.current) clearInterval(timeIntervalRef.current);
              } else if (event.data === winYT.PlayerState.ENDED) {
                if (timeIntervalRef.current) clearInterval(timeIntervalRef.current);
                if (typeof setIsPlaying === 'function') setIsPlaying(false);
                if (typeof playNext === 'function') playNext();
                else if (typeof nextSong === 'function') nextSong();
              }
            },
            onError: (err: any) => {
              if ([150, 101, 100, 2].includes(err?.data)) {
                if (typeof playNext === 'function') playNext();
                else if (typeof nextSong === 'function') nextSong();
              }
            },
          },
        });
      } catch (err) {
        console.error('YT init error:', err);
      }
    }

    const win = window as any;
    if (win.YT && win.YT.Player) {
      initPlayer();
    } else {
      win.onYouTubeIframeAPIReady = () => {
        if (isMounted) initPlayer();
      };
    }

    return () => {
      isMounted = false;
      if (timeIntervalRef.current) clearInterval(timeIntervalRef.current);
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        try { playerRef.current.destroy(); } catch (e) {}
        playerRef.current = null;
      }
    };
  }, [currentSong?.id, cleanVideoId, isYouTube]);

  // Sync React Context `isPlaying` state to YouTube Player
  useEffect(() => {
    if (!isReadyRef.current || !playerRef.current || !isYouTube) return;
    try {
      const state = playerRef.current.getPlayerState();
      const winYT = (window as any).YT;
      if (!winYT) return;

      if (isPlaying && state !== winYT.PlayerState.PLAYING && state !== winYT.PlayerState.BUFFERING) {
        playerRef.current.playVideo();
      } else if (!isPlaying && state === winYT.PlayerState.PLAYING) {
        playerRef.current.pauseVideo();
      }
    } catch (e) {}
  }, [isPlaying, isYouTube]);

  // Handle Volume & Mute
  useEffect(() => {
    if (!isReadyRef.current || !playerRef.current) return;
    try {
      if (isMuted) {
        playerRef.current.mute();
      } else {
        playerRef.current.unMute();
        playerRef.current.setVolume(Math.round((volume ?? 1) * 100));
      }
    } catch (e) {}
  }, [volume, isMuted]);

  if (!isYouTube) return null;

  return (
    <>
      {isMinimized && (
        <button
          onClick={() => setIsMinimized(false)}
          className="fixed bottom-[90px] right-6 z-50 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1c1612]/95 border border-amber-500/40 text-amber-400 hover:bg-amber-500/20 text-xs shadow-lg transition-all"
          title="Open Video Preview"
        >
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
            <path d="M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 1.99-.9 1.99-2L23 5c0-1.1-.9-2-2-2zm0 14H3V5h18v12z" />
          </svg>
          <span>Show Video</span>
        </button>
      )}

      <div
        style={{
          position: 'fixed',
          bottom: '90px',
          right: '24px',
          width: isMinimized ? '0px' : '280px',
          height: isMinimized ? '0px' : '182px',
          backgroundColor: '#120f0d',
          borderRadius: '12px',
          boxShadow: isMinimized
            ? 'none'
            : '0 10px 25px -5px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(251, 191, 36, 0.25)',
          overflow: 'hidden',
          zIndex: 50,
          opacity: isMinimized ? 0 : 1,
          pointerEvents: isMinimized ? 'none' : 'auto',
          transition: 'all 0.25s ease-in-out',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '6px 10px',
            background: 'rgba(20, 15, 10, 0.95)',
            color: '#fbbf24',
            fontSize: '11px',
            fontWeight: 600,
          }}
        >
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: '220px',
            }}
          >
            {currentSong?.title || 'YouTube Feed'}
          </span>
          <button
            onClick={() => setIsMinimized(true)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#9ca3af',
              cursor: 'pointer',
              padding: '2px',
              display: 'flex',
              alignItems: 'center',
            }}
            title="Minimize Video"
          >
            <svg className="w-3.5 h-3.5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div style={{ width: '100%', height: 'calc(100% - 28px)' }}>
          <div ref={containerRef} id="youtube-player" style={{ width: '100%', height: '100%' }} />
        </div>
      </div>
    </>
  );
}