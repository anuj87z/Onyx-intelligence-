export interface ThemeStyle {
  text: string;
  bg: string;
  bgHover: string;
  borderClass: string;
  glow: string;
  glowBorder: string;
  gradientFromTo: string;
  btnGlow: string;
  badge: string;
  lightBg: string;
  accentHex: string;
}

export const themes: Record<string, ThemeStyle> = {
  cyan: {
    text: "text-cyan-400",
    bg: "bg-cyan-500",
    bgHover: "hover:bg-cyan-600",
    borderClass: "border-cyan-800/40 focus-within:border-cyan-500/50",
    glow: "shadow-[0_0_20px_rgba(6,182,212,0.15)]",
    glowBorder: "focus-within:shadow-[0_0_15px_rgba(6,182,212,0.2)] focus-within:border-cyan-500",
    gradientFromTo: "from-cyan-950 to-blue-950 hover:from-cyan-900 hover:to-blue-900",
    btnGlow: "shadow-[0_0_12px_rgba(6,182,212,0.4)]",
    badge: "text-cyan-400 bg-cyan-950/40 border-cyan-800/40",
    lightBg: "bg-cyan-500/5",
    accentHex: "#06b6d4"
  },
  purple: {
    text: "text-purple-400",
    bg: "bg-purple-500",
    bgHover: "hover:bg-purple-600",
    borderClass: "border-purple-800/40 focus-within:border-purple-500/50",
    glow: "shadow-[0_0_20px_rgba(168,85,247,0.15)]",
    glowBorder: "focus-within:shadow-[0_0_15px_rgba(168,85,247,0.2)] focus-within:border-purple-500",
    gradientFromTo: "from-purple-950 to-zinc-950 hover:from-purple-900 hover:to-zinc-900",
    btnGlow: "shadow-[0_0_12px_rgba(168,85,247,0.4)]",
    badge: "text-purple-400 bg-purple-950/40 border-purple-800/40",
    lightBg: "bg-purple-500/5",
    accentHex: "#a855f7"
  },
  emerald: {
    text: "text-emerald-400",
    bg: "bg-emerald-500",
    bgHover: "hover:bg-emerald-600",
    borderClass: "border-emerald-800/40 focus-within:border-emerald-500/50",
    glow: "shadow-[0_0_20px_rgba(16,185,129,0.15)]",
    glowBorder: "focus-within:shadow-[0_0_15px_rgba(16,185,129,0.2)] focus-within:border-emerald-500",
    gradientFromTo: "from-emerald-950 to-zinc-950 hover:from-emerald-900 hover:to-zinc-900",
    btnGlow: "shadow-[0_0_12px_rgba(16,185,129,0.4)]",
    badge: "text-emerald-400 bg-emerald-950/40 border-emerald-800/40",
    lightBg: "bg-emerald-500/5",
    accentHex: "#10b981"
  },
  rose: {
    text: "text-rose-400",
    bg: "bg-rose-500",
    bgHover: "hover:bg-rose-600",
    borderClass: "border-rose-800/40 focus-within:border-rose-500/50",
    glow: "shadow-[0_0_20px_rgba(244,63,94,0.15)]",
    glowBorder: "focus-within:shadow-[0_0_15px_rgba(244,63,94,0.2)] focus-within:border-rose-500",
    gradientFromTo: "from-rose-950 to-zinc-950 hover:from-rose-900 hover:to-zinc-900",
    btnGlow: "shadow-[0_0_12px_rgba(244,63,94,0.4)]",
    badge: "text-rose-400 bg-rose-950/40 border-rose-800/40",
    lightBg: "bg-rose-500/5",
    accentHex: "#f43f5e"
  }
};
