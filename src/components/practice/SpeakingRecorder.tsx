import { useState, useEffect, useRef } from 'react';
import { Mic, Square, Play, Pause, RotateCcw, Timer, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface SpeakingRecorderProps {
  onRecordingComplete: (blob: Blob | null, elapsedSeconds: number) => void;
}

export function SpeakingRecorder({ onRecordingComplete }: SpeakingRecorderProps) {
  const [isSupported] = useState(
    typeof window !== 'undefined' &&
      'MediaRecorder' in window &&
      Boolean(navigator.mediaDevices?.getUserMedia)
  );
  const [isRecording, setIsRecording] = useState(false);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!isTimerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isTimerRunning]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [audioUrl]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const startRecording = async () => {
    setMicError(null);
    if (!isSupported) {
      setIsTimerRunning(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        stream.getTracks().forEach((t) => t.stop());
        onRecordingComplete(blob, elapsedSeconds);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setIsTimerRunning(true);
    } catch (err) {
      setMicError(
        err instanceof Error
          ? `Microphone unavailable (${err.message}). You can still use the timer and manual notes.`
          : 'Microphone unavailable. You can still use the timer and manual notes.'
      );
      setIsTimerRunning(true);
    }
  };

  const stopRecording = () => {
    setIsTimerRunning(false);
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    } else {
      onRecordingComplete(null, elapsedSeconds);
    }
  };

  const resetAll = () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    }
    setIsTimerRunning(false);
    setElapsedSeconds(0);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setMicError(null);
    onRecordingComplete(null, 0);
  };

  return (
    <div className="bg-primary-bg rounded-xl border border-gray-200/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center ${
              isRecording ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-white text-accent'
            }`}
          >
            {isSupported ? <Mic className="w-4 h-4" /> : <Timer className="w-4 h-4" />}
          </div>
          <div>
            <p className="text-xs text-primary-text-secondary">Speaking Timer & Recorder</p>
            <p className="text-xl font-bold font-mono text-primary-text">
              {formatTimer(elapsedSeconds)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isRecording && !isTimerRunning ? (
            <Button type="button" size="sm" onClick={startRecording}>
              <Mic className="w-3.5 h-3.5" />
              {isSupported ? 'Start Recording' : 'Start Timer'}
            </Button>
          ) : (
            <Button type="button" size="sm" variant="danger" onClick={stopRecording}>
              <Square className="w-3.5 h-3.5" />
              Stop
            </Button>
          )}

          {!isRecording && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setIsTimerRunning((p) => !p)}
            >
              {isTimerRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Timer
                </>
              )}
            </Button>
          )}

          <Button type="button" size="sm" variant="ghost" onClick={resetAll}>
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {micError && (
        <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          <span>{micError}</span>
        </div>
      )}

      {!isSupported && (
        <p className="text-xs text-primary-text-secondary">
          Browser audio recording is unavailable here. Use the timer and save your speaking notes below.
        </p>
      )}

      {audioUrl && (
        <div className="pt-1">
          <p className="text-xs text-primary-text-secondary mb-1.5">Recording Preview:</p>
          <audio controls src={audioUrl} className="w-full h-9" />
        </div>
      )}
    </div>
  );
}
