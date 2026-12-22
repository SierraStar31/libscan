"use client";

import jsQR from "jsqr";
import { useEffect, useRef, useState } from "react";

export type ScannerStatus = "starting" | "active" | "denied" | "insecure";

export function useQrScanner(onCode: (code: string) => void, enabled = true) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handlerRef = useRef(onCode);
  const [status, setStatus] = useState<ScannerStatus>("starting");

  useEffect(() => {
    handlerRef.current = onCode;
  }, [onCode]);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let frame = 0;
    let stream: MediaStream | null = null;

    const tick = () => {
      if (cancelled) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (context) {
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          const image = context.getImageData(0, 0, canvas.width, canvas.height);
          const result = jsQR(image.data, image.width, image.height);
          if (result?.data) {
            handlerRef.current(result.data);
            return;
          }
        }
      }
      frame = requestAnimationFrame(tick);
    };

    void (async () => {
      if (!window.isSecureContext) {
        setStatus("insecure");
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("denied");
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        setStatus("active");
        frame = requestAnimationFrame(tick);
      } catch {
        if (!cancelled) setStatus("denied");
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [enabled]);

  return { videoRef, canvasRef, status };
}
