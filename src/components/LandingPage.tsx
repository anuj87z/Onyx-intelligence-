import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, ArrowRight, Code, Zap, Shield, Terminal, Globe, ChevronRight, User, Image as ImageIcon, Mic, Flame } from 'lucide-react';

interface LandingPageProps {
  onGetStarted: (step?: 'initial' | 'signin' | 'signup_contact') => void;
}

export default function LandingPage({ onGetStarted }: LandingPageProps) {
  const [activeTab, setActiveTab] = useState<'home' | 'about'>('home');

  return (
    <div className="min-h-[100dvh] w-full bg-zinc-950 font-sans text-zinc-300 overflow-y-auto selection:bg-cyan-500/30 overflow-x-hidden">
      {/* Dynamic Background Effects */}
      <motion.div 
        animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }} 
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="fixed top-[-10%] left-1/2 -translate-x-1/2 w-[80vw] h-[50vh] bg-cyan-500/10 rounded-[100%] blur-[120px] pointer-events-none" 
      />
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }} 
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="fixed bottom-[-20%] right-[-10%] w-[50vw] h-[60vh] bg-purple-500/10 rounded-[100%] blur-[120px] pointer-events-none" 
      />

      {/* Navbar */}
      <motion.nav 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative z-50 max-w-7xl mx-auto px-6 py-6 flex items-center justify-between"
      >
        <div 
          className="flex items-center gap-2.5 cursor-pointer" 
          onClick={() => setActiveTab('home')}
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.4)]">
            <Sparkles className="w-4.5 h-4.5 text-white" />
          </div>
          <span className="font-display font-bold tracking-widest text-lg text-white">
            ONYX <span className="text-cyan-400">AI</span>
          </span>
        </div>
        <div className="flex items-center gap-6">
          <button 
            onClick={() => setActiveTab(activeTab === 'home' ? 'about' : 'home')}
            className={`text-sm tracking-wider uppercase transition-colors cursor-pointer font-bold ${activeTab === 'about' ? 'text-cyan-400' : 'text-zinc-400 hover:text-white'}`}
          >
            {activeTab === 'home' ? 'About Us' : 'Home'}
          </button>
          <button 
            onClick={() => onGetStarted('initial')}
            className="text-sm font-semibold tracking-wider uppercase bg-white/10 hover:bg-white/20 text-white px-5 py-2.5 rounded-full backdrop-blur-md transition-all cursor-pointer border border-white/10"
          >
            Launch Onyx Engine
          </button>
        </div>
      </motion.nav>

      <AnimatePresence mode="wait">
        {activeTab === 'home' && (
          <motion.div 
            key="home"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
          >
             {/* Hero Section */}
            <main className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-24 text-center">
                <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, type: "spring", stiffness: 100 }}
                className="flex flex-col items-center"
                >
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-400 text-xs font-bold tracking-widest uppercase mb-8 shadow-[0_0_20px_rgba(168,85,247,0.15)]">
                    <Sparkles className="w-4 h-4" />
                    Next-Gen Intelligence Workspace
                </div>
                
                <h1 className="text-5xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.05] mb-8 max-w-4xl mx-auto drop-shadow-2xl">
                    The Intelligence Engine for <br className="hidden md:block" />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 pb-2">
                    Modern Professionals
                    </span>
                </h1>
                
                <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto mb-12 leading-relaxed font-medium">
                    Onyx brings advanced AI capabilities into a sleek, blazing-fast workspace. Experience instant responses, robust code execution, and persistent memory—designed strictly for deep focus.
                </p>
                
                <motion.button 
                    onClick={() => onGetStarted('signup_contact')}
                    whileHover={{ scale: 1.05, boxShadow: "0 0 30px rgba(6, 182, 212, 0.4)" }}
                    whileTap={{ scale: 0.95 }}
                    className="inline-flex items-center gap-3 bg-white text-zinc-950 px-10 py-5 rounded-full font-bold text-sm tracking-widest uppercase transition-all cursor-pointer z-20"
                >
                    Get Started for Free
                    <ArrowRight className="w-4 h-4" />
                </motion.button>
                </motion.div>

                {/* 3D Mockup Preview Area */}
                <motion.div 
                  className="mt-28 relative max-w-5xl mx-auto z-10"
                  initial={{ opacity: 0, rotateX: 20, y: 100, scale: 0.9 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
                  transition={{ duration: 0.8, delay: 0.2, type: "spring", bounce: 0.2 }}
                  style={{ perspective: 1500 }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent z-20 pointer-events-none h-[110%] translate-z-[10px]" />
                  
                  <motion.div 
                    animate={{ y: [0, -10, 0] }}
                    transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                    className="rounded-2xl border border-zinc-800 bg-zinc-900/80 backdrop-blur-xl p-2 shadow-[0_30px_100px_-15px_rgba(0,0,0,0.8)] border-t-zinc-700/50"
                    style={{ 
                        transform: 'rotateX(5deg) scale(0.95)',
                        transformOrigin: 'top center',
                        transformStyle: 'preserve-3d'
                    }}
                  >
                    {/* Fake Titlebar */}
                    <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800/80 mb-2">
                    <div className="flex gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-500/80" />
                        <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                        <div className="w-3 h-3 rounded-full bg-green-500/80" />
                    </div>
                    <div className="text-zinc-600 text-[10px] font-mono tracking-widest uppercase flex items-center gap-2">
                        <Zap className="w-3 h-3 text-cyan-500" />
                        Onyx Synapse Engine
                    </div>
                    </div>
                    
                    {/* Fake Content Window */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 p-6 opacity-90 text-left">
                    <div className="hidden md:block col-span-1 border-r border-zinc-800/50 pr-6 space-y-4">
                        <div className="text-zinc-600 text-[10px] font-bold tracking-widest uppercase mb-4">Threads</div>
                        <div className="h-4 w-3/4 bg-zinc-800/80 rounded-sm" />
                        <div className="h-4 w-full bg-zinc-800/40 rounded-sm" />
                        <div className="h-4 w-5/6 bg-zinc-800/20 rounded-sm" />
                    </div>
                    <div className="col-span-1 md:col-span-3 space-y-6 lg:pl-4">
                        <div className="flex gap-4 items-end justify-end">
                        <div className="bg-cyan-950/40 border border-cyan-800/30 text-cyan-100 p-4 rounded-2xl rounded-br-sm max-w-[80%] text-left font-mono text-sm leading-relaxed shadow-lg">
                            Show me what Onyx is capable of inside this dashboard.
                        </div>
                        </div>
                        <div className="flex gap-4 items-start">
                        <div className="w-8 h-8 rounded-lg shrink-0 bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/40 flex items-center justify-center shadow-[0_0_10px_rgba(6,182,212,0.2)] mt-1">
                            <Sparkles className="w-4 h-4 text-cyan-400" />
                        </div>
                        <div className="bg-zinc-900 border border-zinc-800 p-1 rounded-xl w-full shadow-xl">
                            <div className="w-full bg-zinc-950/80 rounded-lg p-5 font-mono text-[13px] leading-relaxed text-zinc-300">
                            <div className="text-purple-400 mb-3">export default function <span className="text-blue-400">OnyxFeatures</span>() {'{'}</div>
                            <div className="ml-4 text-zinc-500 mb-2">// Executing the ultimate feature sequence</div>
                            <div className="ml-4 flex flex-col gap-1 text-zinc-400">
                                <div><span className="text-cyan-400">✓</span> High Reasoning & Logic capabilities</div>
                                <div><span className="text-cyan-400">✓</span> Free Text-to-Image Generation</div>
                                <div><span className="text-cyan-400">✓</span> Savage Mode & Multiple Tones</div>
                                <div><span className="text-cyan-400">✓</span> Live Speech Synthesis</div>
                                <div><span className="text-cyan-400">✓</span> Cloud Database & Authentication</div>
                            </div>
                            <div className="text-purple-400 mt-3">{'}'}</div>
                            </div>
                        </div>
                        </div>
                    </div>
                    </div>
                  </motion.div>
                </motion.div>
            </main>

            {/* Features Section */}
            <section className="relative z-10 max-w-7xl mx-auto px-6 py-32 border-t border-zinc-900/50 mt-12 bg-gradient-to-b from-transparent to-zinc-950/80 perspective-1000">
                <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight mb-4">Engineered for Excellence</h2>
                <p className="text-zinc-500 max-w-xl mx-auto font-sans leading-relaxed text-sm">A full suite of professional tools built right in. Everything you need to craft, code, and conceptualize.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
                <motion.div 
                    whileHover={{ y: -10, rotateX: 5, rotateY: -5, scale: 1.02 }}
                    className="bg-zinc-900/40 border border-zinc-800/60 p-8 rounded-2xl transition-all duration-300 hover:border-purple-500/30 hover:bg-zinc-900/80 shadow-lg"
                    style={{ transformStyle: 'preserve-3d' }}
                >
                    <div className="w-12 h-12 rounded-xl bg-purple-900/20 border border-purple-800/40 flex items-center justify-center mb-6" style={{ transform: 'translateZ(20px)' }}>
                    <Code className="w-6 h-6 text-purple-400" />
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-wide mb-3" style={{ transform: 'translateZ(30px)' }}>Developer First</h3>
                    <p className="text-zinc-400 leading-relaxed text-sm" style={{ transform: 'translateZ(20px)' }}>
                    Rich markdown support, proper code highlighting with Prism, and easy one-click copying for all your programming tasks.
                    </p>
                </motion.div>
                
                <motion.div 
                    whileHover={{ y: -10, rotateX: 5, scale: 1.02 }}
                    className="bg-zinc-900/40 border border-zinc-800/60 p-8 rounded-2xl transition-all duration-300 hover:border-cyan-500/30 hover:bg-zinc-900/80 shadow-lg"
                    style={{ transformStyle: 'preserve-3d' }}
                >
                    <div className="w-12 h-12 rounded-xl bg-cyan-900/20 border border-cyan-800/40 flex items-center justify-center mb-6" style={{ transform: 'translateZ(20px)' }}>
                    <ImageIcon className="w-6 h-6 text-cyan-400" />
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-wide mb-3" style={{ transform: 'translateZ(30px)' }}>Image Generation</h3>
                    <p className="text-zinc-400 leading-relaxed text-sm" style={{ transform: 'translateZ(20px)' }}>
                    Generate beautiful images on the fly directly inside the chat. Tell Onyx your prompt, pick an aspect ratio, and create.
                    </p>
                </motion.div>
                
                <motion.div 
                    whileHover={{ y: -10, rotateX: 5, rotateY: 5, scale: 1.02 }}
                    className="bg-zinc-900/40 border border-zinc-800/60 p-8 rounded-2xl transition-all duration-300 hover:border-emerald-500/30 hover:bg-zinc-900/80 shadow-lg"
                    style={{ transformStyle: 'preserve-3d' }}
                >
                    <div className="w-12 h-12 rounded-xl bg-emerald-900/20 border border-emerald-800/40 flex items-center justify-center mb-6" style={{ transform: 'translateZ(20px)' }}>
                    <Shield className="w-6 h-6 text-emerald-400" />
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-wide mb-3" style={{ transform: 'translateZ(30px)' }}>Secure Workspace</h3>
                    <p className="text-zinc-400 leading-relaxed text-sm" style={{ transform: 'translateZ(20px)' }}>
                    Powered by an enterprise-grade cloud database giving you full privacy, folder organization, and multi-tier user access control.
                    </p>
                </motion.div>

                <motion.div 
                    whileHover={{ y: -10, rotateX: -5, rotateY: -5, scale: 1.02 }}
                    className="bg-zinc-900/40 border border-zinc-800/60 p-8 rounded-2xl transition-all duration-300 hover:border-red-500/30 hover:bg-zinc-900/80 shadow-lg"
                    style={{ transformStyle: 'preserve-3d' }}
                >
                    <div className="w-12 h-12 rounded-xl bg-red-900/20 border border-red-800/40 flex items-center justify-center mb-6" style={{ transform: 'translateZ(20px)' }}>
                    <Flame className="w-6 h-6 text-red-500" />
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-wide mb-3" style={{ transform: 'translateZ(30px)' }}>Savage Mode & Tones</h3>
                    <p className="text-zinc-400 leading-relaxed text-sm" style={{ transform: 'translateZ(20px)' }}>
                    Tired of polite generic AI? Switch to Savage mode for ruthless feedback, or toggle Academic, Code, and Minimalist tones.
                    </p>
                </motion.div>

                <motion.div 
                    whileHover={{ y: -10, rotateX: -5, scale: 1.02 }}
                    className="bg-zinc-900/40 border border-zinc-800/60 p-8 rounded-2xl transition-all duration-300 hover:border-amber-500/30 hover:bg-zinc-900/80 shadow-lg"
                    style={{ transformStyle: 'preserve-3d' }}
                >
                    <div className="w-12 h-12 rounded-xl bg-amber-900/20 border border-amber-800/40 flex items-center justify-center mb-6" style={{ transform: 'translateZ(20px)' }}>
                    <Mic className="w-6 h-6 text-amber-400" />
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-wide mb-3" style={{ transform: 'translateZ(30px)' }}>Voice & Speech</h3>
                    <p className="text-zinc-400 leading-relaxed text-sm" style={{ transform: 'translateZ(20px)' }}>
                    Built with the latest TTS capabilities. Hit the play button on any message and hear natural, high-fidelity AI speech in an instant.
                    </p>
                </motion.div>

                <motion.div 
                    whileHover={{ y: -10, rotateX: -5, rotateY: 5, scale: 1.02 }}
                    className="bg-zinc-900/40 border border-zinc-800/60 p-8 rounded-2xl transition-all duration-300 hover:border-blue-500/30 hover:bg-zinc-900/80 shadow-lg"
                    style={{ transformStyle: 'preserve-3d' }}
                >
                    <div className="w-12 h-12 rounded-xl bg-blue-900/20 border border-blue-800/40 flex items-center justify-center mb-6" style={{ transform: 'translateZ(20px)' }}>
                    <Terminal className="w-6 h-6 text-blue-400" />
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-wide mb-3" style={{ transform: 'translateZ(30px)' }}>Pro Thinking & Multi-Model</h3>
                    <p className="text-zinc-400 leading-relaxed text-sm" style={{ transform: 'translateZ(20px)' }}>
                    Freely switch between flash-lite, flash, and pro tier models. Enable high-reasoning for solving the hardest math and coding logic.
                    </p>
                </motion.div>
                </div>
            </section>
          </motion.div>
        )}

        {activeTab === 'about' && (
          <motion.div 
            key="about"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className="relative z-10 max-w-7xl mx-auto px-6 pt-12 pb-32"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div className="space-y-8 order-2 lg:order-1">
                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                >
                  <h2 className="text-4xl md:text-6xl font-extrabold text-white tracking-tight mb-6">
                    Vision & Leadership
                  </h2>
                  <div className="w-20 h-1.5 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full mb-8"></div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="space-y-6 text-zinc-300 leading-relaxed text-lg"
                >
                  <p>
                    <strong className="text-white font-bold">Anuj Singh Yadav</strong> is the founder of{' '}
                    <span className="text-cyan-400 font-mono text-sm px-2 py-1 bg-cyan-500/10 rounded border border-cyan-500/20 shadow-[0_0_10px_rgba(6,182,212,0.1)]">onyx-ai-593529052516.us-west1.run.app</span>, 
                    an AI platform created with the vision of making advanced artificial intelligence accessible to everyone.
                  </p>
                  
                  <p>
                    Driven by innovation and a passion for technology, he started Onyx AI to provide intelligent assistance, content creation, problem-solving, and personalized AI experiences through a single, elegant platform.
                  </p>
                  
                  <p>
                    His goal is to continuously improve Onyx AI with new features, better performance, and cutting-edge AI capabilities—helping users learn, create, and achieve more every day.
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.4 }}
                  className="mt-10 p-8 bg-gradient-to-br from-zinc-900 to-zinc-900/50 border border-zinc-800 rounded-3xl inline-block shadow-2xl relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 blur-[50px] pointer-events-none"></div>
                  <div className="flex items-center gap-6 relative z-10">
                    <div className="w-16 h-16 rounded-full bg-zinc-800 border-2 border-cyan-500/50 flex items-center justify-center p-1">
                      <div className="w-full h-full rounded-full bg-zinc-700 flex items-center justify-center">
                        <User className="w-8 h-8 text-zinc-400" />
                      </div>
                    </div>
                    <div>
                      <p className="text-white font-extrabold text-2xl tracking-wide mb-1">Anuj Singh Yadav</p>
                      <p className="text-cyan-400 font-mono text-sm tracking-widest uppercase flex items-center gap-2">
                         <Globe className="w-3.5 h-3.5" /> Founder & CEO, Onyx AI
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>

              <motion.div 
                className="relative h-[500px] flex items-center justify-center order-1 lg:order-2 perspective-1000"
                initial={{ opacity: 0, scale: 0.9, rotateY: 15 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                transition={{ duration: 0.8, type: "spring" }}
                style={{ perspective: 1200 }}
              >
                {/* 3D Abstract Representation */}
                <div className="relative w-full max-w-md aspect-square rounded-full flex items-center justify-center">
                   <div className="absolute inset-0 bg-gradient-to-tr from-cyan-900/30 via-purple-900/10 to-transparent rounded-full blur-3xl z-0"></div>
                   
                   <motion.div 
                      animate={{ rotateY: 360, rotateZ: 45 }}
                      transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                      className="absolute w-[90%] h-[90%] border border-zinc-700/50 rounded-full"
                      style={{ transformStyle: 'preserve-3d' }}
                   />
                   <motion.div 
                      animate={{ rotateX: 360, rotateZ: -45 }}
                      transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
                      className="absolute w-[80%] h-[80%] border-2 border-cyan-500/30 rounded-full"
                      style={{ transformStyle: 'preserve-3d' }}
                   />
                   <motion.div 
                      animate={{ rotateY: -360, rotateX: -360 }}
                      transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
                      className="absolute w-[70%] h-[70%] border border-purple-500/30 rounded-full"
                      style={{ transformStyle: 'preserve-3d' }}
                   />

                   <motion.div 
                      className="w-48 h-48 rounded-full bg-zinc-900/80 border border-zinc-700 backdrop-blur-xl flex flex-col items-center justify-center z-10 shadow-[0_0_80px_rgba(6,182,212,0.4)]"
                      animate={{ y: [0, -15, 0] }}
                      transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                   >
                     <Sparkles className="w-16 h-16 text-cyan-400 mb-3 drop-shadow-[0_0_15px_rgba(6,182,212,0.8)]" />
                     <span className="text-zinc-300 font-bold tracking-widest text-sm uppercase">Onyx Core</span>
                   </motion.div>
                </div>
              </motion.div>
            </div>
            
            {/* Mission Footer */}
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mt-32 text-center"
            >
               <h3 className="text-2xl font-bold text-white mb-6">Ready to Experience the Future?</h3>
               <button 
                  onClick={() => onGetStarted('signup_contact')}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white px-8 py-4 rounded-full font-bold tracking-widest uppercase transition-all hover:scale-105 hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] cursor-pointer"
               >
                  Launch Onyx Engine <ChevronRight className="w-5 h-5" />
               </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-10 bg-black/40 text-center text-zinc-600 text-xs mt-auto relative z-10 flex flex-col items-center gap-4">
        <div className="w-6 h-6 rounded bg-zinc-900 flex items-center justify-center border border-zinc-800">
          <Sparkles className="w-3 h-3 text-zinc-500" />
        </div>
        <p>© {new Date().getFullYear()} Onyx AI Engine. Founded by Anuj Singh Yadav.</p>
      </footer>
    </div>
  );
}
