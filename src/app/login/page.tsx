"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

const DEMO = [
  { username: "demo",  password: "demo123",  role: "Analyst",     color: "#FF9F68" },
  { username: "admin", password: "admin123", role: "Admin",        color: "#FF5D8F" },
  { username: "scm",   password: "scm123",   role: "SCM Manager",  color: "#2DD4BF" },
];

// ─── Animated background canvas ───────────────────────────────────────────────
function BgCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const raf = useRef<number>(0);

  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    const resize = () => { c.width = c.offsetWidth * dpr; c.height = c.offsetHeight * dpr; ctx.scale(dpr, dpr); };
    resize();
    window.addEventListener("resize", resize);

    const pts = Array.from({ length: 55 }, (_, i) => ({
      x: Math.random() * 100, y: Math.random() * 100,
      vx: (Math.random() - 0.5) * 0.055, vy: (Math.random() - 0.5) * 0.055,
      color: ["#FF9F68","#2DD4BF","#FF5D8F","#3B82F6","#8B5CF6"][i % 5],
    }));

    let t = 0;
    const draw = () => {
      t += 0.007;
      const W = c.offsetWidth, H = c.offsetHeight;
      ctx.clearRect(0, 0, W, H);

      // grid
      ctx.strokeStyle = "rgba(59,130,246,0.04)"; ctx.lineWidth = 0.4;
      for (let x = 0; x < W; x += 54) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
      for (let y = 0; y < H; y += 54) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }

      pts.forEach((p, i) => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > 100) p.vx *= -1;
        if (p.y < 0 || p.y > 100) p.vy *= -1;
        pts.slice(i + 1).forEach(q => {
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 16) {
            ctx.beginPath();
            ctx.strokeStyle = p.color + Math.floor((1 - d / 16) * 55).toString(16).padStart(2, "0");
            ctx.lineWidth = 0.6;
            ctx.moveTo(p.x / 100 * W, p.y / 100 * H);
            ctx.lineTo(q.x / 100 * W, q.y / 100 * H);
            ctx.stroke();
          }
        });
        const pulse = 0.5 + 0.5 * Math.sin(t * 2 + i);
        ctx.beginPath();
        ctx.arc(p.x / 100 * W, p.y / 100 * H, 1.8 + pulse * 1.2, 0, Math.PI * 2);
        ctx.fillStyle = p.color + "88";
        ctx.fill();
      });

      raf.current = requestAnimationFrame(draw);
    };
    raf.current = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf.current); window.removeEventListener("resize", resize); };
  }, []);

  return <canvas ref={ref} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
}

