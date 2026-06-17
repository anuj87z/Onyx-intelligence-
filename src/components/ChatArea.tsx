import React, { useState, useRef, useEffect } from "react";
import { 
  Send, 
  Paperclip, 
  Sparkles, 
  Globe, 
  Volume2, 
  VolumeX, 
  ImageIcon, 
  Compass, 
  ExternalLink,
  Settings,
  Scale,
  Monitor,
  Loader2,
  Trash2,
  X,
  RefreshCw,
  Mic,
  Copy,
  Menu,
  Square
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { ChatMessage, ChatSession, ImageGeneratorOptions } from "../types";
import { themes } from "../lib/theme";
import LiveVoiceModal from "./LiveVoiceModal";

interface ChatAreaProps {
  activeSession: ChatSession | null;
  messages: ChatMessage[];
  onSendMessage: (text: string, image?: { data: string; mimeType: string }) => Promise<void>;
  onStopGeneration?: () => void;
  onGenerateImage: (options: ImageGeneratorOptions) => Promise<void>;
  loading: boolean;
  searchGrounding: boolean;
  setSearchGrounding: (val: boolean) => void;
  highThinking: boolean;
  setHighThinking: (val: boolean) => void;
  uiTheme: "cyan" | "purple" | "emerald" | "rose";
  onyxTone: "balanced" | "blunt" | "polite" | "savage";
  animationMode: "fade-spring" | "swift-typewriter";
  ttsVoice: string;
  onToggleSidebar?: () => void;
}

export default function ChatArea({
  activeSession,
  messages,
  onSendMessage,
  onStopGeneration,
  onGenerateImage,
  loading,
  searchGrounding,
  setSearchGrounding,
  highThinking,
  setHighThinking,
  uiTheme,
  onyxTone,
  animationMode,
  ttsVoice,
  onToggleSidebar
}: ChatAreaProps) {
  const [inputText, setInputText] = useState("");
  const [attachedImage, setAttachedImage] = useState<{ data: string; mimeType: string } | null>(null);
  
  // Image Generation settings panel toggle
  const [showImageGenOptions, setShowImageGenOptions] = useState(false);
  const [generatingProgress, setGeneratingProgress] = useState(false);

  const [showLiveVoiceModal, setShowLiveVoiceModal] = useState(false);

  // Text-To-Speech tracking states
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [ttsLoadingId, setTtsLoadingId] = useState<string | null>(null);
  const audioContextRef = useRef<HTMLAudioElement | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Auto scroll to latest dialogue turn
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, generatingProgress]);

  // Cleanup TTS audio on unmount
  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.pause();
        audioContextRef.current = null;
      }
    };
  }, []);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() && !attachedImage) return;

    if (showImageGenOptions) {
      if (!inputText.trim()) return;
      const prompt = inputText;
      setInputText("");
      setGeneratingProgress(true);
      setShowImageGenOptions(false);
      try {
        await onGenerateImage({
          prompt,
          aspectRatio: "1:1",
          imageSize: "1K"
        });
      } catch (err) {
        console.error(err);
      } finally {
        setGeneratingProgress(false);
      }
      return;
    }

    const textToSend = inputText;
    const imgToSend = attachedImage || undefined;

    setInputText("");
    setAttachedImage(null);

    await onSendMessage(textToSend, imgToSend);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Image Upload handler for analysis
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const resultString = reader.result as string;
        // Strip out mimetype prefix e.g. "data:image/png;base64,"
        const splitIndex = resultString.indexOf(",") + 1;
        const rawBase64 = resultString.substring(splitIndex);

        setAttachedImage({
          data: rawBase64,
          mimeType: file.type
        });
      };
      reader.readAsDataURL(file);
    }
  };

  // Text to Speech playback controller
  const playSpeech = async (msgId: string, text: string) => {
    if (playingId === msgId) {
      if (audioContextRef.current) {
        audioContextRef.current.pause();
      }
      setPlayingId(null);
      return;
    }

    try {
      setTtsLoadingId(msgId);
      if (audioContextRef.current) {
        audioContextRef.current.pause();
      }

      // Filter out markdown characters to avoid synthesizer sputtering
      const cleanContent = text
        .replace(/[*_#`\-\[\]()]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: cleanContent, voice: ttsVoice })
      });

      if (!response.ok) throw new Error("Failed to synthesize speech.");

      const data = await response.json();
      if (data.audio) {
        // Convert raw base64 PCM stream into Blob
        const binaryString = window.atob(data.audio);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        const audioBlob = new Blob([bytes], { type: "audio/wav" });
        const blobUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(blobUrl);

        audioContextRef.current = audio;
        setPlayingId(msgId);

        audio.onended = () => {
          setPlayingId(null);
          URL.revokeObjectURL(blobUrl);
        };

        audio.onerror = () => {
          setPlayingId(null);
          console.error("Audio playback error occurred");
        };

        await audio.play();
      }
    } catch (error) {
      console.error("Speech Synthesis failure:", error);
    } finally {
      setTtsLoadingId(null);
    }
  };

  // Quick prompt cards handlers
  const handleQuickPrompt = async (promptText: string) => {
    setInputText(promptText);
    setTimeout(() => {
      onSendMessage(promptText);
    }, 100);
  };

  // Markdown component replacements
  const markdownComponents: any = {
    code({ node, inline, className, children, ...props }: any) {
      const match = /language-(\w+)/.exec(className || "");
      const language = match ? match[1] : "code";
      const codeSnippet = String(children).replace(/\n$/, "");
      
      if (!inline && match) {
        return (
          <div className="relative my-4 rounded-lg overflow-hidden border border-zinc-800 bg-[#1E1E1E] font-mono text-xs shadow-md group">
            <div className="flex items-center justify-between px-3.5 py-2 bg-zinc-900 border-b border-zinc-800 text-[10px] uppercase font-bold tracking-widest text-zinc-400">
              <span>{language}</span>
              <button
                onClick={() => navigator.clipboard.writeText(codeSnippet)}
                className="hover:text-cyan-400 cursor-pointer transition-colors flex items-center gap-1.5 focus:outline-none"
                title="Copy Code"
              >
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </button>
            </div>
            <div className="text-sm">
              <SyntaxHighlighter
                style={vscDarkPlus}
                language={language}
                PreTag="div"
                customStyle={{ margin: 0, background: "transparent", padding: "1rem" }}
                {...props}
              >
                {codeSnippet}
              </SyntaxHighlighter>
            </div>
          </div>
        );
      }
      return (
        <code className="bg-zinc-800/80 border border-zinc-700/50 text-cyan-300 font-mono px-1.5 py-0.5 rounded text-[13px]" {...props}>
          {children}
        </code>
      );
    },
    h1: ({node, ...props}: any) => <h1 className="text-xl font-bold text-white mt-6 mb-3 tracking-tight" {...props} />,
    h2: ({node, ...props}: any) => <h2 className="text-lg font-bold text-white mt-5 mb-2.5 tracking-tight" {...props} />,
    h3: ({node, ...props}: any) => <h3 className="text-base font-semibold text-white mt-4 mb-2 tracking-wide" {...props} />,
    p: ({node, ...props}: any) => <p className="text-[15px] font-sans leading-relaxed text-zinc-300 my-2.5" {...props} />,
    ul: ({node, ...props}: any) => <ul className="list-disc ml-5 my-3 space-y-1.5 text-zinc-300" {...props} />,
    ol: ({node, ...props}: any) => <ol className="list-decimal ml-5 my-3 space-y-1.5 text-zinc-300" {...props} />,
    li: ({node, ...props}: any) => <li className="text-[15px]" {...props} />,
    a: ({node, ...props}: any) => <a className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 decoration-cyan-400/30" target="_blank" rel="noreferrer" {...props} />,
    table: ({node, ...props}: any) => (
      <div className="overflow-x-auto my-4 rounded-lg border border-zinc-800">
        <table className="w-full text-left text-sm text-zinc-300" {...props} />
      </div>
    ),
    thead: ({node, ...props}: any) => <thead className="bg-zinc-900 border-b border-zinc-800 text-zinc-400 uppercase text-xs" {...props} />,
    th: ({node, ...props}: any) => <th className="px-4 py-3 font-semibold" {...props} />,
    td: ({node, ...props}: any) => <td className="px-4 py-3 border-b border-zinc-800/50" {...props} />,
    strong: ({node, ...props}: any) => <strong className="font-semibold text-zinc-100" {...props} />,
    blockquote: ({node, ...props}: any) => <blockquote className="border-l-2 border-zinc-700 pl-4 py-1 italic text-zinc-400 my-4 bg-zinc-900/30 rounded-r-lg" {...props} />
  };

  // Convert grounding metadata json links into simple chips
  const parseGroundingSources = (sourcesStr?: string) => {
    if (!sourcesStr) return null;
    try {
      const links = JSON.parse(sourcesStr);
      if (!Array.isArray(links) || links.length === 0) return null;
      return (
        <div className="flex flex-wrap gap-2 mt-3.5 pt-2 border-t border-zinc-900">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider flex items-center gap-1.5 w-full">
            <Globe className="w-3 h-3 text-cyan-500" />
            Verified Google Sources:
          </span>
          {links.map((link: any, i: number) => (
            <a
              key={i}
              href={link.uri || link.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium bg-zinc-900/60 border border-zinc-800 rounded px-2 py-0.5 text-cyan-400 hover:text-cyan-300 hover:border-cyan-500/20 transition-all"
            >
              <span className="truncate max-w-[140px]">{link.title || "Reference"}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          ))}
        </div>
      );
    } catch {
      return null;
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-zinc-950 text-zinc-100 relative">
      {/* Background radial ambient lights block */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-900/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-900/5 rounded-full blur-3xl pointer-events-none" />

      {/* active board Header */}
      <header className="h-16 flex items-center justify-between px-4 md:px-6 border-b border-zinc-800/60 backdrop-blur-md bg-zinc-950/60 flex-shrink-0 z-10 w-full">
        <div className="flex items-center gap-3 w-full md:w-auto min-w-0">
          <button 
            onClick={onToggleSidebar}
            className="md:hidden p-1.5 -ml-1 text-zinc-400 hover:text-white rounded-md hover:bg-zinc-800/50 transition-colors"
          >
            <Menu className="w-5 h-5 flex-shrink-0" />
          </button>
          
          {activeSession ? (
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-semibold text-sm tracking-wide text-white truncate">
                    {highThinking ? "Onyx Pro Intelligence" : 
                      activeSession.model === 'gemini-3.1-pro-preview' ? "Onyx Pro Intelligence" : 
                      activeSession.model === 'gemini-3.1-flash-lite' ? "Onyx Lite Agent" : "Onyx Flash Agent"
                    }
                  </span>
                  <span className={`w-1.5 h-1.5 flex-shrink-0 rounded-full ${highThinking ? "bg-purple-500" : activeSession.model === 'gemini-3.1-flash-lite' ? "bg-green-400" : "bg-cyan-500"}`} />
                </div>
                <p className="text-[10px] text-zinc-500 mt-0.5 truncate font-medium">
                  {activeSession.title || "New dialogue thread initiated"}
                </p>
              </div>
          ) : (
            <div className="font-display text-sm font-semibold tracking-wider text-zinc-400 truncate">
              Onyx Synthesis Engine
            </div>
          )}
        </div>

        {/* Global Parameter Indicator Flags */}
        <div className="hidden md:flex items-center gap-2.5">
          {searchGrounding && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-cyan-400 bg-cyan-950/40 border border-cyan-800/40 rounded px-2 py-0.5 uppercase tracking-wider">
              <Globe className="w-3 h-3 flex-shrink-0" />
              Geo-Search
            </span>
          )}
          {highThinking && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-purple-400 bg-purple-950/40 border border-purple-800/40 rounded px-2 py-0.5 uppercase tracking-wider">
              <Sparkles className="w-3 h-3 flex-shrink-0" />
              Deep Reason
            </span>
          )}
        </div>
      </header>

      {/* Main message feed area */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6 relative scroll-smooth">
        {messages.length === 0 ? (
          /* Empty / Welcome screen state */
          <div className="max-w-2xl mx-auto h-full flex flex-col justify-center items-center py-20 px-4 text-center select-none font-sans">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="space-y-4"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-950 to-zinc-900 border border-cyan-900/30 flex items-center justify-center glow-cyan mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-cyan-400 animate-pulse" />
              </div>

              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-white mb-2 leading-tight">
                Welcome to <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">Onyx Intelligence</span>
              </h1>
              
              <p className="text-zinc-400 max-w-md mx-auto text-sm leading-relaxed font-sans mb-8">
                How may I assist your engineering, design, or synthesis tasks today? Select a preset model directive below.
              </p>

              {/* suggested prompts cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-xl mx-auto mt-6">
                {[
                  {
                    title: "Synthesize Cinematic Illustration",
                    icon: <ImageIcon className="w-4.5 h-4.5 text-cyan-400" />,
                    desc: "An organic cybernetic core glowing in obsidian.",
                    prompt: "Design a high fidelity 4K digital illustration of an organic cybernetic core glowing in obsidian, cyber-punk, detailed macro photorealism"
                  },
                  {
                    title: "Quantum Superpositions",
                    icon: <Compass className="w-4.5 h-4.5 text-purple-400" />,
                    desc: "Explain physics variables simply using a clever cat analogy.",
                    prompt: "Explain quantum superposition clearly using the famous Schrodinger's cat analogy with code snippets."
                  },
                  {
                    title: "Summarize Space Innovation",
                    icon: <Globe className="w-4.5 h-4.5 text-green-400" />,
                    desc: "Search Google current records for latest launch metrics.",
                    prompt: "Provide a quick structural list of the latest SpaceX launching milestones this period based on online search results."
                  },
                  {
                    title: "Optimize Full Stack Server",
                    icon: <Settings className="w-4.5 h-4.5 text-orange-400" />,
                    desc: "Create secure API routers using Express models.",
                    prompt: "Write a complete mock full-stack Express server in TypeScript with path resolution features."
                  }
                ].map((card, i) => (
                  <div
                    key={i}
                    onClick={() => handleQuickPrompt(card.prompt)}
                    className="flex flex-col items-start text-left p-3.5 bg-zinc-900/40 hover:bg-zinc-900 border border-zinc-800/60 hover:border-cyan-500/30 rounded-xl cursor-pointer transition-all duration-200 group"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      {card.icon}
                      <span className="font-display font-semibold text-xs tracking-wide text-zinc-200 group-hover:text-cyan-100">
                        {card.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 font-sans group-hover:text-zinc-400 leading-normal">
                      {card.desc}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        ) : (
          /* Active chat turns list */
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => (
              <motion.div
                key={msg.messageId}
                initial={{ opacity: 0, y: animationMode === "fade-spring" ? 14 : 0, scale: animationMode === "fade-spring" ? 0.98 : 1 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className={`flex gap-4 ${
                  msg.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {/* Assistant avatar on the left */}
                {msg.sender === "assistant" && (
                  <div className={`w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center flex-shrink-0 ${themes[uiTheme].text} font-bold shadow-md`}>
                    <Sparkles className="w-4 h-4" />
                  </div>
                )}

                <div className={`max-w-[85%] ${msg.sender === "user" ? "order-1" : "order-2"}`}>
                  {/* Name tags */}
                  {msg.sender === "assistant" && (
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-display font-medium text-xs tracking-wider text-white">
                        Onyx Intelligence
                      </span>
                      <span className="text-[9px] text-zinc-500">
                        {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Recently"}
                      </span>
                    </div>
                  )}

                  {/* Message body container */}
                  <div
                    className={`${
                      msg.sender === "user"
                        ? `bg-zinc-900 hover:bg-zinc-850 border border-zinc-805 text-zinc-100 rounded-2xl px-4 py-2.5 shadow-sm font-sans focus:border-${uiTheme}-500`
                        : "text-zinc-300 px-0.5 py-1"
                    }`}
                  >
                    {/* User upload image previews */}
                    {msg.imageUrl && (
                      <div className="mb-2 max-w-md rounded-lg overflow-hidden border border-zinc-800">
                        <img 
                          src={msg.imageUrl} 
                          alt="Dialogue attachment" 
                          className="w-full h-auto max-h-80 object-contain bg-zinc-950" 
                        />
                        {msg.isImageResult && (
                          <div className="bg-zinc-900 border-t border-zinc-800 px-3 py-1.5 flex items-center justify-between text-[11px] text-zinc-500 font-bold uppercase tracking-wider">
                            <span>Onyx Synthesized Visual</span>
                            <a
                              href={msg.imageUrl}
                              download={`onyx-synthesis-${msg.messageId}.png`}
                              className={`${themes[uiTheme].text} hover:opacity-80`}
                            >
                              Download
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    {/* render dialog core text (markdown or rich styling) */}
                    <div className="prose-onyx">
                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                        {msg.text}
                      </ReactMarkdown>
                    </div>

                    {/* Render verified search links */}
                    {parseGroundingSources(msg.groundingSources)}
                  </div>

                  {/* Assistant Speech synth button and Copy button */}
                  {msg.sender === "assistant" && !msg.isImageResult && (
                    <div className="flex items-center gap-1.5 mt-2.5">
                      <button
                        onClick={() => navigator.clipboard.writeText(msg.text)}
                        className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded border border-zinc-800 hover:bg-zinc-900 hover:text-cyan-400 text-zinc-500 transition-all cursor-pointer"
                        title="Copy to clipboard"
                      >
                        <Copy className="w-3 h-3" />
                        Copy Response
                      </button>
                      <button
                        onClick={() => playSpeech(msg.messageId, msg.text)}
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded border border-zinc-800 hover:bg-zinc-900 transition-all cursor-pointer ${
                          playingId === msg.messageId
                            ? `${themes[uiTheme].text} ${themes[uiTheme].lightBg} border-${uiTheme}-500/30`
                            : "text-zinc-500 hover:text-zinc-300"
                        }`}
                      >
                        {ttsLoadingId === msg.messageId ? (
                          <>
                            <Loader2 className={`w-3 h-3 animate-spin ${themes[uiTheme].text}`} />
                            Synthesizing...
                          </>
                        ) : playingId === msg.messageId ? (
                          <>
                            <VolumeX className={`w-3 h-3 ${themes[uiTheme].text}`} />
                            Stop Playback
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" />
                            Speak Answer
                          </>
                        )}
                      </button>
                      
                      {playingId === msg.messageId && (
                        <div className="flex gap-0.5 items-center justify-center pl-1 h-3">
                          <span className={`w-0.5 h-2 ${themes[uiTheme].bg} rounded-full animate-wave-pulse`} style={{ animationDelay: "0s" }} />
                          <span className={`w-0.5 h-3 ${themes[uiTheme].bg} rounded-full animate-wave-pulse`} style={{ animationDelay: "0.2s" }} />
                          <span className={`w-0.5 h-1.5 ${themes[uiTheme].bg} rounded-full animate-wave-pulse`} style={{ animationDelay: "0.4s" }} />
                          <span className={`w-0.5 h-2.5 ${themes[uiTheme].bg} rounded-full animate-wave-pulse`} style={{ animationDelay: "0.1s" }} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}

            {/* active response loaders */}
            {loading && (
              <div className="flex gap-4 justify-start w-full">
                <div className={`w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center flex-shrink-0 ${themes[uiTheme].text} shadow-md`}>
                  <Sparkles className="w-4 h-4 animate-spin-slow" />
                </div>
                <div className="flex-1 max-w-[85%] space-y-3">
                  <div className="w-1/3 h-4 bg-zinc-800/80 rounded animate-pulse"></div>
                  <div className="w-5/6 h-4 bg-zinc-800/60 rounded animate-pulse animation-delay-150"></div>
                  <div className="w-4/6 h-4 bg-zinc-800/40 rounded animate-pulse animation-delay-300"></div>
                </div>
              </div>
            )}

            {/* Image builder loaders */}
            {generatingProgress && (
              <div className="flex gap-4 justify-start">
                <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center flex-shrink-0 text-purple-400">
                  <ImageIcon className="w-4 h-4 animate-bounce" />
                </div>
                <div className={`max-w-[80%] space-y-2 bg-zinc-900/30 border border-zinc-800/50 rounded-2xl p-4 ${themes[uiTheme].glow}`}>
                  <div className="text-xs font-semibold text-white tracking-wide flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                    Onyx Image Engine is active
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Synthesizing pixels using Imagen vector algorithms... generating 1K resolution target in 1:1 format.
                  </p>
                  <div className="h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-500 to-purple-600 rounded-full animate-[shimmer_1.5s_infinite]" />
                  </div>
                </div>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>
        )}
      </div>

      {/* Footer controls layout */}
      <footer className="p-4 border-t border-zinc-805/80 bg-zinc-950/80 backdrop-blur-md flex-shrink-0 z-10 select-none">
        <div className="max-w-3xl mx-auto space-y-3 relative">
          
          {/* Base image attachments thumbnail display wrapper */}
          {attachedImage && (
            <div className="flex items-center gap-2 p-2 bg-zinc-900 border border-zinc-800 rounded-lg max-w-xs absolute -top-16 left-0 shadow-lg">
              <img
                src={`data:${attachedImage.mimeType};base64,${attachedImage.data}`}
                alt="Upload preview"
                className="w-10 h-10 rounded object-cover border border-zinc-700 bg-zinc-950 flex-shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase text-zinc-500 leading-none">Multimodal Attachment</p>
                <p className="text-[9px] text-zinc-400 truncate mt-0.5">{attachedImage.mimeType}</p>
              </div>
              <button
                onClick={() => setAttachedImage(null)}
                className="p-1 hover:text-red-400 text-zinc-500 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Core bottom input forms layout */}
          <form
            onSubmit={handleSend}
            className={`flex items-end gap-2 px-3 py-2 bg-zinc-900 border border-zinc-800 ${themes[uiTheme].borderClass} ${themes[uiTheme].glowBorder} focus-within:shadow-md rounded-2xl transition-all`}
          >
            {/* hidden attachment inputs */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              className="hidden"
            />

            {/* File Attachment toggle */}
            <button
              type="button"
              id="btn-trigger-attachment"
              onClick={() => fileInputRef.current?.click()}
              className={`p-2.5 bg-zinc-950 hover:bg-zinc-850 border border-zinc-850 rounded-xl text-zinc-400 hover:${themes[uiTheme].text} transition-all cursor-pointer active:scale-90 flex-shrink-0`}
              title="Upload Image for Multimodal Analysis"
            >
              <Paperclip className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>

            {/* Image Generator Panel toggler */}
            <button
              type="button"
              id="btn-trigger-image-panel"
              onClick={() => {
                setShowImageGenOptions(!showImageGenOptions);
              }}
              className={`p-2.5 xl:px-3 text-[11px] uppercase tracking-wider font-bold rounded-xl border transition-all cursor-pointer active:scale-90 flex-shrink-0 flex items-center gap-1.5 ${
                showImageGenOptions 
                  ? "bg-purple-950/40 border-purple-800/40 text-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.3)]"
                  : "bg-zinc-950 hover:bg-zinc-850 border-zinc-850 text-zinc-400 hover:text-purple-400"
              }`}
              title="Synthesize Custom Image"
            >
              <ImageIcon className="w-5 h-5 sm:w-4 sm:h-4" />
              <span className="hidden sm:block">Img</span>
            </button>

            {/* Live Voice mode toggler */}
            <button
              type="button"
              id="btn-trigger-live-voice"
              onClick={() => setShowLiveVoiceModal(true)}
              className={`p-2.5 bg-zinc-950 hover:bg-zinc-850 border border-zinc-850 rounded-xl text-zinc-400 hover:${themes[uiTheme].text} transition-all cursor-pointer active:scale-90 flex-shrink-0`}
              title="Live Voice Interation"
            >
              <Mic className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>

            {/* Core Text input field */}
            <textarea
              id="chat-textarea-input"
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder={
                showImageGenOptions
                  ? "Describe the image you want to generate..."
                  : !activeSession
                  ? "Create or select a thread first..."
                  : attachedImage
                  ? "Describe what you would like to analyze about this image..."
                  : "Transmit directive to Onyx..."
              }
              disabled={!activeSession || loading}
              className="flex-1 bg-transparent border-0 outline-none resize-none max-h-40 min-h-[44px] sm:min-h-10 text-zinc-150 py-3 sm:py-2.5 overflow-y-auto outline-none ring-0 placeholder-zinc-650 text-base sm:text-sm"
            />

            {/* Submit or Stop trigger button */}
            {loading ? (
              <button
                type="button"
                id="btn-stop-generation"
                onClick={onStopGeneration}
                className={`p-3 sm:p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 shadow-md active:scale-90 transition-all cursor-pointer flex-shrink-0`}
                title="Stop generation"
              >
                <Square className="w-5 h-5 sm:w-4.5 sm:h-4.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                id="btn-submit-chat"
                disabled={(!inputText.trim() && !attachedImage) || !activeSession}
                className={`p-3 sm:p-2.5 rounded-xl bg-gradient-to-r ${uiTheme === 'cyan' ? 'from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500' : uiTheme === 'purple' ? 'from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500' : uiTheme === 'emerald' ? 'from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500' : 'from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500'} text-white shadow-md active:scale-90 disabled:opacity-40 disabled:hover:scale-100 disabled:from-zinc-805 disabled:to-zinc-805 disabled:text-zinc-600 transition-all cursor-pointer flex-shrink-0`}
                title="Transmit message"
              >
                <Send className="w-5 h-5 sm:w-4.5 sm:h-4.5" />
              </button>
            )}
          </form>

          {/* Model information credits lines */}
          <div className="flex items-center justify-between px-2 text-[10px] text-zinc-650 font-medium">
            <span>
              Powered by <span className="text-zinc-500">Gemini 3.5 & Imagen</span>
            </span>
            <span>
              Standard latency response rate
            </span>
          </div>
        </div>
      </footer>
      <LiveVoiceModal
        isOpen={showLiveVoiceModal}
        onClose={() => setShowLiveVoiceModal(false)}
        uiTheme={uiTheme}
      />
    </div>
  );
}
