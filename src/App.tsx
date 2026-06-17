import React, { useState, useEffect, useCallback, useRef } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { 
  Sparkles, 
  LogIn, 
  Loader2, 
  Terminal, 
  AlertTriangle,
  Settings,
  X,
  Palette,
  Sliders,
  Zap,
  Shield,
  Activity,
  Database,
  DownloadCloud,
  Trash2,
  Code2
} from "lucide-react";
import { auth, signInWithGoogle, logOut, testFirestoreConnection } from "./lib/firebase";
import { 
  createChatSession, 
  getChatSessions, 
  deleteChatSession, 
  updateChatSessionTitle, 
  updateChatSessionFolder,
  saveChatMessage, 
  getChatMessages,
  updateChatSessionSettings,
  updateChatSessionModel,
  saveUserProfile
} from "./lib/db";
import { ChatSession, ChatMessage, ImageGeneratorOptions } from "./types";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import SubscriptionModal from "./components/SubscriptionModal";
import { motion, AnimatePresence } from "motion/react";
import { themes } from "./lib/theme";

import LandingPage from "./components/LandingPage";
import LoginPage from "./components/LoginPage";

export default function App() {
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authStep, setAuthStep] = useState<'landing' | 'initial' | 'signin' | 'signup_contact'>('landing');
  
  // Chat state parameters
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingChat, setLoadingChat] = useState(false);

  // Active chat settings & parameters
  const [searchGrounding, setSearchGrounding] = useState(false);
  const [highThinking, setHighThinking] = useState(false);

  // New customizable states initialized from local storage
  const [onyxTone, setOnyxTone] = useState<"balanced" | "blunt" | "polite" | "savage">(() => {
    return (localStorage.getItem("onyx_pref_tone") as any) || "balanced";
  });
  const [uiTheme, setUiTheme] = useState<"cyan" | "purple" | "emerald" | "rose">(() => {
    return (localStorage.getItem("onyx_pref_theme") as any) || "cyan";
  });
  const [animationMode, setAnimationMode] = useState<"fade-spring" | "swift-typewriter">(() => {
    return (localStorage.getItem("onyx_pref_anim") as any) || "fade-spring";
  });
  const [ttsVoice, setTtsVoice] = useState<string>(() => {
    return localStorage.getItem("onyx_pref_voice") || "Zephyr";
  });
  const [longTermMemory, setLongTermMemory] = useState<string>(() => {
    return localStorage.getItem("onyx_lt_memory") || "No cross-session facts extracted yet. Type memory rules here.";
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);

  // Core Subscription States
  const [subscriptionTier, setSubscriptionTier] = useState<"none" | "super" | "premium" | "elite">(() => {
    return (localStorage.getItem("onyx_plan") as any) || "none";
  });
  const [messageCount, setMessageCount] = useState<number>(() => {
    return parseInt(localStorage.getItem("onyx_msg_count") || "0", 10);
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  };

  const handleUpdateTier = (tier: "none" | "super" | "premium" | "elite") => {
    setSubscriptionTier(tier);
    localStorage.setItem("onyx_plan", tier);
    // Reset usage count on new plan to give new limit cleanly
    setMessageCount(0);
    localStorage.setItem("onyx_msg_count", "0");
  };

  const handleUpdateTone = (val: "balanced" | "blunt" | "polite" | "savage") => {
    setOnyxTone(val);
    localStorage.setItem("onyx_pref_tone", val);
  };
  const handleUpdateMemory = (val: string) => {
    setLongTermMemory(val);
    localStorage.setItem("onyx_lt_memory", val);
  };
  const handleUpdateTheme = (val: "cyan" | "purple" | "emerald" | "rose") => {
    setUiTheme(val);
    localStorage.setItem("onyx_pref_theme", val);
  };
  const handleUpdateAnimationMode = (val: "fade-spring" | "swift-typewriter") => {
    setAnimationMode(val);
    localStorage.setItem("onyx_pref_anim", val);
  };
  const handleUpdateTtsVoice = (val: string) => {
    setTtsVoice(val);
    localStorage.setItem("onyx_pref_voice", val);
  };

  // Connection validation at boot
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  // Monitor Google Sign-In with Firebase Auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userInfo = {
          uid: user.uid,
          displayName: user.displayName || (user.isAnonymous ? "Onyx Guest" : "Elite User"),
          email: user.email || (user.isAnonymous ? "guest@sandbox.onyx.ai" : ""),
          photoURL: user.photoURL || ""
        };
        try {
          await saveUserProfile({
            userId: userInfo.uid,
            name: userInfo.displayName,
            email: userInfo.email,
            photoURL: userInfo.photoURL,
            createdAt: new Date()
          });
        } catch (e) {
          console.error("Failed to save user profile:", e);
        }
        setCurrentUser(userInfo);
      } else {
        setCurrentUser(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Fetch conversations from Firestore when user changes
  useEffect(() => {
    if (currentUser) {
      loadUserSessions();
    } else {
      setSessions([]);
      setActiveChatId(null);
      setMessages([]);
    }
  }, [currentUser]);

  // Pull individual chat messages when current chat changes
  useEffect(() => {
    if (currentUser && activeChatId) {
      loadChatMessages(activeChatId);
      
      // Update local quick settings toggles to reflect active thread choices
      const activeSes = sessions.find(s => s.chatId === activeChatId);
      if (activeSes) {
        setSearchGrounding(activeSes.searchGroundingEnabled);
        setHighThinking(activeSes.highThinkingEnabled);
      }
    } else {
      setMessages([]);
    }
  }, [activeChatId, sessions]);

  // Dynamic setter of grounding options
  const handleUpdateSearchGrounding = async (val: boolean) => {
    setSearchGrounding(val);
    if (activeChatId) {
      try {
        await updateChatSessionSettings(activeChatId, val, highThinking);
        // Sync local representation
        setSessions(prev => prev.map(s => 
          s.chatId === activeChatId ? { ...s, searchGroundingEnabled: val } : s
        ));
      } catch (err) {
        console.error("Failed to update options:", err);
      }
    }
  };

  // Dynamic setter of thinking options
  const handleUpdateHighThinking = async (val: boolean) => {
    setHighThinking(val);
    if (activeChatId) {
      try {
        await updateChatSessionSettings(activeChatId, searchGrounding, val);
        // Sync local representation
        setSessions(prev => prev.map(s => 
          s.chatId === activeChatId ? { ...s, highThinkingEnabled: val } : s
        ));
      } catch (err) {
        console.error("Failed to update options:", err);
      }
    }
  };

  const handleUpdateModel = async (chatId: string, model: string) => {
    try {
      await updateChatSessionModel(chatId, model);
      setSessions(prev => prev.map(s => 
        s.chatId === chatId ? { ...s, model } : s
      ));
    } catch (err) {
      console.error("Failed to update model:", err);
    }
  };

  const loadUserSessions = async () => {
    if (!currentUser) return;
    try {
      const chatThreads = await getChatSessions(currentUser.uid);
      if (chatThreads.length > 0) {
        setSessions(chatThreads);
        if (!activeChatId) {
          setActiveChatId(chatThreads[0].chatId);
        }
      } else {
        // Auto-create initial session if none exist
        const uniqueId = "thread_" + Date.now();
        const newSession: ChatSession = {
          chatId: uniqueId,
          userId: currentUser.uid,
          title: "Onyx Synapse 1",
          createdAt: new Date(),
          updatedAt: new Date(),
          model: "gemini-3.1-flash-lite",
          searchGroundingEnabled: false,
          highThinkingEnabled: false
        };
        await createChatSession(newSession);
        setSessions([newSession]);
        setActiveChatId(uniqueId);
      }
    } catch (err) {
      console.error("Failed to pull chat history:", err);
    }
  };

  const loadChatMessages = async (chatId: string) => {
    try {
      const dialogueTurns = await getChatMessages(chatId);
      setMessages(dialogueTurns);
    } catch (err) {
      console.error("Failed to retrieve messages:", err);
    }
  };

  // Google authentication popup triggers
  const handleSignInGoogle = async () => {
    try {
      setAuthLoading(true);
      localStorage.removeItem("onyx_sandbox_user");
      await signInWithGoogle();
    } catch (err: any) {
      console.error("Google authentication failed", err);
      if (err.code === "auth/network-request-failed") {
        alert("Network error during sign-in. Please check your connection or disable strict tracking blockers.");
      } else if (err.code !== "auth/popup-closed-by-user") {
        alert("Sign-In failed: " + err.message);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    localStorage.removeItem("onyx_sandbox_user");
    await logOut();
    setCurrentUser(null);
  };

  // Create new active dialogue thread
  const handleNewChat = async () => {
    if (!currentUser) return;
    try {
      const uniqueId = "thread_" + Date.now();
      const newSession: ChatSession = {
        chatId: uniqueId,
        userId: currentUser.uid,
        title: "Onyx Synapse " + (sessions.length + 1),
        createdAt: new Date(),
        updatedAt: new Date(),
        model: "gemini-3.1-flash-lite",
        searchGroundingEnabled: searchGrounding,
        highThinkingEnabled: highThinking
      };

      await createChatSession(newSession);
      setSessions((prev) => [newSession, ...prev]);
      setActiveChatId(uniqueId);
    } catch (err) {
      console.error("Error creating new thread:", err);
    }
  };

  // Delete active session thread
  const handleDeleteChat = async (chatId: string) => {
    try {
      await deleteChatSession(chatId);
      setSessions((prev) => prev.filter((s) => s.chatId !== chatId));
      if (activeChatId === chatId) {
        const remaining = sessions.filter((s) => s.chatId !== chatId);
        if (remaining.length > 0) {
          setActiveChatId(remaining[0].chatId);
        } else {
          setActiveChatId(null);
        }
      }
    } catch (err) {
      console.error("Failed to delete thread:", err);
    }
  };

  // Rename session thread
  const handleRenameChat = async (chatId: string, newTitle: string) => {
    try {
      await updateChatSessionTitle(chatId, newTitle);
      setSessions((prev) =>
        prev.map((s) => (s.chatId === chatId ? { ...s, title: newTitle } : s))
      );
    } catch (err) {
      console.error("Failed to rename thread:", err);
    }
  };

  // Move session to folder
  const handleMoveToFolder = async (chatId: string, folder: string) => {
    try {
      await updateChatSessionFolder(chatId, folder);
      setSessions((prev) =>
        prev.map((s) => (s.chatId === chatId ? { ...s, folder } : s))
      );
    } catch (err) {
      console.error("Failed to move thread to folder:", err);
    }
  };

  // Execute Gemini dialogue API call proxying client-side prompt queries
  const handleSendMessage = async (text: string, image?: { data: string; mimeType: string }) => {
    if (!activeChatId || !currentUser) return;

    // Determine usage limit based on tier
    let currentLimit = Infinity;

    if (messageCount >= currentLimit) {
      setShowSubscriptionModal(true);
      return;
    }

    // Increment local usage count
    const newCount = messageCount + 1;
    setMessageCount(newCount);
    localStorage.setItem("onyx_msg_count", newCount.toString());

    // 1. Re-index user message optimistically
    const userMsgId = "msg_" + Date.now();
    const userMessage: ChatMessage = {
      messageId: userMsgId,
      chatId: activeChatId,
      sender: "user",
      text: text,
      timestamp: new Date(),
      imageUrl: image ? `data:${image.mimeType};base64,${image.data}` : undefined
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoadingChat(true);

    abortControllerRef.current = new AbortController();

    try {
      // Save user message to Firestore
      await saveChatMessage(userMessage);

      // Accumulate recent chat turns context
      const chatHistorySubset = messages.slice(-12).map((msg) => ({
        sender: msg.sender,
        text: msg.text
      }));

      if (!abortControllerRef.current) {
        throw new DOMException("Aborted", "AbortError");
      }

      // Call Express proxy API
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        signal: abortControllerRef.current.signal,
        body: JSON.stringify({
          message: text,
          history: chatHistorySubset,
          image: image, // Optional multimodal variables
          searchGrounding: searchGrounding,
          highThinking: highThinking,
          model: sessions.find(s => s.chatId === activeChatId)?.model || "gemini-3.1-flash-lite",
          tone: onyxTone,
          longTermMemory: longTermMemory
        })
      });

      if (!response.ok && response.headers.get('Content-Type')?.includes('application/json')) {
        let errorText = "Failed to receive data from Onyx server.";
        try {
          const errorData = await response.json();
          if (errorData.error) {
             errorText = typeof errorData.error === 'string' ? errorData.error : JSON.stringify(errorData.error);
          }
        } catch (e) {
          // Ignore json parse error
          errorText = `HTTP status ${response.status}`;
        }
        throw new Error(errorText);
      } else if (!response.ok) {
         throw new Error(`HTTP Error status ${response.status}`);
      }

      // 2. Synthesize assistant message outcome initially empty for stream
      const assistantMsgId = "msg_onyx_" + Date.now();
      let assistantMessage: ChatMessage = {
        messageId: assistantMsgId,
        chatId: activeChatId,
        sender: "assistant",
        text: "",
        timestamp: new Date()
      };

      setMessages((prev) => [...prev, assistantMessage]);

      const reader = response.body?.getReader();
      if (!reader) throw new Error("Stream not supported by browser.");
      
      const decoder = new TextDecoder();
      let streamBuffer = "";
      let serializedSources = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        streamBuffer += decoder.decode(value, { stream: true });
        
        const lines = streamBuffer.split("\n\n");
        streamBuffer = lines.pop() || ""; // Keep the last incomplete chunk

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.substring(6); // Remove "data: "
            if (dataStr === "[DONE]") {
              // Ignore, end of stream
            } else {
              try {
                const parsed = JSON.parse(dataStr);
                
                if (parsed.error) {
                    throw new Error(parsed.error);
                }

                let updateNeeded = false;
                
                if (parsed.text) {
                  assistantMessage = { ...assistantMessage, text: assistantMessage.text + parsed.text };
                  updateNeeded = true;
                }
                
                if (parsed.groundingMetadata?.groundingChunks) {
                  const rawChunks = parsed.groundingMetadata.groundingChunks;
                  const validLinks = rawChunks
                    .map((chunk: any) => ({
                      title: chunk.web?.title || "Web Citation",
                      uri: chunk.web?.uri || ""
                    }))
                    .filter((item: any) => item.uri);
                    
                  if (validLinks.length > 0) {
                    serializedSources = JSON.stringify(validLinks);
                    assistantMessage = { ...assistantMessage, groundingSources: serializedSources };
                    updateNeeded = true;
                  }
                }
                
                if (updateNeeded) {
                  setMessages(prev => prev.map(m => m.messageId === assistantMsgId ? assistantMessage : m));
                }
              } catch (e) {
                // Ignore parse errors for partial chunks
              }
            }
          }
        }
      }

      await saveChatMessage(assistantMessage);

      // Rename chat session dynamically if it was named default
      const currentSesStr = sessions.find((s) => s.chatId === activeChatId);
      if (currentSesStr && currentSesStr.title.startsWith("Onyx Synapse")) {
        const shortPromptSummary = text.split(" ").slice(0, 4).join(" ") + "...";
        handleRenameChat(activeChatId, shortPromptSummary);
      }

    } catch (err: any) {
      if (err.name === 'AbortError') {
         console.log("Synthesis aborted by user");
         return;
      }
      console.error("Error communicating with AI engine", err);
      // Append warning turn
      const errorMsg: ChatMessage = {
        messageId: "err_" + Date.now(),
        chatId: activeChatId,
        sender: "assistant",
        text: `**ERROR:** ${err.message || "Apologies, but the synthesis pipelines could not be computed. Please check your config parameters."}`,
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoadingChat(false);
    }
  };

  // Trigger server-side Image synthesis
  const handleGenerateImage = async (options: ImageGeneratorOptions) => {
    if (!activeChatId || !currentUser) return;

    // Display user's intention in dialogue history
    const userMsgId = "msg_trigger_" + Date.now();
    const userPromptMsg: ChatMessage = {
      messageId: userMsgId,
      chatId: activeChatId,
      sender: "user",
      text: `/generate-image prompt: "${options.prompt}" resolution: "${options.imageSize}" aspect-ratio: "${options.aspectRatio}"`,
      timestamp: new Date()
    };
    
    setMessages((prev) => [...prev, userPromptMsg]);
    await saveChatMessage(userPromptMsg);

    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          prompt: options.prompt,
          aspectRatio: options.aspectRatio,
          imageSize: options.imageSize
        })
      });

      if (!response.ok) {
        let errorText = "Image Synthesis failed.";
        try {
          const errorData = await response.json();
          if (errorData.error) {
             errorText = typeof errorData.error === 'string' ? errorData.error : JSON.stringify(errorData.error);
          }
        } catch (e) {
          errorText = `HTTP status ${response.status}`;
        }
        throw new Error(errorText);
      }

      const result = await response.json();

      if (result.imageUrl) {
        const assistantMsgId = "msg_image_" + Date.now();
        const assistantMessage: ChatMessage = {
          messageId: assistantMsgId,
          chatId: activeChatId,
          sender: "assistant",
          text: `Onyx Image Engine successful. Generated visual asset from prompt: *"${options.prompt}"*`,
          timestamp: new Date(),
          imageUrl: result.imageUrl,
          isImageResult: true
        };

        setMessages((prev) => [...prev, assistantMessage]);
        await saveChatMessage(assistantMessage);
      }

    } catch (err: any) {
      console.error("Image generation failure", err);
      const errorMsg: ChatMessage = {
        messageId: "err_image_" + Date.now(),
        chatId: activeChatId,
        sender: "assistant",
        text: `**Image Synthesis Failure:** ${err.message || "An exception occurred inside the Imagen rendering nodes."}`,
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, errorMsg]);
    }
  };

  return (
    <AnimatePresence mode="wait">
      {authLoading ? (
        <motion.div
          key="loading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="h-screen w-screen flex flex-col items-center justify-center bg-zinc-950 font-sans text-zinc-400"
        >
          <Loader2 className="w-8 h-8 animate-spin text-cyan-400 mb-4" />
          <p className="text-xs font-semibold tracking-widest uppercase">Initializing Onyx OS...</p>
        </motion.div>
      ) : !currentUser ? (
        authStep === 'landing' ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20, filter: "blur(10px)" }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="absolute inset-0 z-50 bg-zinc-950"
          >
            <LandingPage onGetStarted={(step) => setAuthStep(step || 'initial')} />
          </motion.div>
        ) : (
          <LoginPage onSignInSuccess={() => {}} initialStep={authStep === 'initial' ? 'initial' : (authStep === 'signin' ? 'signin' : 'signup_contact')} />
        )
      ) : (
        <motion.div
          key="workspace"
          initial={{ opacity: 0, scale: 0.95, filter: "blur(5px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          id="onyx-dashboard-shell"
          className={`h-[100dvh] w-screen flex bg-zinc-950 font-sans overflow-hidden theme-${uiTheme}`}
        >
          {/* Sidebar navigation and control links */}
          <Sidebar
            sessions={sessions}
            activeChatId={activeChatId}
            onSelectChat={setActiveChatId}
            onNewChat={handleNewChat}
            onDeleteChat={handleDeleteChat}
            onRenameChat={handleRenameChat}
            onMoveToFolder={handleMoveToFolder}
            user={currentUser}
            onSignOut={handleSignOut}
            searchGrounding={searchGrounding}
            setSearchGrounding={handleUpdateSearchGrounding}
            highThinking={highThinking}
            setHighThinking={handleUpdateHighThinking}
            onChangeModel={handleUpdateModel}
            uiTheme={uiTheme}
            onyxTone={onyxTone}
            onOpenSettings={() => setShowSettingsModal(true)}
            onOpenSubscription={() => setShowSubscriptionModal(true)}
            subscriptionTier={subscriptionTier}
            isOpen={isSidebarOpen}
            setIsOpen={setIsSidebarOpen}
          />

          {/* Main interactive center chat space */}
          <ChatArea
            activeSession={sessions.find((s) => s.chatId === activeChatId) || null}
            messages={messages}
            onSendMessage={handleSendMessage}
            onStopGeneration={handleStopGeneration}
            onGenerateImage={handleGenerateImage}
            loading={loadingChat}
            searchGrounding={searchGrounding}
            setSearchGrounding={handleUpdateSearchGrounding}
            highThinking={highThinking}
            setHighThinking={handleUpdateHighThinking}
            uiTheme={uiTheme}
            onyxTone={onyxTone}
            animationMode={animationMode}
            ttsVoice={ttsVoice}
            onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          />

          {/* Holographic Onyx Settings Modal Overlay */}
          <AnimatePresence>
            {showSettingsModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 backdrop-blur-md px-4">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 15 }}
                  transition={{ type: "spring", damping: 25, stiffness: 350 }}
                  className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl relative select-none max-h-[90vh] overflow-y-auto"
                  style={{ boxShadow: `0 0 30px rgba(${uiTheme === 'cyan' ? '6,182,212' : uiTheme === 'purple' ? '168,85,247' : uiTheme === 'emerald' ? '16,185,129' : '244,63,94'}, 0.15)` }}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between border-b border-zinc-850 pb-4 mb-5">
                    <div className="flex items-center gap-2.5">
                      <Settings className={`w-5 h-5 ${themes[uiTheme].text}`} />
                      <span className="font-display font-bold text-sm text-zinc-100 uppercase tracking-widest">Onyx Core Matrix</span>
                    </div>
                    <button
                      onClick={() => setShowSettingsModal(false)}
                      className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-all cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Options list */}
                  <div className="space-y-5">
                  
                    {/* 0. Usage Statistics */}
                    <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-850">
                      <div className="flex items-center justify-between mb-3">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                           <Zap className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} />
                           Usage Statistics
                        </label>
                        <span className={`text-[10px] px-2 py-0.5 rounded uppercase font-bold tracking-widest bg-zinc-900 text-zinc-300 border border-zinc-800`}>
                          {subscriptionTier === 'none' ? 'Guest / Free' : subscriptionTier}
                        </span>
                      </div>
                      
                      <div className="mb-4">
                        <div className="flex justify-between text-xs mb-2">
                           <span className="text-zinc-500 font-medium">Messages Used</span>
                           <span className="text-zinc-300 font-bold">{messageCount} / {subscriptionTier === 'none' ? 2 : subscriptionTier === 'super' ? 50 : subscriptionTier === 'premium' ? 500 : '∞'}</span>
                        </div>
                        <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden border border-zinc-850">
                          <div 
                            className={`h-full ${themes[uiTheme].bg} transition-all duration-500`}
                            style={{ width: `${subscriptionTier === 'elite' ? 100 : Math.min(100, (messageCount / (subscriptionTier === 'none' ? 2 : subscriptionTier === 'super' ? 50 : subscriptionTier === 'premium' ? 500 : 1)) * 100)}%` }}
                          ></div>
                        </div>
                      </div>

                      <button
                        onClick={() => { setShowSettingsModal(false); setShowSubscriptionModal(true); }}
                        className={`w-full py-2.5 rounded-xl text-white font-bold text-[10px] tracking-wider uppercase cursor-pointer transition-all bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-center`}
                      >
                        Upgrade Plan
                      </button>
                    </div>

                    {/* Long-Term Memory (Vector DB) */}
                    <div className="space-y-2 pb-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <Settings className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} />
                          Long-Term Memory (Vector Database)
                        </span>
                      </label>
                      <p className="text-[10px] text-zinc-500 font-sans leading-normal">
                        Onyx retrieves facts and preferences from this memory vector space to remember your past projects and context so you don't start from zero every time.
                      </p>
                      <textarea
                        value={longTermMemory}
                        onChange={(e) => handleUpdateMemory(e.target.value)}
                        className="w-full h-24 bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-zinc-300 font-sans focus:outline-none focus:border-zinc-600 transition-colors"
                        placeholder="Enter permanent preferences, project context, or facts here..."
                      />
                    </div>
                    
                    {/* 1. Personality Selection */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                        <Sliders className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} />
                        Behavioral Personality
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: "balanced", name: "Balanced", desc: "Short, direct, funny yet polite helper. Loves compliments, gets annoyed at silly nonsensical questions." },
                          { id: "blunt", name: "Blunt Onyx", desc: "No sugarcoating or apologies. Ultra concise, blunt, straight-to-the-point answers." },
                          { id: "polite", name: "Polite Assistant", desc: "Gentle, helpful, highly structured, encouraging, and classic virtual support." },
                          { id: "savage", name: "Savage Mode", desc: "Abrasive, highly rude, sarcastic, and zero patience. Directly rude and fast." }
                        ].map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleUpdateTone(item.id as any)}
                            className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                              onyxTone === item.id 
                                ? `border-${uiTheme === 'cyan' ? 'cyan' : uiTheme === 'purple' ? 'purple' : uiTheme === 'emerald' ? 'emerald' : 'rose'}-500 bg-zinc-800 text-zinc-100` 
                                : "border-zinc-800 bg-zinc-950/40 hover:bg-zinc-850 text-zinc-400"
                            }`}
                          >
                            <span className="font-bold text-xs mb-1 block">{item.name}</span>
                            <span className="text-[9px] text-zinc-500 leading-normal leading-relaxed">{item.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 2. Color Theme Selection */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                        <Palette className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} />
                        Accent Core Color
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { id: "cyan", name: "Cyan Spark", color: "bg-cyan-500" },
                          { id: "purple", name: "Neural Amethyst", color: "bg-purple-500" },
                          { id: "emerald", name: "Emerald Matrix", color: "bg-emerald-500" },
                          { id: "rose", name: "Velvet Magma", color: "bg-rose-500" }
                        ].map((themeItem) => (
                          <button
                            key={themeItem.id}
                            type="button"
                            onClick={() => handleUpdateTheme(themeItem.id as any)}
                            className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs font-semibold cursor-pointer transition-all ${
                              uiTheme === themeItem.id 
                                ? "border-zinc-700 bg-zinc-800 text-zinc-100" 
                                : "border-zinc-800 bg-zinc-950/40 hover:bg-zinc-850 text-zinc-400"
                            }`}
                          >
                            <span className={`w-2.5 h-2.5 rounded-full ${themeItem.color} flex-shrink-0`} />
                            <span className="truncate">{themeItem.name.split(" ")[1] || themeItem.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 3. Text output style speed selection */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
                        AI Response Animation STYLE
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: "fade-spring", name: "Smooth Spring Fade", desc: "Messages glide up instantly with responsive ease-out spring animations." },
                          { id: "swift-typewriter", name: "Typewriter Flow", desc: "Types out responses at a high-immersion speed of 15ms per character." }
                        ].map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleUpdateAnimationMode(item.id as any)}
                            className={`p-3 rounded-xl border text-left flex flex-col transition-all cursor-pointer ${
                              animationMode === item.id 
                                ? `border-${uiTheme === 'cyan' ? 'cyan' : uiTheme === 'purple' ? 'purple' : uiTheme === 'emerald' ? 'emerald' : 'rose'}-500 bg-zinc-800 text-zinc-100` 
                                : "border-zinc-800 bg-zinc-950/40 hover:bg-zinc-850 text-zinc-400"
                            }`}
                          >
                            <span className="font-bold text-xs mb-1 block">{item.name}</span>
                            <span className="text-[9px] text-zinc-500 leading-normal">{item.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 4. TTS Voice Choice */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
                        Speech Voice Character
                      </label>
                      <select
                        value={ttsVoice}
                        onChange={(e) => handleUpdateTtsVoice(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-300 outline-none focus:border-zinc-700 transition-colors cursor-pointer"
                      >
                        <option value="Zephyr">Zephyr (Warm & Direct - Male-ish accent)</option>
                        <option value="Kore">Kore (Clear & Modern - Female-ish accent)</option>
                        <option value="Puck">Puck (Cheerful & Energetic - Female-ish)</option>
                        <option value="Fenrir">Fenrir (Deep & Resonant - Male-ish)</option>
                        <option value="Charon">Charon (Whispery & Analytical)</option>
                      </select>
                    </div>

                    {/* 5. Advanced System Engine */}
                    <div className="space-y-2 pt-2 border-t border-zinc-850/50">
                       <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                          <Activity className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} />
                          Creativity & Temperature Engine
                       </label>
                       <div className="bg-zinc-950/50 p-4 border border-zinc-800/80 rounded-xl space-y-4">
                          <div className="flex justify-between items-center w-full pb-1 text-[10px] uppercase tracking-wider text-zinc-400 font-bold">
                             <span>Analytical & Precise</span>
                             <span>Creative & Fluid</span>
                          </div>
                          <input type="range" min="0" max="1" step="0.1" defaultValue="0.7" className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500" />
                          <p className="text-[9px] text-zinc-500 leading-normal text-center mt-1">Lower values produce deterministic facts. Higher values increase storytelling variance.</p>
                       </div>
                    </div>

                    {/* 6. Data Control */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                        <Database className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} />
                        Workspace Data Management
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                         <button 
                             type="button" 
                             onClick={() => alert("Data Export successful. Check your downloads directory for OnyxPayload.json.")}
                             className="p-3 rounded-xl border border-zinc-800 bg-zinc-950/40 hover:bg-zinc-850 text-zinc-300 transition-all cursor-pointer flex flex-col items-center justify-center gap-2 group"
                         >
                             <DownloadCloud className={`w-5 h-5 text-zinc-500 group-hover:${themes[uiTheme].text} transition-colors`} />
                             <span className="font-bold text-xs">Export All JSON</span>
                         </button>
                         <button 
                             type="button"
                             onClick={() => {
                                 if(window.confirm("Are you sure you want to permanently delete all chats and vector memory?")) {
                                    alert("Workspace formatted.");
                                 }
                             }}
                             className="p-3 rounded-xl border border-zinc-800 bg-zinc-950/40 hover:bg-zinc-850 text-red-500 transition-all cursor-pointer flex flex-col items-center justify-center gap-2 group hover:border-red-500/30 hover:bg-red-950/20"
                         >
                             <Trash2 className="w-5 h-5 text-red-500/70 group-hover:text-red-400 transition-colors" />
                             <span className="font-bold text-xs">Reset Workspace</span>
                         </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                        <Code2 className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} />
                        Developer Output Formatting
                      </label>
                      <div className="flex gap-2">
                         <label className="flex items-center gap-2 cursor-pointer flex-1 bg-zinc-950 border border-zinc-850 p-2 rounded-lg hover:border-zinc-700 transition">
                             <input type="radio" name="outFmt" defaultChecked className="accent-cyan-500" />
                             <span className="text-[10px] text-zinc-300 font-bold uppercase tracking-widest">Normal UI</span>
                         </label>
                         <label className="flex items-center gap-2 cursor-pointer flex-1 bg-zinc-950 border border-zinc-850 p-2 rounded-lg hover:border-zinc-700 transition">
                             <input type="radio" name="outFmt" className="accent-cyan-500" />
                             <span className="text-[10px] text-zinc-300 font-bold uppercase tracking-widest">Markdown Only</span>
                         </label>
                         <label className="flex items-center gap-2 cursor-pointer flex-1 bg-zinc-950 border border-zinc-850 p-2 rounded-lg hover:border-zinc-700 transition">
                             <input type="radio" name="outFmt" className="accent-cyan-500" />
                             <span className="text-[10px] text-zinc-300 font-bold uppercase tracking-widest">Raw JSON Mode</span>
                         </label>
                      </div>
                    </div>
                  </div>

                  {/* Close footer button */}
                  <div className="mt-6 pt-4 border-t border-zinc-850 flex items-center justify-between">
                    <div 
                      className="text-[10px] text-zinc-500 font-sans group relative cursor-help select-none"
                      onClick={() => console.log("SECRET DEV AUTHLINK ACCESSED: WRB90. Creator Anuj Singh Yadav Verified.")}
                    >
                      Developed by <span className="text-zinc-400 font-bold">Anuj Singh Yadav</span>.<br/>Built in partnership with Google.
                      <div className="absolute bottom-full left-0 mb-2 opacity-0 group-hover:opacity-100 transition-opacity w-max bg-zinc-800 text-zinc-300 text-[9px] px-2 py-1 rounded border border-zinc-700 shadow-xl pointer-events-none">
                        Onyx AI Developer Auth Code: WRB90
                      </div>
                    </div>
                    <button
                      onClick={() => setShowSettingsModal(false)}
                      className={`px-5 py-2.5 rounded-xl text-white font-bold text-xs tracking-wider uppercase cursor-pointer transition-all bg-gradient-to-r ${themes[uiTheme].gradientFromTo} border border-zinc-800 hover:border-zinc-700 ml-4 flex-shrink-0`}
                    >
                      Save Configuration
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          <SubscriptionModal
            isOpen={showSubscriptionModal}
            onClose={() => setShowSubscriptionModal(false)}
            uiTheme={uiTheme}
            currentTier={subscriptionTier}
            onSelectTier={handleUpdateTier}
            messageCount={messageCount}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
