import { useEffect, useState, useRef } from "react";
import { ScanButton } from "./ScanButton.tsx";
import { PlayingView } from "./PlayingView.tsx";
import { ErrorView } from "./ErrorView.tsx";
import { Scanner } from "@yudiel/react-qr-scanner";
import { LoadingIcon } from "./icons/LoadingIcon.tsx";

interface MainProps {
  accessToken: string;
  resetTrigger: number;
  isActive: (active: boolean) => void;
}

interface SpotifyDevice {
  id: string;
  name: string;
}

function Main({ accessToken, resetTrigger, isActive }: MainProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedUrl, setScannedUrl] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [spotifyPlayer, setSpotifyPlayer] = useState<Spotify.Player | null>(
    null,
  );
  const accessTokenRef = useRef(accessToken);
  const isProcessingScan = useRef(false);

  useEffect(() => {
    accessTokenRef.current = accessToken;
  }, [accessToken]);

  useEffect(() => {
    if (isScanning || isError || scannedUrl) {
      isActive(true);
    } else {
      isActive(false);
    }
  }, [isScanning, isError, scannedUrl]);

  useEffect(() => {
    if (resetTrigger > 0) {
      resetToStart();
    }
  }, [resetTrigger]);

  useEffect(() => {
    const spotifyPlayer = new window.Spotify.Player({
      name: "Blind Song Scanner",
      getOAuthToken: (callback: (token: string) => void) => {
        callback(accessTokenRef.current);
      },
      volume: 0.5,
    });

    spotifyPlayer.addListener("ready", ({ device_id }) => {
      console.log("Ready with Device ID", device_id);
      setDeviceId(device_id);

      // Attempt to transfer playback immediately to register the device
      fetch(`https://api.spotify.com/v1/me/player`, {
        method: "PUT",
        body: JSON.stringify({ device_ids: [device_id], play: false }),
        headers: {
          Authorization: `Bearer ${accessTokenRef.current}`,
          "Content-Type": "application/json",
        },
      }).then((res) => {
        if (res.ok) console.log("Device activated via auto-transfer");
        else
          console.error(
            "Failed to activate device via auto-transfer",
            res.status,
          );
      });
    });

    spotifyPlayer.addListener("not_ready", ({ device_id }) => {
      console.log("Device ID has gone offline", device_id);
    });

    spotifyPlayer.addListener("initialization_error", ({ message }) => {
      console.error("Initialization error:", message);
    });

    spotifyPlayer.addListener("authentication_error", ({ message }) => {
      console.error("Authentication error:", message);
    });

    spotifyPlayer.addListener("account_error", ({ message }) => {
      console.error("Account error:", message);
    });

    spotifyPlayer.addListener("playback_error", ({ message }) => {
      console.error("Playback error:", message);
    });

    void spotifyPlayer.connect();

    setSpotifyPlayer(spotifyPlayer);

    return () => {
      spotifyPlayer.disconnect();
    };
  }, []);

  const handleAuthError = () => {
    console.error(
      "Authentication error detected. Clearing session and reloading.",
    );
    window.localStorage.removeItem("spotifyAccessToken");
    window.localStorage.removeItem("spotifyRefreshToken");
    window.localStorage.removeItem("spotifyAccessTokenExpiresAt");
    window.localStorage.removeItem("spotifyCode");
    window.localStorage.removeItem("spotifyCodeVerifier");
    window.location.reload();
  };

  const transferAndPlay = (
    targetDeviceId: string,
    spotifyUri: string,
    result: string,
  ) => {
    // First transfer playback to this device
    fetch(`https://api.spotify.com/v1/me/player`, {
      method: "PUT",
      body: JSON.stringify({ device_ids: [targetDeviceId], play: false }),
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    })
      .then((res) => {
        if (res.status === 401) {
          handleAuthError();
          throw new Error("Unauthorized");
        }
        if (!res.ok) {
          console.error("Transfer failed", res.status, res.statusText);
        }
        // Then play the track
        return fetch(
          `https://api.spotify.com/v1/me/player/play?device_id=${targetDeviceId}`,
          {
            method: "PUT",
            body: JSON.stringify({ uris: [spotifyUri] }),
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
          },
        );
      })
      .then((res) => {
        if (res.status === 401) {
          handleAuthError();
          return;
        }
        if (!res.ok) {
          console.error("Play failed", res.status, res.statusText);
        }
        setScannedUrl(result);
        setIsScanning(false);
      })
      .catch((err) => {
        console.error(err);
        setIsError(true);
        setIsScanning(false);
      })
      .finally(() => {
        isProcessingScan.current = false;
      });
  };

  const handleScan = (result: string) => {
    if (isProcessingScan.current) return;

    if (result?.startsWith("https://open.spotify.com/")) {
      isProcessingScan.current = true;
      const spotifyUri = result
        .replace("https://open.spotify.com/track/", "spotify:track:")
        .split("?")[0];

      // Fetch devices to find the best one to play on
      fetch("https://api.spotify.com/v1/me/player/devices", {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.error && data.error.status === 401) {
            handleAuthError();
            return;
          }

          const devices = (data.devices || []) as SpotifyDevice[];
          let targetDeviceId = deviceId;

          // Check if our SDK device is in the list
          const found = devices.find((d) => d.id === deviceId);

          if (!found) {
            console.warn("SDK Device ID not found in devices list.");
            if (devices.length > 0) {
              console.log(
                "Falling back to first available device:",
                devices[0].name,
              );
              targetDeviceId = devices[0].id;
            } else {
              console.error("No devices available in list.");
            }
          }

          if (targetDeviceId) {
            transferAndPlay(targetDeviceId, spotifyUri, result);
          } else {
            console.error("No valid device ID to play on.");
            setIsError(true);
            setIsScanning(false);
            isProcessingScan.current = false;
          }
        })
        .catch((e) => {
          console.error("Error fetching devices", e);
          // Fallback: try using the SDK device ID if we have it, even if fetch failed
          if (deviceId) {
            transferAndPlay(deviceId, spotifyUri, result);
          } else {
            setIsError(true);
            setIsScanning(false);
            isProcessingScan.current = false;
          }
        });
    } else {
      setIsError(true);
      setIsScanning(false);
    }
  };

  const handleError = (error: unknown) => {
    console.error(error);
    setIsError(true);
    setIsScanning(false);
  };

  const resetScanner = () => {
    setScannedUrl(null);
    setIsError(false);
    setIsScanning(true);
    isProcessingScan.current = false;
    if (spotifyPlayer) {
      void spotifyPlayer.pause();
    }
  };

  const resetToStart = () => {
    setScannedUrl(null);
    setIsError(false);
    setIsScanning(false);
    isProcessingScan.current = false;
    if (spotifyPlayer) {
      void spotifyPlayer.pause();
    }
  };

  const handleTogglePause = () => {
    if (spotifyPlayer) {
      void spotifyPlayer.togglePlay();
    }
  };

  if (isError) {
    return <ErrorView onRetry={resetScanner} />;
  }

  if (scannedUrl) {
    return (
      <PlayingView
        onReset={resetToStart}
        onScanAgain={resetScanner}
        onTogglePause={handleTogglePause}
      />
    );
  }

  return isScanning ? (
    <div className="w-full max-w-md rounded-lg overflow-hidden shadow-2xl shadow-[#1DB954]/20">
      <Scanner
        onScan={(results) => {
          if (results && results.length > 0) {
            handleScan(results[0].rawValue);
          }
        }}
        onError={handleError}
        scanDelay={500}
        constraints={{
          facingMode: "environment",
        }}
      />
    </div>
  ) : deviceId !== null ? (
    <>
      <ScanButton
        onClick={() => {
          spotifyPlayer?.activateElement();
          setIsScanning(true);
        }}
      />
      <a
        className="text-[#1DB954] font-bold hover:text-[#1ed760] text-center mt-16"
        href="https://www.blindsongscanner.com"
      >
        About
      </a>
    </>
  ) : (
    <LoadingIcon />
  );
}

export default Main;
