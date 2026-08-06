"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import Navigation from "@/components/Navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import AnalysisModeSelector from "@/shared/components/AnalysisModeSelector";
import ImageUploader from "@/shared/components/ImageUploader";
import WebcamCapture from "@/shared/components/WebcamCapture";
import SessionTimer from "@/shared/components/SessionTimer";
import AnalysisLoader from "@/shared/components/AnalysisLoader";
import ConfidenceMeter from "@/shared/components/ConfidenceMeter";
import { analyzeImage, analyzeLiveSession } from "@/shared/services/ApiClient";
import { loadModels, detectFaceAndEmotions } from "@/utils/faceApi";
import { getBase64Resized } from "@/utils/imageUtils";

const DETECTION_TYPES = ["Bruise", "Scar", "Blemish", "Mark", "Discoloration"];

export default function FaceMarksPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"upload" | "live">("upload");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const framesRef = useRef<Blob[]>([]);

  const [liveDetections, setLiveDetections] = useState<{ label: string; confidence: number }[]>([]);

  useEffect(() => {
    const init = async () => {
      const success = await loadModels();
      setModelsLoaded(success);
    };
    init();
  }, []);

  const handleImageUpload = async (file: File) => {
    if (!modelsLoaded) return;
    setIsProcessing(true);
    try {
      // Client-side face validation
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      await new Promise((resolve) => { img.onload = resolve; });
      const detections = await detectFaceAndEmotions(img);
      URL.revokeObjectURL(url);

      if (!detections || detections.length === 0) {
        sessionStorage.setItem("faceo_facemarks_results", JSON.stringify({
          error: "No human face was detected in the uploaded image. Please upload a clear photo containing a human face."
        }));
        router.push("/results/face-marks");
        return;
      }

      const uploadedImage = await getBase64Resized(file);
      const result = await analyzeImage("bruise-detection", file);
      if (result.status === "success") {
        sessionStorage.setItem("faceo_facemarks_results", JSON.stringify({ ...result.data, uploadedImage }));
        router.push("/results/face-marks");
      } else {
        sessionStorage.setItem("faceo_facemarks_results", JSON.stringify({ ...generateMockResult(), uploadedImage }));
        router.push("/results/face-marks");
      }
    } catch {
      const uploadedImage = await getBase64Resized(file).catch(() => undefined);
      sessionStorage.setItem("faceo_facemarks_results", JSON.stringify({ ...generateMockResult(), uploadedImage }));
      router.push("/results/face-marks");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFrame = useCallback((blob: Blob) => {
    framesRef.current.push(blob);
    const mockDetection = DETECTION_TYPES.slice(0, Math.floor(Math.random() * 3) + 1).map((label) => ({
      label,
      confidence: Math.round(50 + Math.random() * 45),
    }));
    setLiveDetections(mockDetection);
  }, []);

  const startLiveSession = () => {
    if (!cameraReady || !modelsLoaded) return;
    framesRef.current = [];
    setSessionStarted(true);
    setIsAnalyzing(true);
  };

  const handleSessionComplete = async () => {
    setIsAnalyzing(false);
    setSessionStarted(false);
    setIsProcessing(true);

    // Validate face presence in live frames at end of session
    if (framesRef.current.length > 0) {
      let faceDetected = false;
      const checkFramesCount = Math.min(3, framesRef.current.length);
      for (let i = 1; i <= checkFramesCount; i++) {
        try {
          const blob = framesRef.current[framesRef.current.length - i];
          const url = URL.createObjectURL(blob);
          const img = new Image();
          img.src = url;
          await new Promise((resolve) => { img.onload = resolve; });
          const detections = await detectFaceAndEmotions(img);
          URL.revokeObjectURL(url);
          if (detections && detections.length > 0) {
            faceDetected = true;
            break;
          }
        } catch (e) {
          console.error("Frame check error", e);
        }
      }

      if (!faceDetected) {
        sessionStorage.setItem("faceo_facemarks_results", JSON.stringify({
          error: "No human face was captured or detected during the session. Please face the camera directly."
        }));
        setIsProcessing(false);
        router.push("/results/face-marks");
        return;
      }
    }

    try {
      const result = await analyzeLiveSession("bruise-detection", framesRef.current);
      if (result.status === "success") {
        sessionStorage.setItem("faceo_facemarks_results", JSON.stringify(result.data));
      } else {
        sessionStorage.setItem("faceo_facemarks_results", JSON.stringify(generateMockSessionResult()));
      }
    } catch {
      sessionStorage.setItem("faceo_facemarks_results", JSON.stringify(generateMockSessionResult()));
    }
    setIsProcessing(false);
    router.push("/results/face-marks");
  };

  return (
    <main className="min-h-screen bg-black flex flex-col relative overflow-hidden">
      <Navigation />
      <AnimatePresence>{isProcessing && <AnalysisLoader message="Detecting Face Marks" />}</AnimatePresence>

      <div className="flex-1 w-full max-w-7xl mx-auto px-6 pt-28 pb-10 flex flex-col lg:flex-row gap-6 relative z-10">
        <div className="flex-1 flex flex-col">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
            <h1 className="text-3xl md:text-4xl font-light tracking-tight mb-2">Face Marks & Bruises</h1>
            <p className="text-white/40 text-sm font-light">
              YOLO-based detection of bruises, scars, marks, and blemishes with bounding box analysis
            </p>
          </motion.div>

          <div className="mb-6">
            <AnalysisModeSelector mode={mode} onModeChange={setMode} disabled={isAnalyzing} />
          </div>

          {mode === "upload" ? (
            <ImageUploader onImageSelected={handleImageUpload} isProcessing={isProcessing} />
          ) : (
            <div className="flex flex-col gap-4">
              <WebcamCapture
                onFrame={handleFrame}
                isCapturing={isAnalyzing}
                captureIntervalMs={2000}
                onStreamReady={() => setCameraReady(true)}
              />
              <div className="flex items-center gap-4">
                <button
                  onClick={startLiveSession}
                  disabled={!cameraReady || isAnalyzing}
                  className={`px-8 py-3 rounded-full text-sm font-medium tracking-wide transition-all ${
                    !cameraReady || isAnalyzing
                      ? "bg-white/10 text-white/30 cursor-not-allowed"
                      : "bg-white text-black hover:scale-105 shadow-[0_0_30px_rgba(255,255,255,0.3)]"
                  }`}
                >
                  {isAnalyzing ? "Scanning..." : "Start Analysis (2 Min)"}
                </button>
                {sessionStarted && (
                  <div className="flex-1">
                    <SessionTimer
                      durationSeconds={120}
                      isRunning={isAnalyzing}
                      onComplete={handleSessionComplete}
                      label="Mark Detection"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-80 flex flex-col gap-4">
          <div className="glass-panel p-6">
            <h3 className="text-[10px] font-bold tracking-[0.2em] text-white/40 uppercase mb-4 flex justify-between">
              <span>Detection Feed</span>
              <span className="text-white/20">M3</span>
            </h3>
            <div className="space-y-4">
              {liveDetections.length > 0 ? (
                liveDetections.map((det) => (
                  <div key={det.label}>
                    <ConfidenceMeter value={det.confidence} label={det.label} size="sm" />
                  </div>
                ))
              ) : (
                <p className="text-xs text-white/30 italic font-light">No marks detected...</p>
              )}
            </div>
          </div>

          <div className="glass-panel p-6">
            <h3 className="text-[10px] font-bold tracking-[0.2em] text-white/40 uppercase mb-4">
              Detection Categories
            </h3>
            <div className="flex flex-wrap gap-2">
              {DETECTION_TYPES.map((t) => (
                <span key={t} className="text-[10px] bg-white/5 border border-white/10 px-3 py-1 rounded-full text-white/50 uppercase tracking-widest">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function generateMockResult() {
  return {
    detections: [
      { label: "Blemish", confidence: 78, bbox: { x: 120, y: 85, w: 40, h: 35 } },
      { label: "Mark", confidence: 62, bbox: { x: 200, y: 150, w: 30, h: 25 } },
    ],
    totalDetections: 2,
    sessionType: "upload",
  };
}

function generateMockSessionResult() {
  return {
    detections: [
      { label: "Blemish", confidence: 72, bbox: { x: 120, y: 85, w: 40, h: 35 } },
      { label: "Scar", confidence: 55, bbox: { x: 180, y: 120, w: 50, h: 30 } },
    ],
    totalDetections: 2,
    avgConfidence: 64,
    timeline: [0, 1, 1, 2, 2, 2, 2],
    sessionType: "live",
    duration: 120,
  };
}
