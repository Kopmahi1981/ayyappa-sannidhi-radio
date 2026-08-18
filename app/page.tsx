'use client';

import React from 'react';
import { BackgroundScene } from '@/components/BackgroundScene';
import { AmbientLayer } from '@/components/AmbientLayer';
import { HeaderBar } from '@/components/HeaderBar';
import { MusicPlayer } from '@/components/MusicPlayer';
import { YouTubeEngine } from '@/components/YouTubeEngine';
import { LocalAudioEngine } from '@/components/LocalAudioEngine';
import { SongLibraryDrawer } from '@/components/SongLibraryDrawer';
import { AudioUploaderModal } from '@/components/AudioUploaderModal';
import { SharanuGhoshaModal } from '@/components/SharanuGhoshaModal';
import { SanctuaryInfoModal } from '@/components/SanctuaryInfoModal';

export default function Home() {
  return (
    <main className="relative w-full h-[100dvh] overflow-hidden flex flex-col justify-between select-none">
      {/* Background Visual Scene */}
      <BackgroundScene />

      {/* Ambient Flame, Incense Embers, and Fog particles */}
      <AmbientLayer />

      {/* Headless Audio Playback Engines */}
      <YouTubeEngine />
      <LocalAudioEngine />

      {/* Top Header Bar */}
      <HeaderBar />

      {/* Center Shrine Visual (Commented out to show full background artwork) */}
      {/* <ShrineCenter /> */}

      {/* Bottom Floating Sacred Music Player */}
      <MusicPlayer />

      {/* Modals & Drawers */}
      <SongLibraryDrawer />
      <AudioUploaderModal />
      <SharanuGhoshaModal />
      <SanctuaryInfoModal />
    </main>
  );
}