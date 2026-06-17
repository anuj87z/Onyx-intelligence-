import React, { useState } from "react";
import { 
  MessageSquare, 
  Plus, 
  Trash2, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  Sparkles, 
  User, 
  Globe, 
  PenTool, 
  Check, 
  Image as ImageIcon,
  Sliders,
  Palette,
  Zap,
  FolderOpen
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ChatSession } from "../types";
import { themes } from "../lib/theme";

interface SidebarProps {
  sessions: ChatSession[];
  activeChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: string) => void;
  onRenameChat: (chatId: string, title: string) => void;
  onMoveToFolder: (chatId: string, folder: string) => void;
  user: any;
  onSignOut: () => void;
  searchGrounding: boolean;
  setSearchGrounding: (val: boolean) => void;
  highThinking: boolean;
  setHighThinking: (val: boolean) => void;
  onChangeModel: (chatId: string, model: string) => void;
  uiTheme: "cyan" | "purple" | "emerald" | "rose";
  onyxTone: "balanced" | "blunt" | "polite" | "savage";
  onOpenSettings: () => void;
  onOpenSubscription: () => void;
  subscriptionTier: string;
  isOpen: boolean;
  setIsOpen: (o: boolean) => void;
}

export default function Sidebar({
  sessions,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onRenameChat,
  onMoveToFolder,
  user,
  onSignOut,
  searchGrounding,
  setSearchGrounding,
  highThinking,
  setHighThinking,
  onChangeModel,
  uiTheme,
  onyxTone,
  onOpenSettings,
  onOpenSubscription,
  subscriptionTier,
  isOpen,
  setIsOpen
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [folderEditId, setFolderEditId] = useState<string | null>(null);
  const [editFolder, setEditFolder] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  const startRename = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(session.chatId);
    setEditTitle(session.title);
    setFolderEditId(null);
  };

  const saveRename = (chatId: string) => {
    if (editTitle.trim()) {
      onRenameChat(chatId, editTitle.trim());
    }
    setEditingId(null);
  };

  const startMoveFolder = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setFolderEditId(session.chatId);
    setEditFolder(session.folder || "Uncategorized");
    setEditingId(null);
  };

  const saveFolder = (chatId: string) => {
    if (editFolder.trim() || editFolder === "") {
      onMoveToFolder(chatId, editFolder.trim() || "Uncategorized");
    }
    setFolderEditId(null);
  };

  const handleKeyPress = (e: React.KeyboardEvent, chatId: string, isFolder = false) => {
    if (e.key === "Enter") {
      isFolder ? saveFolder(chatId) : saveRename(chatId);
    } else if (e.key === "Escape") {
      isFolder ? setFolderEditId(null) : setEditingId(null);
    }
  };

  // Group sessions by folder
  const groupedSessions = sessions.reduce((acc, session) => {
    const f = session.folder || "Uncategorized";
    if (!acc[f]) acc[f] = [];
    acc[f].push(session);
    return acc;
  }, {} as Record<string, typeof sessions>);

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/70 z-30 md:hidden backdrop-blur-sm" 
            onClick={() => setIsOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar Main Frame */}
      <div
        id="sidebar-main-panel"
        className={`fixed md:sticky top-0 left-0 h-full z-40 flex flex-col glass-panel overflow-hidden transition-all duration-300 ${
          isOpen ? "w-[280px] sm:w-80 translate-x-0" : "w-0 md:w-20 -translate-x-full md:translate-x-0"
        } select-none border-r border-zinc-800/80 flex-shrink-0 bg-zinc-950/95 md:bg-zinc-950`}
      >
        {/* Sidebar Header / Brand Logo */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-zinc-800/60">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br from-${uiTheme === 'cyan' ? 'cyan' : uiTheme === 'purple' ? 'purple' : uiTheme === 'emerald' ? 'emerald' : 'rose'}-500 to-${uiTheme === 'cyan' ? 'blue' : uiTheme === 'purple' ? 'indigo' : uiTheme === 'emerald' ? 'teal' : 'pink'}-600 flex items-center justify-center ${themes[uiTheme].btnGlow}`}>
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className={`font-display font-bold tracking-wider text-xl text-white transition-opacity duration-200 ${
              !isOpen && "opacity-0"
            }`}>
              ONYX <span className={themes[uiTheme].text}>AI</span>
            </span>
          </div>

          <button
            id="sidebar-toggle-desktop"
            onClick={() => setIsOpen(!isOpen)}
            className="hidden md:block text-zinc-500 hover:text-zinc-300 transition-colors"
            title={isOpen ? "Collapse Sidebar" : "Expand Sidebar"}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Create New Session Action */}
        <div className="p-4">
          <button
            id="btn-new-chat"
            onClick={onNewChat}
            className={`w-full h-11 flex items-center justify-center gap-2 rounded-lg font-medium text-xs tracking-wider uppercase text-white bg-gradient-to-r ${themes[uiTheme].gradientFromTo} border border-zinc-800/40 hover:border-zinc-500/60 transition-all duration-200 shadow-md group`}
          >
            <Plus className={`w-4 h-4 flex-shrink-0 ${themes[uiTheme].text} group-hover:scale-110 transition-transform`} />
            <span className={`${!isOpen ? "hidden" : "block"}`}>New Chat</span>
          </button>
        </div>

        {/* Threads List Scroll Frame */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
          {sessions.length === 0 ? (
            <div className="text-xs text-zinc-500 text-center py-8">
              {isOpen ? "No chat history yet." : "—"}
            </div>
          ) : (
            Object.entries(groupedSessions).map(([folderName, folderSessions]) => (
              <div key={folderName} className="space-y-1">
                {isOpen ? (
                  <div className="flex items-center gap-1.5 px-3 py-1 mb-1 text-[10px] font-bold tracking-widest text-zinc-500 uppercase">
                    <FolderOpen className="w-3 h-3" />
                    <span className="truncate">{folderName}</span>
                  </div>
                ) : (
                  <div className="text-[10px] font-bold tracking-widest text-zinc-600 px-3 uppercase mb-2 text-center">
                    •
                  </div>
                )}
                
                {folderSessions.map((session) => (
                  <div
                    key={session.chatId}
                    onClick={() => onSelectChat(session.chatId)}
                    className={`group relative flex flex-col justify-center rounded-lg px-3 py-2.5 text-xs font-medium cursor-pointer transition-all duration-150 ${
                      activeChatId === session.chatId
                        ? `bg-zinc-900/80 border border-zinc-800 text-zinc-100 ${themes[uiTheme].glow}`
                        : "text-zinc-400 hover:bg-zinc-905 hover:text-zinc-200 border border-transparent"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <MessageSquare className={`w-4 h-4 flex-shrink-0 ${
                          activeChatId === session.chatId ? "text-cyan-400" : "text-zinc-500"
                        }`} />
                        {editingId === session.chatId ? (
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onBlur={() => saveRename(session.chatId)}
                            onKeyDown={(e) => handleKeyPress(e, session.chatId)}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full bg-zinc-950 text-white px-1.5 py-0.5 rounded border border-cyan-500 outline-none text-xs"
                            autoFocus
                          />
                        ) : (
                          <span className={`${isOpen ? 'truncate pr-2 font-sans' : 'hidden'}`}>
                            {session.title || "Untitled Intelligence"}
                          </span>
                        )}
                      </div>

                      {/* Inline Actions (Rename, Folder, Delete) */}
                      {isOpen && editingId !== session.chatId && folderEditId !== session.chatId && (
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => startRename(session, e)}
                            className="p-1 hover:text-cyan-400 text-zinc-500"
                            title="Rename Chat"
                          >
                            <PenTool className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => startMoveFolder(session, e)}
                            className="p-1 hover:text-purple-400 text-zinc-500"
                            title="Change Folder"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteChat(session.chatId);
                            }}
                            className="p-1 hover:text-red-400 text-zinc-500"
                            title="Delete Chat"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    
                    {/* Folder Edit Mode */}
                    {isOpen && folderEditId === session.chatId && (
                      <div className="mt-2 pl-6 pr-1">
                        <input
                          type="text"
                          value={editFolder}
                          onChange={(e) => setEditFolder(e.target.value)}
                          onBlur={() => saveFolder(session.chatId)}
                          onKeyDown={(e) => handleKeyPress(e, session.chatId, true)}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full bg-zinc-950 text-white px-1.5 py-0.5 rounded border border-purple-500 outline-none text-xs"
                          placeholder="Folder name..."
                          autoFocus
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        {/* Global toggles inside Sidebar */}
        <div className="p-4 border-t border-zinc-805 space-y-3">
          <AnimatePresence>
            {showSettings && isOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="p-3 bg-zinc-900 border border-zinc-800 rounded-lg space-y-3 mb-2"
              >
                <div className="text-xs font-semibold text-white tracking-wide flex items-center gap-1.5 border-b border-zinc-800 pb-2 mb-2">
                  <Settings className="w-3.5 h-3.5 text-zinc-400" />
                  Onyx Parameters
                </div>

                {/* Matrix Settings Trigger */}
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className={`w-full flex items-center justify-center gap-2 py-2 px-3 bg-zinc-950 border border-zinc-800 hover:bg-zinc-900 rounded-lg text-[10px] font-bold ${themes[uiTheme].text} transition-all duration-150 cursor-pointer mb-2`}
                >
                  <Sliders className="w-3 h-3" />
                  Configure Core Matrix
                </button>

                {/* Google Search Grounding toggle */}
                <label className="flex items-center justify-between cursor-pointer py-1">
                  <div className="flex items-center gap-2">
                    <Globe className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} />
                    <span className="text-[11px] text-zinc-300">Search Grounding</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={searchGrounding}
                    onChange={(e) => setSearchGrounding(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className={`w-7 h-4 bg-zinc-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:${themes[uiTheme].bg} relative`}></div>
                </label>

                {/* High Thinking Level toggle */}
                <label className="flex items-center justify-between cursor-pointer py-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} />
                    <div className="flex flex-col">
                      <span className="text-[11px] text-zinc-300 leading-none">Pro Context Override</span>
                      <span className="text-[9px] text-zinc-500 leading-none mt-0.5">Forces 3.1 Pro Mode</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={highThinking}
                    onChange={(e) => setHighThinking(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className={`w-7 h-4 bg-zinc-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:${themes[uiTheme].bg} relative`}></div>
                </label>

                {/* Model Selector! */}
                {activeChatId && !highThinking && (
                  <div className="pt-2 border-t border-zinc-800">
                    <label className="text-[9px] uppercase font-bold tracking-wider text-zinc-500 block mb-1">
                      Session Model Selection
                    </label>
                    <select
                      value={sessions.find(s => s.chatId === activeChatId)?.model || 'gemini-3.1-flash-lite'}
                      onChange={(e) => onChangeModel(activeChatId, e.target.value)}
                      className={`w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-[10px] text-zinc-300 outline-none focus:${themes[uiTheme].borderClass} transition-colors cursor-pointer`}
                    >
                      <option value="gemini-3.1-flash-lite">Onyx Flash (Fast)</option>
                      <option value="gemini-3.1-flash-lite">Onyx Lite (Super Fast)</option>
                      <option value="gemini-3.1-pro-preview">Onyx Pro (Advanced)</option>
                    </select>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Settings toggler */}
          <button
            id="btn-settings-toggle"
            onClick={() => setShowSettings(!showSettings)}
            className="w-full flex items-center gap-3 text-zinc-400 hover:text-white text-xs px-2 py-1.5 rounded hover:bg-zinc-900/60 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-zinc-500 flex-shrink-0" />
            <span className={`${!isOpen ? "hidden" : "block"}`}>
              {showSettings ? "Hide Options" : "Onyx Settings"}
            </span>
          </button>

          {/* Core Plan Toggle */}
          <button
            onClick={onOpenSubscription}
            className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded hover:bg-zinc-900/60 transition-colors cursor-pointer border ${subscriptionTier === 'none' ? 'border-zinc-800' : `${themes[uiTheme].borderClass} ${themes[uiTheme].lightBg}`}`}
          >
            <div className="flex items-center gap-3">
              <Zap className={`w-4 h-4 flex-shrink-0 ${subscriptionTier !== 'none' ? themes[uiTheme].text : 'text-zinc-500'}`} />
              <span className={`text-[11px] font-bold ${!isOpen ? "hidden" : "block"} ${subscriptionTier !== 'none' ? themes[uiTheme].text : 'text-zinc-400 uppercase tracking-widest'}`}>
                {subscriptionTier === 'none' ? 'Upgrade Plan' : subscriptionTier === 'super' ? 'Super Plan' : subscriptionTier === 'premium' ? 'Premium Plan' : 'Elite Plan'}
              </span>
            </div>
          </button>

          {/* User authentication footer section */}
          {user ? (
            <div className="flex items-center justify-between border-t border-zinc-805 pt-3.5 mt-2 overflow-hidden">
              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full border border-zinc-700 flex-shrink-0"
                  />
                ) : (
                  <div className={`w-7 h-7 rounded-full ${themes[uiTheme].lightBg} flex items-center justify-center ${themes[uiTheme].text} border ${themes[uiTheme].borderClass} text-xs font-bold leading-none`}>
                    {user.email?.[0]?.toUpperCase()}
                  </div>
                )}
                <div className={`min-w-0 flex flex-col ${!isOpen ? "hidden" : "flex"}`}>
                  <span className="text-[11px] text-zinc-150 font-semibold truncate leading-none">
                    {user.displayName || "Elite User"}
                  </span>
                  <span className="text-[9px] text-zinc-500 truncate mt-0.5 leading-none">
                    {user.email}
                  </span>
                </div>
              </div>

              <button
                id="btn-auth-logout"
                onClick={onSignOut}
                className="p-1.5 hover:bg-red-950/30 hover:text-red-400 text-zinc-500 rounded transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="text-[10px] text-zinc-500 text-center py-2 border-t border-zinc-800">
              Not authenticated
            </div>
          )}
        </div>
      </div>
    </>
  );
}
