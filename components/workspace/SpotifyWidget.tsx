"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/useAppStore";
import Icon from "@/components/ui/Icon";

export default function SpotifyWidget() {
  const isOpen = useAppStore((s) => s.isSpotifyOpen);
  const toggleSpotify = useAppStore((s) => s.toggleSpotify);
  const spotifyUrl = useAppStore((s) => s.spotifyUrl);
  const setSpotifyUrl = useAppStore((s) => s.setSpotifyUrl);

  const [inputUrl, setInputUrl] = useState("");
  const [badLink, setBadLink] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  // Load Spotify only when it is first opened. It stays loaded so music keeps playing.
  const [hasOpened, setHasOpened] = useState(isOpen);
  if (isOpen && !hasOpened) setHasOpened(true);
  const [isExpanded, setIsExpanded] = useState(false); // Controls iframe height

  // Helper to convert standard spotify URL to embed URL
  const getEmbedUrl = (url: string) => {
    try {
      if (url.includes("/embed/")) {
        const urlObj = new URL(url);
        urlObj.searchParams.set("theme", "0");
        return urlObj.toString();
      }
      
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split('/').filter(Boolean);
      if (pathParts.length >= 2) {
        const type = pathParts[0]; 
        const id = pathParts[1];
        return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`;
      }
      return url;
    } catch {
      return url;
    }
  };

  const handleSaveUrl = () => {
    const trimmed = inputUrl.trim();
    if (!trimmed) return;
    // Only links to Spotify belong into the frame
    if (!/^https:\/\/open\.spotify\.com\/\S+/i.test(trimmed)) { setBadLink(true); return; }
    setSpotifyUrl(trimmed);
    setIsEditing(false);
    setInputUrl("");
  };

  return (
      <motion.div
        initial={false}
        animate={{ 
          opacity: isOpen ? 1 : 0, 
          y: isOpen ? 0 : 50, 
          scale: isOpen ? 1 : 0.95
        }}
        inert={!isOpen}
        transition={{ duration: 0.3 }}
        className="panel fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-[340px] max-w-[calc(100vw-2rem)] shadow-2xl! overflow-hidden z-[100] flex flex-col print:hidden"
      >
          {/* Header */}
          <div className="py-2 pl-4 pr-2 border-b border-border-color flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#1DB954">
                <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.54.659.301 1.02zm1.44-3.3c-.301.42-.84.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.84.241 1.2zM19.08 10.26c-3.96-2.34-10.56-2.52-14.34-1.38-.6.18-1.2-.18-1.38-.78-.18-.6.18-1.2.78-1.38 4.38-1.26 11.64-1.02 16.14 1.62.54.3.72 1.02.42 1.56-.24.54-.96.72-1.62.36z"/>
              </svg>
              <span className="text-sm font-semibold">Focus Music</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={() => setIsEditing(!isEditing)} aria-pressed={isEditing} className="icon-btn" aria-label="Change Playlist" title="Change Playlist"><Icon name="pen" size={15} /></button>
              <button onClick={() => setIsExpanded(!isExpanded)} className="icon-btn" aria-label={isExpanded ? "Compact View" : "Expand View"} title={isExpanded ? "Compact View" : "Expand View"}><Icon name={isExpanded ? "shrink" : "expand"} size={15} /></button>
              <button onClick={toggleSpotify} className="icon-btn" aria-label="Minimize" title="Minimize"><Icon name="minus" size={16} /></button>
            </div>
          </div>

          {/* Body */}
          <div>
            {isEditing ? (
              <div className="p-5 flex flex-col gap-4">
                <label className="block">
                  <span className="label">Paste Spotify Track/Playlist Link</span>
                  <input
                    autoFocus
                    type="url"
                    placeholder="https://open.spotify.com/playlist/..."
                    value={inputUrl}
                    aria-invalid={badLink}
                    onChange={(e) => { setInputUrl(e.target.value); setBadLink(false); }}
                    onKeyDown={(e) => e.key === "Enter" && handleSaveUrl()}
                    className="field"
                  />
                  {badLink && <span role="alert" className="mt-2 block text-sm text-accent">This is not a Spotify link. In Spotify, choose Share and then Copy link.</span>}
                </label>
                <button onClick={handleSaveUrl} className="btn btn-main">Update Player</button>
              </div>
            ) : hasOpened && (
              <iframe
                title="Spotify Embed"
                style={{ borderRadius: "0 0 16px 16px", transition: "height 0.3s ease", border: 'none' }}
                src={getEmbedUrl(spotifyUrl)}
                width="100%"
                height={isExpanded ? "352" : "80"}
                allowFullScreen={false}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="block"
              ></iframe>
            )}
          </div>
      </motion.div>
  );
}
