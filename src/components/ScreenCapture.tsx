"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AnalysisPanel from "./AnalysisPanel";
import { usePokerAnalysis } from "@/hooks/usePokerAnalysis";

type Status = "idle" | "requesting" | "sharing" | "error";

export default function ScreenCapture() {
  const {
    analyzeImage,
    data: analysis,
    loading: analyzing,
    error: analysisError,
    reset: resetAnalysis,
  } = usePokerAnalysis();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStatus("idle");
  }, []);

  const startCapture = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getDisplayMedia) {
      setError("Screen capture is not supported in this browser.");
      setStatus("error");
      return;
    }

    setError(null);
    setStatus("requesting");

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30 } },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {
          /* autoplay can reject silently — user gesture already granted via picker */
        });
      }

      stream.getVideoTracks()[0]?.addEventListener("ended", stopStream);
      setStatus("sharing");
    } catch (err) {
      const message =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Permission denied. Please allow screen sharing to continue."
          : err instanceof Error
            ? err.message
            : "Failed to start screen capture.";
      setError(message);
      setStatus("error");
    }
  }, [stopStream]);

  const captureFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!width || !height) {
      setError("Video stream is not ready yet.");
      return;
    }

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Could not get 2D rendering context.");
      return;
    }

    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/png");
    setCapturedImage(dataUrl);
    setError(null);
    resetAnalysis();
  }, [resetAnalysis]);

  const handleAnalyze = useCallback(() => {
    if (!capturedImage) return;
    void analyzeImage(capturedImage);
  }, [analyzeImage, capturedImage]);

  const downloadImage = useCallback(() => {
    if (!capturedImage) return;
    const link = document.createElement("a");
    link.href = capturedImage;
    link.download = `screen-capture-${Date.now()}.png`;
    link.click();
  }, [capturedImage]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const isSharing = status === "sharing";
  const isRequesting = status === "requesting";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Screen Capture</h1>
        <p className="text-sm text-neutral-500">
          Share a monitor, window, or tab — then capture a frame as PNG.
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        {!isSharing ? (
          <button
            type="button"
            onClick={startCapture}
            disabled={isRequesting}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRequesting ? "Requesting…" : "Start Sharing"}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={captureFrame}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2"
            >
              Capture Frame
            </button>
            <button
              type="button"
              onClick={stopStream}
              className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 shadow-sm transition hover:bg-neutral-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
            >
              Stop Sharing
            </button>
          </>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="space-y-2">
          <h2 className="text-sm font-medium text-neutral-600 dark:text-neutral-300">Live Stream</h2>
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-950 dark:border-neutral-800">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-contain"
            />
            {!isSharing && (
              <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-400">
                No active stream
              </div>
            )}
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-neutral-600 dark:text-neutral-300">
              Captured Frame
            </h2>
            {capturedImage && (
              <button
                type="button"
                onClick={downloadImage}
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Download PNG
              </button>
            )}
          </div>
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900">
            {capturedImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={capturedImage}
                alt="Captured frame preview"
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-400">
                No capture yet
              </div>
            )}
          </div>
          {capturedImage && (
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing}
              className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-purple-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {analyzing && (
                <span
                  aria-hidden="true"
                  className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
              )}
              {analyzing ? "Analyzing…" : "Analyze Table"}
            </button>
          )}
        </section>
      </div>

      {(analyzing || analysisError || analysis) && (
        <AnalysisPanel data={analysis} loading={analyzing} error={analysisError} />
      )}

      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
    </div>
  );
}
