import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Flashlight,
  Loader2,
  ScanLine,
  ShieldCheck,
  X,
} from 'lucide-react';
import {parseAndValidateQRString, type DecodedPairingData} from './qrParser';

interface QRScannerModalProps {
  open: boolean;
  onClose: () => void;
  onVerifiedSession: (data: DecodedPairingData) => void;
}

type ScanStatus =
  | 'requesting-permission'
  | 'scanning'
  | 'validating'
  | 'confirmed'
  | 'error';

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  open,
  onClose,
  onVerifiedSession,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [status, setStatus] = useState<ScanStatus>('requesting-permission');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [pendingData, setPendingData] = useState<DecodedPairingData | null>(null);

  const stopCamera = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setTorchOn(false);
    setTorchAvailable(false);
  }, []);

  const handleDetectedString = useCallback(
    (rawText: string) => {
      setStatus('validating');
      const result = parseAndValidateQRString(rawText);
      if (!result.valid) {
        setStatus('error');
        setErrorMessage(result.error);
        return;
      }
      setPendingData(result.data);
      setStatus('confirmed');
      stopCamera();
    },
    [stopCamera]
  );

  // Initialize rear camera stream and frame scanner loop
  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }

    let active = true;
    setStatus('requesting-permission');
    setErrorMessage(null);
    setPendingData(null);
    setShowManual(false);

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('La API getUserMedia no está disponible en este navegador o contexto.');
        }

        const constraints: MediaStreamConstraints = {
          video: {
            facingMode: {ideal: 'environment'},
            width: {ideal: 1280},
            height: {ideal: 720},
          },
          audio: false,
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (!active) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        const videoTrack = stream.getVideoTracks()[0];
        const capabilities = videoTrack?.getCapabilities?.();
        // @ts-expect-error torch capability is experimental in browser types
        if (capabilities && capabilities.torch) {
          setTorchAvailable(true);
        }

        setStatus('scanning');

        // Check if native BarcodeDetector API is supported
        const hasNativeBarcode =
          typeof window !== 'undefined' &&
          'BarcodeDetector' in (window as unknown as Record<string, unknown>);
        let barcodeDetector: {detect: (image: ImageBitmapSource) => Promise<Array<{rawValue?: string}>>} | null = null;
        if (hasNativeBarcode) {
          try {
            // @ts-expect-error BarcodeDetector constructor
            barcodeDetector = new window.BarcodeDetector({formats: ['qr_code']});
          } catch {
            barcodeDetector = null;
          }
        }

        // Fallback canvas loop or native detector scan
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d', {willReadFrequently: true});

        const scanLoop = async () => {
          if (!active || !streamRef.current) return;
          const video = videoRef.current;
          if (video && video.readyState === video.HAVE_ENOUGH_DATA && canvas && ctx) {
            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
              canvas.width = video.videoWidth || 640;
              canvas.height = video.videoHeight || 480;
            }

            if (barcodeDetector && canvas.width > 0 && canvas.height > 0) {
              try {
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const results = await barcodeDetector.detect(canvas);
                if (results && results.length > 0 && results[0].rawValue) {
                  handleDetectedString(results[0].rawValue);
                  return;
                }
              } catch {
                // Ignore transient detector exceptions
              }
            }
          }
          animFrameRef.current = requestAnimationFrame(() => void scanLoop());
        };

        animFrameRef.current = requestAnimationFrame(() => void scanLoop());
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setErrorMessage(
          err instanceof Error
            ? `No se pudo acceder a la cámara trasera: ${err.message}`
            : 'Error desconocido al solicitar permisos de cámara.'
        );
      }
    };

    void startCamera();

    return () => {
      active = false;
      stopCamera();
    };
  }, [open, stopCamera, handleDetectedString]);

  const toggleTorch = async () => {
    if (!streamRef.current) return;
    try {
      const track = streamRef.current.getVideoTracks()[0];
      const next = !torchOn;
      // @ts-expect-error applyConstraints torch
      await track.applyConstraints({advanced: [{torch: next}]});
      setTorchOn(next);
    } catch {
      // Torch not supported by hardware/browser
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleDetectedString(manualInput.trim());
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0B0D0C] text-[#E6ECE8] select-none">
      {/* Hidden canvas for image frame detection */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Top Bar */}
      <header className="relative z-20 flex h-14 items-center justify-between border-b border-[#222825] bg-[#101312]/90 px-4 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <ScanLine className="h-5 w-5 text-[#4ADE80]" />
          <span className="font-display text-sm font-semibold tracking-tight">
            Lector QR LOOPA Bridge
          </span>
        </div>

        <div className="flex items-center gap-2">
          {torchAvailable ? (
            <button
              type="button"
              onClick={() => void toggleTorch()}
              aria-label="Alternar linterna"
              className={`flex h-9 w-9 items-center justify-center rounded-md border transition-colors ${
                torchOn
                  ? 'border-[#22C55E] bg-[#22C55E] text-[#07110A]'
                  : 'border-[#262D2A] bg-[#151917] text-[#93A198] hover:text-[#E6ECE8]'
              }`}
            >
              <Flashlight className="h-4 w-4" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar lector QR"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#262D2A] bg-[#151917] text-[#93A198] hover:bg-[#212825] hover:text-[#E6ECE8] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Viewport */}
      <div className="relative flex-1 overflow-hidden bg-black flex items-center justify-center">
        {/* Real camera video feed */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Fallback pattern / gradient when camera is initializing or denied */}
        {status === 'requesting-permission' || status === 'error' ? (
          <div className="absolute inset-0 bg-[#0B0D0C]" />
        ) : null}

        {/* Animated QR Viewfinder Box */}
        <div className="relative z-10 flex flex-col items-center justify-center p-6 text-center">
          <div className="relative h-64 w-64 rounded-2xl border-2 border-[#22C55E]/40 p-4 shadow-[0_0_50px_rgba(34,197,94,0.15)]">
            {/* Corner reticles */}
            <div className="absolute -top-1 -left-1 h-8 w-8 rounded-tl-xl border-t-4 border-l-4 border-[#22C55E]" />
            <div className="absolute -top-1 -right-1 h-8 w-8 rounded-tr-xl border-t-4 border-r-4 border-[#22C55E]" />
            <div className="absolute -bottom-1 -left-1 h-8 w-8 rounded-bl-xl border-b-4 border-l-4 border-[#22C55E]" />
            <div className="absolute -bottom-1 -right-1 h-8 w-8 rounded-br-xl border-b-4 border-r-4 border-[#22C55E]" />

            {/* Scanning laser line */}
            {status === 'scanning' ? (
              <div className="absolute inset-x-4 top-1/2 h-0.5 bg-[#4ADE80] shadow-[0_0_12px_#22C55E] animate-bounce" />
            ) : null}

            <div className="flex h-full w-full items-center justify-center">
              {status === 'requesting-permission' ? (
                <div className="space-y-2">
                  <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#4ADE80]" />
                  <p className="text-xs text-[#93A198]">Activando cámara trasera...</p>
                </div>
              ) : status === 'scanning' ? (
                <div className="space-y-1">
                  <Camera className="mx-auto h-8 w-8 text-[#4ADE80]/70 animate-pulse" />
                  <p className="text-[11px] text-[#A7B5AC]">Apunta al código QR de LOOPA 2.1</p>
                </div>
              ) : status === 'validating' ? (
                <div className="space-y-2">
                  <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#4ADE80]" />
                  <p className="text-xs font-medium text-[#E6ECE8]">Validando sesión...</p>
                </div>
              ) : null}
            </div>
          </div>

          {/* Status banner */}
          <div className="mt-6 max-w-sm rounded-xl border border-[#262D2A] bg-[#151917]/90 px-4 py-3 backdrop-blur-md">
            {status === 'requesting-permission' ? (
              <div className="flex items-center gap-2 text-xs text-[#93A198]">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#4ADE80]" />
                <span>Solicitando permisos de cámara...</span>
              </div>
            ) : status === 'scanning' ? (
              <div className="flex items-center gap-2 text-xs text-[#E6ECE8]">
                <ScanLine className="h-4 w-4 shrink-0 text-[#4ADE80]" />
                <span>Buscando código QR en tiempo real...</span>
              </div>
            ) : status === 'error' ? (
              <div className="space-y-2 text-left">
                <div className="flex items-start gap-2 text-xs text-[#F87171]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMessage ?? 'No se pudo leer el código QR.'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStatus('scanning');
                    setErrorMessage(null);
                  }}
                  className="h-8 w-full rounded bg-[#22C55E]/20 text-xs font-medium text-[#4ADE80] hover:bg-[#22C55E]/30 transition-colors"
                >
                  Intentar de nuevo
                </button>
              </div>
            ) : status === 'confirmed' && pendingData ? (
              <div className="space-y-3 text-left">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#4ADE80]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>¡Código QR válido detectado!</span>
                </div>
                <div className="rounded border border-[#222825] bg-[#101312] p-2 text-[11px] space-y-1">
                  <div>
                    <span className="text-[#66736B]">Dispositivo:</span>{' '}
                    <strong className="text-[#E6ECE8]">{pendingData.deviceName}</strong>
                  </div>
                  <div>
                    <span className="text-[#66736B]">Host:</span>{' '}
                    <span className="font-mono text-[#D6DFDA]">{pendingData.host}:{pendingData.port}</span>
                  </div>
                  <div>
                    <span className="text-[#66736B]">Transporte:</span>{' '}
                    <span className="font-mono uppercase text-[#4ADE80]">{pendingData.transport}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (pendingData) {
                      onVerifiedSession(pendingData);
                      onClose();
                    }
                  }}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#22C55E] text-xs font-semibold text-[#07110A] hover:bg-[#4ADE80] transition-colors"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Vincular y conectar dispositivo</span>
                </button>
              </div>
            ) : null}
          </div>

          {/* Manual URI testing toggle for restricted environments */}
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowManual((v) => !v)}
              className="text-[11px] text-[#93A198] hover:text-[#E6ECE8] underline transition-colors"
            >
              {showManual ? 'Ocultar entrada manual' : '¿Problemas con la cámara? Simular escaneo manual'}
            </button>

            {showManual ? (
              <form onSubmit={handleManualSubmit} className="mt-3 flex gap-2 w-full max-w-sm">
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="loopa-companion://pair?h=192.168.1.50&p=9470&k=..."
                  className="h-9 min-w-0 flex-1 rounded border border-[#262D2A] bg-[#101312] px-2.5 font-mono text-[11px] text-[#E6ECE8] focus:border-[#22C55E] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-9 rounded bg-[#22C55E] px-3 text-xs font-semibold text-[#07110A]"
                >
                  Probar
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