// ─── Inner login form (uses useSearchParams) ───────────────────────────────────
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from") || "/dashboard";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [success, setSuccess]   = useState(false);

  const doLogin = async (u?: string, p?: string) => {
    const user = u ?? username;
    const pass = p ?? password;
    if (!user || !pass) { setError("Please enter credentials"); return; }
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: user, password: pass }),
      });
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => router.push(from), 800);
      } else {
        setError("Invalid credentials — use a quick demo account below");
        setLoading(false);
      }
    } catch {
      setError("Network error — try again");
      setLoading(false);
    }
  };

  const quickLogin = (acc: typeof DEMO[0]) => {
    setUsername(acc.username);
    setPassword(acc.password);
    doLogin(acc.username, acc.password);
  };

  return (
    <>
      {/* Success state */}
      <AnimatePresence>
        {success && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            style={{ textAlign: "center", padding: "28px 0" }}>
            <motion.div animate={{ rotate: [0, 360] }} transition={{ duration: 0.6 }}
              style={{ fontSize: 44, marginBottom: 14 }}>✓</motion.div>
            <p style={{ color: "#2DD4BF", fontFamily: "var(--font-mono)", fontSize: 13, letterSpacing: "0.08em" }}>
              ACCESS GRANTED — ENTERING COMMAND CENTER...
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {!success && (
        <>
          {/* Inputs */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ fontSize: 10, color: "rgba(255,248,241,0.45)", fontFamily: "var(--font-mono)",
              letterSpacing: "0.1em", display: "block", marginBottom: 7 }}>USERNAME</label>
            <input value={username} onChange={e => setUsername(e.target.value)}
              onKeyDown={e => e.key === "Enter" && doLogin()}
              placeholder="demo"
              style={{ width: "100%", padding: "12px 14px", borderRadius: 10, boxSizing: "border-box",
                background: "rgba(255,248,241,0.06)", border: "1px solid rgba(255,248,241,0.12)",
                color: "rgba(255,248,241,0.92)", fontSize: 14, fontFamily: "var(--font-body)", outline: "none" }} />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 10, color: "rgba(255,248,241,0.45)", fontFamily: "var(--font-mono)",
              letterSpacing: "0.1em", display: "block", marginBottom: 7 }}>PASSWORD</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === "Enter" && doLogin()}
              placeholder="••••••••"
              style={{ width: "100%", padding: "12px 14px", borderRadius: 10, boxSizing: "border-box",
                background: "rgba(255,248,241,0.06)", border: "1px solid rgba(255,248,241,0.12)",
                color: "rgba(255,248,241,0.92)", fontSize: 14, fontFamily: "var(--font-body)", outline: "none" }} />
          </div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                style={{ marginBottom: 16, padding: "10px 14px", borderRadius: 9,
                  background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.22)",
                  color: "#FF6B6B", fontSize: 12, fontFamily: "var(--font-mono)" }}>
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Login button */}
          <motion.button whileHover={{ scale: 1.02, y: -1 }} whileTap={{ scale: 0.97 }}
            onClick={() => doLogin()} disabled={loading}
            style={{ width: "100%", padding: "14px", borderRadius: 12, border: "none", cursor: "pointer",
              background: loading ? "rgba(255,159,104,0.5)" : "linear-gradient(135deg,#FF9F68,#FF5D8F)",
              color: "#fff", fontSize: 14, fontWeight: 700, fontFamily: "var(--font-display)",
              letterSpacing: "0.02em", marginBottom: 26,
              boxShadow: loading ? "none" : "0 8px 28px rgba(255,93,143,0.42)" }}>
            {loading ? "AUTHENTICATING..." : "Enter Command Center →"}
          </motion.button>

          {/* Demo accounts */}
          <div>
            <div style={{ fontSize: 9, color: "rgba(255,248,241,0.28)", fontFamily: "var(--font-mono)",
              letterSpacing: "0.12em", textAlign: "center", marginBottom: 12 }}>
              ── QUICK DEMO ACCESS ──
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {DEMO.map(acc => (
                <motion.button key={acc.username} whileHover={{ x: 5 }} whileTap={{ scale: 0.97 }}
                  onClick={() => quickLogin(acc)}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "11px 14px", borderRadius: 10,
                    border: `1px solid ${acc.color}28`, background: `${acc.color}09`,
                    cursor: "pointer", color: "inherit", textAlign: "left" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 30, height: 30, borderRadius: 8, background: `${acc.color}20`,
                      border: `1px solid ${acc.color}40`, display: "flex", alignItems: "center",
                      justifyContent: "center", fontSize: 12, color: acc.color,
                      fontFamily: "var(--font-mono)", fontWeight: 700 }}>
                      {acc.username[0].toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,248,241,0.85)",
                        fontFamily: "var(--font-body)" }}>
                        {acc.username} / {acc.password}
                      </div>
                      <div style={{ fontSize: 10, color: "rgba(255,248,241,0.35)",
                        fontFamily: "var(--font-mono)" }}>{acc.role}</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 13, color: acc.color, fontFamily: "var(--font-mono)" }}>→</span>
                </motion.button>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function LoginPage() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "linear-gradient(135deg,#080D1C 0%,#0D1525 60%,#080D1C 100%)",
      position: "relative", overflow: "hidden" }}>

      <BgCanvas />

      {/* Ambient orbs */}
      <div style={{ position: "absolute", top: "18%", left: "8%", width: 320, height: 320,
        borderRadius: "50%", background: "radial-gradient(circle,rgba(255,159,104,0.08) 0%,transparent 70%)",
        pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "18%", right: "8%", width: 260, height: 260,
        borderRadius: "50%", background: "radial-gradient(circle,rgba(45,212,191,0.07) 0%,transparent 70%)",
        pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 10, width: "100%", maxWidth: 440, padding: "0 20px" }}>
        <motion.div initial={{ opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}>

          {/* Logo */}
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              style={{ width: 60, height: 60, borderRadius: 18, margin: "0 auto 16px",
                background: "linear-gradient(135deg,#FF9F68,#FF5D8F)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 18, color: "#fff", fontFamily: "var(--font-mono)", fontWeight: 700,
                boxShadow: "0 10px 40px rgba(255,93,143,0.45)" }}>
              SS×
            </motion.div>
            <h1 style={{ fontSize: 20, fontWeight: 800, color: "rgba(255,248,241,0.94)",
              fontFamily: "var(--font-display)", margin: "0 0 6px" }}>
              SupplyShield × DefenceOps
            </h1>
            <p style={{ fontSize: 10, color: "rgba(255,248,241,0.32)", fontFamily: "var(--font-mono)",
              letterSpacing: "0.1em" }}>INTELLIGENCE PLATFORM — SECURE ACCESS</p>

            {/* Live indicator */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center",
              gap: 8, marginTop: 12 }}>
              <div className="pulse-dot green" style={{ width: 5, height: 5 }} />
              <span style={{ fontSize: 9, fontFamily: "var(--font-mono)",
                color: "rgba(34,197,94,0.8)", letterSpacing: "0.08em" }}>
                SYSTEMS NOMINAL · 40 SUPPLIERS ACTIVE
              </span>
            </div>
          </div>

          {/* Card */}
          <div style={{ background: "rgba(255,248,241,0.04)", backdropFilter: "blur(28px)",
            border: "1px solid rgba(255,248,241,0.09)", borderRadius: 22, padding: "30px 28px 28px" }}>
            <Suspense fallback={
              <div style={{ textAlign: "center", padding: "20px 0", color: "rgba(255,248,241,0.4)",
                fontFamily: "var(--font-mono)", fontSize: 12 }}>LOADING...</div>
            }>
              <LoginForm />
            </Suspense>
          </div>

          {/* Back link */}
          <div style={{ textAlign: "center", marginTop: 20 }}>
            <Link href="/" style={{ textDecoration: "none" }}>
              <span style={{ fontSize: 11, fontFamily: "var(--font-mono)",
                color: "rgba(255,248,241,0.25)", cursor: "pointer", letterSpacing: "0.06em" }}>
                ← Back to platform overview
              </span>
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
