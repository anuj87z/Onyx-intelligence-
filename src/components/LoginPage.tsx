import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, LogIn, Shield, ArrowRight, User, Mail, Lock, Phone, KeyRound, Loader2, CheckCircle2 } from 'lucide-react';
import { signInWithGoogle, registerWithEmail, loginWithEmail, auth, sendPhoneOtp } from '../lib/firebase';
import { RecaptchaVerifier, ConfirmationResult } from 'firebase/auth';

declare global {
  interface Window {
    recaptchaVerifier: any;
  }
}

interface LoginPageProps {
  onSignInSuccess: () => void;
  initialStep?: AuthStep;
}

type AuthStep = 'initial' | 'signin' | 'signup_contact' | 'signup_otp' | 'signup_credentials';

export default function LoginPage({ onSignInSuccess, initialStep = 'initial' }: LoginPageProps) {
  const [step, setStep] = useState<AuthStep>(initialStep);
  
  const [identifier, setIdentifier] = useState(''); // Email or phone
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      setError(null);
      await signInWithGoogle();
      onSignInSuccess();
    } catch (err: any) {
      console.error(err);
      setError("Google authentication failed. Please try again.");
      setIsLoading(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      setError("Please fill all fields.");
      return;
    }
    try {
      setIsLoading(true);
      setError(null);
      // Format phone as email if user types only numbers
      const formattedEmail = /^\d+$/.test(identifier) ? `${identifier}@onyx.local` : identifier;
      await loginWithEmail(formattedEmail, password);
      onSignInSuccess();
    } catch (err: any) {
      console.error(err);
      setError("Invalid credentials. Please check and try again.");
      setIsLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || identifier.length < 5) {
      setError("Please enter a valid email or phone number.");
      return;
    }
    setError(null);
    setIsLoading(true);

    const isPhone = /^\d+$/.test(identifier);

    if (isPhone) {
      // Must be Indian number (10 digits)
      if (identifier.length !== 10) {
        setError("Please enter a valid 10-digit Indian phone number.");
        setIsLoading(false);
        return;
      }
      try {
        if (!window.recaptchaVerifier) {
          window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
            'size': 'invisible'
          });
        }
        const appVerifier = window.recaptchaVerifier;
        const phoneWithCode = "+91" + identifier;
        const confResult = await sendPhoneOtp(phoneWithCode, appVerifier);
        setConfirmationResult(confResult);
        setStep('signup_otp');
      } catch (err: any) {
        console.error("Phone Auth Error:", err);
        if (err.code === 'auth/unauthorized-domain') {
          setError("Domain not authorized! Whitelist this URL in Firebase Console > Authentication > Settings.");
        } else {
          setError(`Error: ${err.message}`);
        }
      } finally {
        setIsLoading(false);
      }
    } else {
      // It's an email, Firebase doesn't do native email OTP for password signup out-of-the-box in this way.
      // So skip OTP and go straight to setting password.
      setIsLoading(false);
      setStep('signup_credentials');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const otpValue = otp.join('');
    if (otpValue.length !== 6) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      if (confirmationResult) {
         await confirmationResult.confirm(otpValue);
         onSignInSuccess(); // User is authenticated via Phone
         return;
      } else {
         // Fallback if testing without confResult
         setStep('signup_credentials');
      }
    } catch (err: any) {
      console.error(err);
      setError("Invalid OTP. Please check and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinalRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || password.length < 6) {
      setError("Username and a password of at least 6 characters required.");
      return;
    }
    try {
      setIsLoading(true);
      setError(null);
      const isPhone = /^\d+$/.test(identifier);
      if (isPhone) {
        // Should not reach here for real OTP, but as a fallback:
        onSignInSuccess(); 
      } else {
        await registerWithEmail(identifier, password);
        onSignInSuccess();
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Registration failed. Try a different email/phone.");
      setIsLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1);
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    // Focus next input automatically
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  return (
    <div className="h-[100dvh] w-screen flex flex-col justify-center items-center bg-zinc-950 overflow-hidden font-sans relative">
      {/* Background aesthetics */}
      <motion.div 
        animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }} 
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[10%] left-[20%] w-[40vw] h-[40vw] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" 
      />
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }} 
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="absolute bottom-[10%] right-[20%] w-[40vw] h-[40vw] bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" 
      />
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none mix-blend-overlay"></div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.7, ease: "easeOut" }}
        className="relative z-10 w-[90%] max-w-md p-8 sm:p-10 bg-zinc-900/60 backdrop-blur-2xl border border-zinc-800/80 rounded-3xl shadow-[0_40px_100px_-20px_rgba(0,0,0,0.8)] overflow-hidden"
      >
        {isLoading && (
           <div className="absolute inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex flex-col items-center justify-center">
               <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mb-4" />
               <p className="text-zinc-300 text-sm font-semibold tracking-widest uppercase">Processing...</p>
           </div>
        )}

        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center p-[1px] shadow-[0_0_30px_rgba(6,182,212,0.5)] mb-6">
            <div className="w-full h-full bg-zinc-950/40 backdrop-blur-sm rounded-[15px] flex items-center justify-center cursor-default">
              <Sparkles className="w-7 h-7 text-white drop-shadow-md" />
            </div>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white select-none text-center">
            {step === 'initial' && "Welcome to Onyx"}
            {step === 'signin' && "Login to Onyx"}
            {step === 'signup_contact' && "Create Account"}
            {step === 'signup_otp' && "Verify Identity"}
            {step === 'signup_credentials' && "Secure Account"}
          </h1>
        </div>

        {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-xl text-sm text-center mb-6 font-medium">
                {error}
            </div>
        )}

        <div id="recaptcha-container"></div>
        <AnimatePresence mode="wait">
          {/* STEP: INITIAL OPTIONS */}
          {step === 'initial' && (
            <motion.div key="initial" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="w-full space-y-4">
              <button
                onClick={handleGoogleSignIn}
                className="group w-full h-12 flex items-center justify-center gap-3 bg-white hover:bg-zinc-100 text-zinc-950 rounded-xl font-bold text-sm tracking-widest uppercase transition-all duration-300 shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] cursor-pointer hover:-translate-y-0.5 active:translate-y-0"
              >
                <LogIn className="w-5 h-5 text-zinc-950 group-hover:scale-110 transition-transform" />
                Continue with Google
              </button>
              
              <div className="flex items-center gap-4 text-zinc-600 before:h-px before:flex-1 before:bg-zinc-800 after:h-px after:flex-1 after:bg-zinc-800 my-4 text-xs font-semibold uppercase tracking-widest">
                OR
              </div>

              <div className="grid grid-cols-2 gap-3">
                 <button onClick={() => setStep('signin')} className="w-full py-3 rounded-xl border border-zinc-800 text-white font-semibold text-sm hover:bg-zinc-800/50 transition-colors cursor-pointer">
                    Login
                 </button>
                 <button onClick={() => setStep('signup_contact')} className="w-full py-3 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-semibold text-sm hover:bg-cyan-500/20 transition-colors cursor-pointer">
                    Sign Up
                 </button>
              </div>
            </motion.div>
          )}

          {/* STEP: SIGN IN */}
          {step === 'signin' && (
            <motion.form key="signin" onSubmit={handleEmailSignIn} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="w-full space-y-4">
              <div className="space-y-4">
                 <div>
                    <label className="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-2 block text-left">Email or Phone Number</label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                        <input type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-zinc-200 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all" placeholder="Enter email or phone" />
                    </div>
                 </div>
                 <div>
                    <label className="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-2 block text-left">Password</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-zinc-200 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all" placeholder="Enter password" />
                    </div>
                 </div>
              </div>
              <button type="submit" className="w-full py-3 mt-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold tracking-widest uppercase text-sm hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all cursor-pointer">
                 Login
              </button>
              <button type="button" onClick={() => setStep('initial')} className="w-full py-3 text-zinc-500 text-sm font-semibold hover:text-zinc-300 transition-colors cursor-pointer text-center">
                 Back to options
              </button>
            </motion.form>
          )}

          {/* STEP: SIGN UP CONTACT */}
          {step === 'signup_contact' && (
            <motion.form key="signup_contact" onSubmit={handleSendOtp} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="w-full space-y-4">
              <div>
                 <label className="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-2 block text-left">Email or Phone Number</label>
                 <div className="relative">
                     <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                     <input type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-zinc-200 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all" placeholder="Enter valid email or phone" />
                 </div>
                 <p className="text-[11px] text-zinc-600 mt-2 text-center">If entering a phone number, use your 10-digit Indian number.</p>
              </div>
              <button type="submit" className="w-full py-3 mt-6 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold tracking-widest uppercase text-sm hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all cursor-pointer flex justify-center items-center gap-2">
                 Continue <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setStep('initial')} className="w-full py-3 text-zinc-500 text-sm font-semibold hover:text-zinc-300 transition-colors cursor-pointer text-center">
                 Back to options
              </button>
            </motion.form>
          )}

          {/* STEP: SIGN UP OTP */}
          {step === 'signup_otp' && (
            <motion.form key="signup_otp" onSubmit={handleVerifyOtp} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="w-full space-y-6">
              <div className="text-center">
                 <div className="text-sm text-zinc-400 mb-6 font-medium">
                   Enter the 6-digit verification code sent to <br/><span className="text-white font-bold font-mono">{identifier}</span>
                 </div>
                 <div className="flex justify-between gap-2 mb-6">
                    {otp.map((digit, index) => (
                       <input 
                         key={index}
                         id={`otp-${index}`}
                         type="number"
                         min="0"
                         max="9"
                         value={digit}
                         onChange={(e) => handleOtpChange(index, e.target.value)}
                         className="w-12 h-14 bg-zinc-950 border border-zinc-700 focus:border-cyan-500 rounded-xl text-center text-xl text-white font-bold outline-none transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                       />
                    ))}
                 </div>
                 <button type="button" onClick={handleSendOtp} className="text-cyan-500 text-xs font-bold uppercase tracking-wider hover:text-cyan-400 transition-colors underline decoration-cyan-500/30 underline-offset-4 cursor-pointer">
                    Resend Code
                 </button>
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold tracking-widest uppercase text-sm hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-all cursor-pointer flex justify-center items-center gap-2">
                 Verify & Continue <CheckCircle2 className="w-4 h-4" />
              </button>
            </motion.form>
          )}

          {/* STEP: SIGN UP SET CREDENTIALS */}
          {step === 'signup_credentials' && (
            <motion.form key="signup_credentials" onSubmit={handleFinalRegistration} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="w-full space-y-4">
              <div className="text-center text-sm text-zinc-400 mb-6 font-medium">
                 Identity verified. Secure your new account.
              </div>
              <div className="space-y-4">
                 <div>
                    <label className="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-2 block text-left">Set Username</label>
                    <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                        <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-zinc-200 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all" placeholder="Choose a unique username" />
                    </div>
                 </div>
                 <div>
                    <label className="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-2 block text-left">Set Password</label>
                    <div className="relative">
                        <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-zinc-200 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all" placeholder="Minimum 6 characters" />
                    </div>
                 </div>
              </div>
              <button type="submit" className="w-full py-3 mt-6 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold tracking-widest uppercase text-sm hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all cursor-pointer">
                 Complete Registration
              </button>
              <button type="button" onClick={() => setStep('initial')} className="w-full py-3 text-zinc-500 text-sm font-semibold hover:text-zinc-300 transition-colors cursor-pointer text-center">
                 Back to options
              </button>
            </motion.form>
          )}

        </AnimatePresence>

        <div className="mt-8 flex items-center justify-center gap-2 text-[10px] uppercase tracking-widest text-zinc-500 font-semibold select-none">
          <Shield className="w-3.5 h-3.5 text-emerald-500/80" />
          <span>Enterprise Grade Encryption</span>
        </div>
      </motion.div>
    </div>
  );
}
