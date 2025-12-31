import React, { useState } from "react";
import { Equalizer } from "./Equalizer";
import spotifyLogo from "../assets/img/Spotify_Full_Logo_RGB_Green.png";

interface PlayingViewProps {
  onReset: () => void;
  onScanAgain: () => void;
  onTogglePause: () => void;
}

const PauseIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="w-6 h-6"
  >
    <path
      fillRule="evenodd"
      d="M6.75 5.25a.75.75 0 01.75-.75H9a.75.75 0 01.75.75v13.5a.75.75 0 01-.75.75H7.5a.75.75 0 01-.75-.75V5.25zm7.5 0A.75.75 0 0115 4.5h1.5a.75.75 0 01.75.75v13.5a.75.75 0 01-.75.75H15a.75.75 0 01-.75-.75V5.25z"
      clipRule="evenodd"
    />
  </svg>
);

const PlayIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="w-6 h-6"
  >
    <path
      fillRule="evenodd"
      d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z"
      clipRule="evenodd"
    />
  </svg>
);

export const PlayingView: React.FC<PlayingViewProps> = ({
  onReset,
  onScanAgain,
  onTogglePause,
}) => {
  const [isPaused, setIsPaused] = useState(false);

  const handleTogglePause = () => {
    setIsPaused(!isPaused);
    onTogglePause();
  };

  return (
    <div className="bg-black flex flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center relative">
        <img
          src={spotifyLogo}
          alt="Spotify Logo"
          className="w-32 mb-4 cursor-pointer hover:scale-105 transition-transform"
          onClick={onReset}
        />
        <Equalizer />
        <div className="absolute inset-0 bg-gradient-radial-t from-transparent via-black/50 to-black pointer-events-none" />
      </div>
      <div className="flex flex-col gap-4 mt-8 w-full max-w-xs">
        <button
          onClick={handleTogglePause}
          className="bg-[#1DB954] text-black font-bold py-3 px-8 rounded-full hover:bg-[#1ed760] transition-colors transform hover:scale-105 active:scale-95 flex items-center justify-center"
          aria-label={isPaused ? "Resume" : "Pause"}
        >
          {isPaused ? <PlayIcon /> : <PauseIcon />}
        </button>
        <button
          onClick={onScanAgain}
          className="bg-[#1DB954] text-black font-bold py-3 px-8 rounded-full hover:bg-[#1ed760] transition-colors transform hover:scale-105 active:scale-95"
        >
          Scan again
        </button>
      </div>
    </div>
  );
};
