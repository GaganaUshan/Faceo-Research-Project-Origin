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

const EMOTIONS = ["happy", "sad", "angry", "fear", "surprise", "disgust", "neutral"];

export default function EmotionPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"upload" | "live">("upload");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const framesRef = useRef<Blob[]>([]);

  // Live data
  const [liveEmotions, setLiveEmotions] = useState<{ emotion: string; score: number }[]>([]);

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
      // Client-side validation
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      await new Promise((resolve) => { img.onload = resolve; });
      const detections = await detectFaceAndEmotions(img);
      URL.revokeObjectURL(url);

      if (!detections || detections.length === 0) {
        sessionStorage.setItem("faceo_emotion_results", JSON.stringify({
          error: "No human face was detected in the uploaded image. Please upload a clear photo containing a human face."
        }));
        router.push("/results/emotion");
        return;
      }

      const uploadedImage = await getBase64Resized(file);
      const result = await analyzeImage("emotion", file);
      if (result.status === "success") {
        sessionStorage.setItem("faceo_emotion_results", JSON.stringify({ ...result.data, uploadedImage }));
        router.push("/results/emotion");
      } else {
        // Use mock data if service unavailable
        const mockResult = generateMockEmotionResult();
        sessionStorage.setItem("faceo_emotion_results", JSON.stringify({ ...mockResult, uploadedImage }));
        router.push("/results/emotion");
      }
    } catch {
      const uploadedImage = await getBase64Resized(file).catch(() => undefined);
      const mockResult = generateMockEmotionResult();
      sessionStorage.setItem("faceo_emotion_results", JSON.stringify({ ...mockResult, uploadedImage }));
      router.push("/results/emotion");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFrame = useCallback((blob: Blob) => {
    framesRef.current.push(blob);
    // Simulate live emotion update
    const mockUpdate = EMOTIONS.map((e) => ({
      emotion: e,
      score: Math.round(Math.random() * 60 + (e === "neutral" ? 30 : 5)),
    })).sort((a, b) => b.score - a.score);
    setLiveEmotions(mockUpdate.slice(0, 4));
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

    // Validate face presence in live frames on end of session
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
        sessionStorage.setItem("faceo_emotion_results", JSON.stringify({
          error: "No human face was captured or detected during the session. Please face the camera directly."
        }));
        setIsProcessing(false);
        router.push("/results/emotion");
        return;
      }
    }

    try {
      const result = await analyzeLiveSession("emotion", framesRef.current);
      if (result.status === "success") {
        sessionStorage.setItem("faceo_emotion_results", JSON.stringify(result.data));
      } else {
        sessionStorage.setItem("faceo_emotion_results", JSON.stringify(generateMockSessionResult()));
      }
    } catch {
      sessionStorage.setItem("faceo_emotion_results", JSON.stringify(generateMockSessionResult()));
    }
    setIsProcessing(false);
    router.push("/results/emotion");
  };

  return (
    <main className="min-h-screen bg-black flex flex-col relative overflow-hidden">
      <Navigation />
      <AnimatePresence>{isProcessing && <AnalysisLoader message="Detecting Emotions" />}</AnimatePresence>

      <div className="flex-1 w-full max-w-7xl mx-auto px-6 pt-28 pb-10 flex flex-col lg:flex-row gap-6 relative z-10">
        {/* Main Area */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <h1 className="text-3xl md:text-4xl font-light tracking-tight mb-2">Emotion Detection</h1>
            <p className="text-white/40 text-sm font-light">
              Detect 7 core facial expressions — Happy, Sad, Angry, Fear, Surprise, Disgust, Neutral
            </p>
          </motion.div>

          {/* Mode Selector */}
          <div className="mb-6">
            <AnalysisModeSelector mode={mode} onModeChange={setMode} disabled={isAnalyzing} />
          </div>

          {/* Content Area */}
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
                  {isAnalyzing ? "Analyzing..." : "Start Analysis (2 Min)"}
                </button>
                {sessionStarted && (
                  <div className="flex-1">
                    <SessionTimer
                      durationSeconds={120}
                      isRunning={isAnalyzing}
                      onComplete={handleSessionComplete}
                      label="Emotion Session"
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
              <span>Emotion Tracking</span>
              <span className="text-white/20">M1</span>
            </h3>
            <div className="space-y-4">
              {liveEmotions.length > 0 ? (
                liveEmotions.map((item, i) => (
                  <div key={item.emotion}>
                    <ConfidenceMeter
                      value={item.score}
                      label={item.emotion}
                      size={i === 0 ? "md" : "sm"}
                    />
                  </div>
                ))
              ) : (
                <p className="text-xs text-white/30 italic font-light">Awaiting feed...</p>
              )}
            </div>
          </div>

          <div className="glass-panel p-6">
            <h3 className="text-[10px] font-bold tracking-[0.2em] text-white/40 uppercase mb-4">
              Supported Emotions
            </h3>
            <div className="flex flex-wrap gap-2">
              {EMOTIONS.map((e) => (
                <span
                  key={e}
                  className="text-[10px] bg-white/5 border border-white/10 px-3 py-1 rounded-full text-white/50 uppercase tracking-widest"
                >
                  {e}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function generateMockEmotionResult() {
  const emotions = { happy: 72, sad: 5, angry: 3, fear: 2, surprise: 8, disgust: 1, neutral: 9 };
  return {
    dominant: "happy",
    confidence: 72,
    emotions,
    trend: [40, 55, 60, 65, 70, 68, 72],
    sessionType: "upload",
  };
}

function generateMockSessionResult() {
  return {
    dominant: "neutral",
    confidence: 58,
    emotions: { happy: 22, sad: 8, angry: 5, fear: 3, surprise: 12, disgust: 2, neutral: 48 },
    trend: [30, 35, 42, 48, 50, 55, 58],
    emotionFrequency: { neutral: 45, happy: 25, surprise: 15, sad: 8, angry: 4, fear: 2, disgust: 1 },
    sessionType: "live",
    duration: 120,
  };
}
