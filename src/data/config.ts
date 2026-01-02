declare global {
  interface Window {
    env?: {
      SPOTIFY_CLIENT_ID?: string;
      REDIRECT_URL?: string;
    };
  }
}

export const SPOTIFY_CLIENT_ID = window.env?.SPOTIFY_CLIENT_ID || import.meta.env.VITE_SPOTIFY_CLIENT_ID;
export const REDIRECT_URL = window.env?.REDIRECT_URL || import.meta.env.VITE_REDIRECT_URL;
