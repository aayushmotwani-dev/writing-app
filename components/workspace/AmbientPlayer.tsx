"use client";

import { useAppStore } from "@/store/useAppStore";
import Icon from "@/components/ui/Icon";

export default function AmbientPlayer() {
  const isSpotifyOpen = useAppStore((s) => s.isSpotifyOpen);
  const toggleSpotify = useAppStore((s) => s.toggleSpotify);

  return (
    <button onClick={toggleSpotify} aria-pressed={isSpotifyOpen} aria-label="Spotify Player" title="Focus Music" className="key" data-down={isSpotifyOpen}>
      <Icon name="music" size={17} />
    </button>
  );
}
