import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CheckCircle2, X } from 'lucide-react';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onScanned: (rawText: string) => void;
}

export function QrScannerModal({ open, onClose, onScanned }: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const doneRef = useRef(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [detected, setDetected] = useState(false);

  useEffect(() => {
    if (!open) return;
    doneRef.current = false;
    setErrorMsg('');
    setDetected(false);

    let cancelled = false;

    const stopAll = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) track.stop();
        streamRef.current = null;
      }
    };

    const tick = () => {
      if (cancelled || doneRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (w > 0 && h > 0) {
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, w, h);
            const imgData = ctx.getImageData(0, 0, w, h);
            const code = jsQR(imgData.data, w, h, { inversionAttempts: 'dontInvert' });
            if (code?.data) {
              doneRef.current = true;
              setDetected(true);
              stopAll();
              setTimeout(() => onScanned(code.data), 350);
              return;
            }
          }
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg('कैमरा उपलब्ध नहीं है। कृपया सेटिंग्स में कैमरा अनुमति दें।');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        rafRef.current = requestAnimationFrame(tick);
      } catch {
        setErrorMsg(
          'कैमरा नहीं खुल पाया। कृपया फोन सेटिंग्स → Apps → कार्यक्रम नोट्स → Camera अनुमति चालू करें।'
        );
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      stopAll();
    };
  }, [open, onScanned]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-slate-950 text-white">
      <div className="flex items-center justify-between border-b border-white/15 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Camera className="h-5 w-5 text-amber-400" />
          <span className="text-lg font-bold">ऑफिस PC का QR स्कैन करें</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="बंद करें"
          className="rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden p-4">
        {errorMsg ? (
          <div className="max-w-sm space-y-3 rounded-2xl border border-red-400/50 bg-red-950/70 p-5 text-center">
            <p className="text-base font-bold text-red-200">{errorMsg}</p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-slate-900"
            >
              ठीक है
            </button>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              className="max-h-[65vh] w-full max-w-md rounded-2xl border-2 border-amber-400 object-cover shadow-2xl"
            />
            <canvas ref={canvasRef} className="hidden" />
            {detected ? (
              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2 text-base font-bold text-white shadow-lg">
                <CheckCircle2 className="h-5 w-5" />
                QR मिल गया! जुड़ रहे हैं...
              </div>
            ) : (
              <p className="mt-4 max-w-sm text-center text-sm font-semibold text-slate-200">
                ऑफिस PC में <strong>&quot;मोबाइल&quot;</strong> टैब खोलें और उस पर दिख रहे QR कोड के सामने कैमरा रखें।
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
