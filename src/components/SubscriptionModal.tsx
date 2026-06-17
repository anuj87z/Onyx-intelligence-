import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Check, Zap, Star, Crown, Loader2 } from "lucide-react";
import { themes } from "../lib/theme";

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  uiTheme: "cyan" | "purple" | "emerald" | "rose";
  currentTier: "none" | "super" | "premium" | "elite";
  onSelectTier: (tier: "none" | "super" | "premium" | "elite") => void;
  messageCount: number;
}

export default function SubscriptionModal({
  isOpen,
  onClose,
  uiTheme,
  currentTier,
  onSelectTier,
  messageCount
}: SubscriptionModalProps) {
  const [processingTier, setProcessingTier] = useState<"none" | "super" | "premium" | "elite" | null>(null);

  const handleSelectTier = (tier: "none" | "super" | "premium" | "elite") => {
    setProcessingTier(tier);
  };

  const confirmUpiPayment = () => {
    // Simulate verification
    setTimeout(() => {
      if (processingTier) {
        onSelectTier(processingTier);
      }
      setProcessingTier(null);
      onClose();
    }, 1500);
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
          className="w-full max-w-4xl bg-zinc-900 border border-zinc-800 rounded-3xl p-6 md:p-8 shadow-2xl relative select-none max-h-[95vh] overflow-y-auto"
          style={{ boxShadow: `0 0 40px rgba(${uiTheme === 'cyan' ? '6,182,212' : uiTheme === 'purple' ? '168,85,247' : uiTheme === 'emerald' ? '16,185,129' : '244,63,94'}, 0.15)` }}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-display font-bold text-white mb-2 tracking-tight">
                Upgrade <span className={themes[uiTheme].text}>Onyx Matrix</span>
              </h2>
              <p className="text-sm text-zinc-400">
                {currentTier === "none" && messageCount >= 3 
                  ? "You have reached the free network limits. Upgrade to continue." 
                  : "Elevate your core compute processing tiers."}
              </p>
            </div>
            {!processingTier && (
              <button
                onClick={onClose}
                className="p-2 hover:bg-zinc-800 rounded-xl text-zinc-400 hover:text-white transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {processingTier ? (
            <div className="flex flex-col items-center justify-center py-10 px-8 text-center max-w-md mx-auto">
              <div className={`w-16 h-16 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-center mb-6`}>
                <Zap className={`w-8 h-8 ${themes[uiTheme].text}`} />
              </div>
              <h3 className="text-xl font-bold text-white mb-2 tracking-wide">Manual UPI Payment Required</h3>
              <p className="text-zinc-400 text-sm mb-6">
                To upgrade to the <strong>{processingTier.toUpperCase()}</strong> tier, please transfer the exact amount using your UPI app (GPay, PhonePe, Paytm).
              </p>
              
              <div className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-4 mb-6 relative group text-left">
                <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">Official UPI ID</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-lg font-mono text-cyan-400 font-bold select-all">8269206563@ibl</span>
                  <button 
                    onClick={() => navigator.clipboard.writeText("8269206563@ibl")}
                    className="text-xs text-zinc-500 hover:text-white bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded cursor-pointer transition-colors"
                  >
                    Copy
                  </button>
                </div>
              </div>
              
              <div className="w-full flex gap-3 mb-2">
                <button 
                  onClick={() => setProcessingTier(null)}
                  className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-sm font-bold uppercase tracking-wider transition-colors"
                >
                  Go Back
                </button>
                <button 
                  onClick={confirmUpiPayment}
                  className={`flex-1 py-3 bg-gradient-to-r ${themes[uiTheme].gradientFromTo} text-white rounded-xl text-sm font-bold uppercase tracking-wider hover:brightness-110 border border-${uiTheme}-500/50 transition-colors`}
                >
                  I Have Paid
                </button>
              </div>
              <p className="text-[10px] text-zinc-600 mt-4 leading-normal">
                By clicking "I Have Paid", you confirm that the real-money transaction was completed successfully. Your account may be banned if the payment is fake.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* SUPER TIER */}
              <div className={`relative p-6 rounded-2xl border ${currentTier === 'super' ? `border-${uiTheme}-500 ${themes[uiTheme].lightBg}` : 'border-zinc-800 bg-zinc-950'} hover:border-zinc-600 transition-all flex flex-col`}>
                <div className="mb-4">
                  <div className={`w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center mb-4 border border-zinc-800`}>
                    <Zap className={`w-5 h-5 ${themes[uiTheme].text}`} />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1">Super</h3>
                  <div className="text-2xl font-display font-bold text-white mb-1">
                    ₹20 <span className="text-sm font-sans text-zinc-500 font-medium">/ 1 month</span>
                  </div>
                  <p className="text-xs text-zinc-400">A light booster for occasional quick tasks.</p>
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {['50 Messages per day', 'Standard Intelligence', 'No Image Gen'].map((feat, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-zinc-300">
                      <Check className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} /> {feat}
                    </li>
                  ))}
                </ul>
                <button 
                  onClick={() => handleSelectTier("super")}
                  disabled={currentTier === "super"}
                  className={`w-full py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                    currentTier === "super" 
                    ? "bg-zinc-800 text-zinc-500 cursor-not-allowed" 
                    : "bg-zinc-800 hover:bg-zinc-700 text-white"
                  }`}
                >
                  {currentTier === "super" ? "Current Core" : "Activate Super"}
                </button>
              </div>

              {/* PREMIUM TIER */}
              <div className={`relative p-6 rounded-2xl border transform md:-translate-y-2 ${currentTier === 'premium' ? `border-${uiTheme}-400 ${themes[uiTheme].lightBg}` : `border-${uiTheme}-500/50 bg-zinc-950`} ${themes[uiTheme].glowBorder} shadow-2xl transition-all flex flex-col`}>
                {/* Popular Badge */}
                <div className={`absolute -top-3 left-1/2 transform -translate-x-1/2 px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest ${themes[uiTheme].gradientFromTo} text-white border border-${uiTheme}-400/30`}>
                  Most Popular
                </div>

                <div className="mb-4">
                  <div className={`w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center mb-4 border border-zinc-800`}>
                    <Star className={`w-5 h-5 ${themes[uiTheme].text}`} />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1">Premium</h3>
                  <div className="text-2xl font-display font-bold text-white mb-1">
                    ₹199 <span className="text-sm font-sans text-zinc-500 font-medium">/ 1 month</span>
                  </div>
                  <p className="text-xs text-zinc-400">Perfect for daily power users and creators.</p>
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {['500 Messages per day', 'Advanced Pro Context', 'Text-to-Speech Playback', 'Search Grounding'].map((feat, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-zinc-300">
                      <Check className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} /> {feat}
                    </li>
                  ))}
                </ul>
                <button 
                  onClick={() => handleSelectTier("premium")}
                  disabled={currentTier === "premium"}
                  className={`w-full py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                    currentTier === "premium" 
                    ? "bg-zinc-800 text-zinc-500 cursor-not-allowed" 
                    : `bg-gradient-to-r ${themes[uiTheme].gradientFromTo} text-white border border-${uiTheme}-500/50 hover:brightness-110`
                  }`}
                >
                  {currentTier === "premium" ? "Current Core" : "Activate Premium"}
                </button>
              </div>

              {/* ELITE TIER */}
              <div className={`relative p-6 rounded-2xl border ${currentTier === 'elite' ? `border-${uiTheme}-500 flex flex-col ${themes[uiTheme].lightBg}` : 'border-zinc-800 bg-zinc-950 flex flex-col'} hover:border-zinc-600 transition-all`}>
                <div className="mb-4">
                  <div className={`w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center mb-4 border border-zinc-800`}>
                    <Crown className={`w-5 h-5 text-yellow-400`} />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1">Elite</h3>
                  <div className="text-2xl font-display font-bold text-white mb-1">
                    ₹499 <span className="text-sm font-sans text-zinc-500 font-medium">/ 3 months</span>
                  </div>
                  <p className="text-xs text-zinc-400">Full unlimited system unlock for absolute access.</p>
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {['Unlimited Messages', 'Highest Computing Priority', 'All Beta Features', 'Highest Gen Image Quality'].map((feat, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-zinc-300">
                      <Check className={`w-3.5 h-3.5 ${themes[uiTheme].text}`} /> {feat}
                    </li>
                  ))}
                </ul>
                <button 
                  onClick={() => handleSelectTier("elite")}
                  disabled={currentTier === "elite"}
                  className={`w-full py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                    currentTier === "elite" 
                    ? "bg-zinc-800 text-zinc-500 cursor-not-allowed" 
                    : "bg-zinc-100 hover:bg-white text-zinc-950"
                  }`}
                >
                  {currentTier === "elite" ? "Current Core" : "Activate Elite"}
                </button>
              </div>

            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
