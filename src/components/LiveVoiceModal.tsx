import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Mic, X, Loader2, StopCircle, Waves, Volume2 } from "lucide-react";
import { themes } from "../lib/theme";

interface LiveVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  uiTheme: "cyan" | "purple" | "emerald" | "rose";
}

// Simple base64 encode for PCM data to be sent to Gemini Live API
function pcmToBase64(pcmData: Float32Array) {
  const buffer = new ArrayBuffer(pcmData.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < pcmData.length; i++) {
    const s = Math.max(-1, Math.min(1, pcmData[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true); // little-endian
  }
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export default function LiveVoiceModal({
  isOpen,
  onClose,
  uiTheme
}: LiveVoiceModalProps) {
  const [connecting, setConnecting] = useState(false);
  const [active, setActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const nextStartTimeRef = useRef(0);

  useEffect(() => {
    if (!isOpen) {
      stopSession();
    }
  }, [isOpen]);

  const startSession = async () => {
    try {
      setConnecting(true);

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/live`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      const inputAudioCtx = new AudioContext({ sampleRate: 16000 });
      inputCtxRef.current = inputAudioCtx;

      const outputAudioCtx = new AudioContext({ sampleRate: 24000 });
      outputCtxRef.current = outputAudioCtx;
      nextStartTimeRef.current = 0;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const source = inputAudioCtx.createMediaStreamSource(stream);
      const processor = inputAudioCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      source.connect(processor);
      processor.connect(inputAudioCtx.destination);

      processor.onaudioprocess = (e) => {
        if (ws.readyState === WebSocket.OPEN) {
          const inputData = e.inputBuffer.getChannelData(0);
          
          let sum = 0;
          for (let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
          const rms = Math.sqrt(sum / inputData.length);
          setMicLevel(Math.min(100, rms * 1500)); 

          const base64 = pcmToBase64(inputData);
          ws.send(JSON.stringify({ audio: base64 }));
        }
      };

      ws.onopen = () => {
        setConnecting(false);
        setActive(true);
      };

      ws.onmessage = async (event) => {
        const msg = JSON.parse(event.data);
        if (msg.audio) {
          const base64str = msg.audio;
          const binary = atob(base64str);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const uint8Array = bytes;
          const numSamples = uint8Array.length / 2;
          const float32Array = new Float32Array(numSamples);
          const dataView = new DataView(uint8Array.buffer);

          for (let i = 0; i < numSamples; i++) {
            const int16 = dataView.getInt16(i * 2, true);
            float32Array[i] = int16 / 32768; 
          }

          const audioBuffer = outputAudioCtx.createBuffer(1, numSamples, 24000);
          audioBuffer.copyToChannel(float32Array, 0);

          const sourceNode = outputAudioCtx.createBufferSource();
          sourceNode.buffer = audioBuffer;
          sourceNode.connect(outputAudioCtx.destination);
          
          const currentTime = outputAudioCtx.currentTime;
          if (nextStartTimeRef.current < currentTime) {
              nextStartTimeRef.current = currentTime + 0.05; 
          }
          sourceNode.start(nextStartTimeRef.current);
          nextStartTimeRef.current += audioBuffer.duration;
        }
        if (msg.interrupted) {
          nextStartTimeRef.current = 0;
        }
      };
      
      ws.onclose = () => {
        stopSession();
      };
    } catch (e) {
      console.error("Mic initialization failed", e);
      stopSession();
    }
  };

  const stopSession = () => {
    setActive(false);
    setConnecting(false);
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close();
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      outputCtxRef.current.close();
      outputCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 backdrop-blur-md px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: "spring", damping: 25, stiffness: 350 }}
          className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-6 md:p-8 relative select-none max-h-[95vh] flex flex-col items-center justify-center text-center shadow-2xl"
          style={{ boxShadow: `0 0 50px rgba(${uiTheme === 'cyan' ? '6,182,212' : uiTheme === 'purple' ? '168,85,247' : uiTheme === 'emerald' ? '16,185,129' : '244,63,94'}, 0.15)` }}
        >
          <button
            onClick={() => { stopSession(); onClose(); }}
            className="absolute top-4 right-4 p-2 hover:bg-zinc-800 rounded-xl text-zinc-400 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="mb-6 mt-4">
            <h2 className="text-xl font-display font-bold text-white mb-1 tracking-tight flex items-center justify-center gap-2">
              <Mic className={`w-5 h-5 ${themes[uiTheme].text}`} /> Live Voice
            </h2>
            <p className="text-xs text-zinc-400">
              Speak naturally. Onyx is listening.
            </p>
          </div>

          <div className="relative mb-10 mt-6 flex items-center justify-center h-32 w-full">
            {active ? (
              <div className="flex gap-2 items-center justify-center h-full">
                 <span className={`w-1.5 rounded-full ${themes[uiTheme].bg} transition-all duration-75`} style={{ height: `${Math.max(10, micLevel * 1.5)}%` }} />
                 <span className={`w-1.5 rounded-full ${themes[uiTheme].bg} transition-all duration-75`} style={{ height: `${Math.max(15, micLevel * 2)}%` }} />
                 <span className={`w-1.5 rounded-full ${themes[uiTheme].bg} transition-all duration-75`} style={{ height: `${Math.max(25, micLevel * 3)}%` }} />
                 <span className={`w-1.5 rounded-full ${themes[uiTheme].bg} transition-all duration-75`} style={{ height: `${Math.max(15, micLevel * 2)}%` }} />
                 <span className={`w-1.5 rounded-full ${themes[uiTheme].bg} transition-all duration-75`} style={{ height: `${Math.max(10, micLevel * 1.5)}%` }} />
                 <span className={`w-1.5 rounded-full ${themes[uiTheme].bg} transition-all duration-75`} style={{ height: `${Math.max(20, micLevel * 2.5)}%` }} />
              </div>
            ) : connecting ? (
              <div className="flex flex-col items-center gap-3">
                 <Loader2 className={`w-8 h-8 animate-spin ${themes[uiTheme].text}`} />
                 <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Connecting...</span>
              </div>
            ) : (
                <div className="flex flex-col items-center justify-center w-24 h-24 rounded-full bg-zinc-950 border border-zinc-800 shadow-inner">
                    <Volume2 className="w-8 h-8 text-zinc-600" />
                </div>
            )}
          </div>

          {!active && !connecting ? (
            <button
              onClick={startSession}
              className={`px-8 py-3 rounded-xl font-bold text-sm tracking-wider uppercase transition-all cursor-pointer bg-gradient-to-r ${themes[uiTheme].gradientFromTo} text-white shadow-lg hover:brightness-110`}
            >
              Start Session
            </button>
          ) : (
            <button
              onClick={stopSession}
              className="px-8 py-3 rounded-xl font-bold text-sm tracking-wider uppercase transition-all cursor-pointer bg-red-950/40 text-red-400 border border-red-900 overflow-hidden group hover:bg-red-950/60"
            >
              <div className="flex items-center justify-center gap-2">
                 <StopCircle className="w-5 h-5 group-hover:scale-110 transition-transform" /> Stop Session
              </div>
            </button>
          )}

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
