"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

const NAV_ITEMS = [
  { href: "/dashboard",               label: "Dashboard",       icon: "◈", group: "main" },
  { href: "/analytics",               label: "Analytics",       icon: "◎", group: "main" },
  { href: "/modules/supply-shield",   label: "SupplyShield AI", icon: "⊕", group: "modules" },
  { href: "/modules/defence-ops",     label: "DefenceOps Hub",  icon: "⊞", group: "modules" },
  { href: "/modules/risk-register",   label: "Risk Register",   icon: "⊘", group: "modules" },
  { href: "/modules/esg",             label: "ESG Compass",     icon: "⊗", group: "modules" },
  { href: "/modules/procurement",     label: "Procurement",     icon: "⊜", group: "modules" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router   = useRouter();
  const [user, setUser]       = useState<{ name: string; role: string } | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session")
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.authenticated) setUser({ name: d.name, role: d.role }); });
  }, []);

  const logout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    router.push("/login");
  };

  const Sidebar = ({ mobile = false }: { mobile?: boolean }) => (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Logo */}
      <div style={{ padding: "24px 20px 16px", borderBottom: "1px solid var(--border-dim)" }}>
        <Link href="/" style={{ textDecoration: "none" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 10, flexShrink: 0,
              background: "linear-gradient(135deg,#FF9F68,#FF5D8F)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 13, color: "#fff", fontFamily: "var(--font-mono)", fontWeight: 700,
              boxShadow: "0 4px 16px rgba(255,93,143,0.35)",
            }}>SS</div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "var(--text-primary)", fontFamily: "var(--font-display)", lineHeight: 1.2 }}>SupplyShield</div>
              <div style={{ fontSize: 9, color: "var(--text-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.08em" }}>× DEFENCEOPS PRO</div>
            </div>
          </div>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: "var(--risk-low)", fontFamily: "var(--font-mono)" }}>
          <span className="pulse-dot green" style={{ width: 5, height: 5 }} />
          SYSTEMS NOMINAL
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: "auto", padding: "16px 12px" }}>
        {[{ key: "main", label: "PLATFORM" }, { key: "modules", label: "MODULES" }].map(g => (
          <div key={g.key} style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 9, color: "var(--text-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.12em", padding: "0 8px", marginBottom: 6 }}>
              {g.label}
            </div>
            {NAV_ITEMS.filter(n => n.group === g.key).map(item => {
              const active = pathname === item.href || (pathname.startsWith(item.href) && item.href !== "/");
              return (
                <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}
                  style={{ textDecoration: "none", display: "block", marginBottom: 2 }}>
                  <motion.div whileHover={{ x: 2 }}
                    style={{
                      display: "flex", alignItems: "center", gap: 10,
                      padding: "9px 10px", borderRadius: 8, fontSize: 13,
                      background: active ? "rgba(59,130,246,0.12)" : "transparent",
                      color: active ? "var(--accent-blue)" : "var(--text-secondary)",
                      borderLeft: `2px solid ${active ? "var(--accent-blue)" : "transparent"}`,
                      fontWeight: active ? 500 : 400, transition: "all 0.15s",
                    }}
                  >
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, flexShrink: 0 }}>{item.icon}</span>
                    {item.label}
                  </motion.div>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User / logout */}
      <div style={{ padding: "14px 16px", borderTop: "1px solid var(--border-dim)" }}>
        {user && (
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)" }}>{user.name}</div>
            <div style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{user.role}</div>
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>v2.2.0 · SQLite</div>
          <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
            onClick={logout}
            style={{
              fontSize: 10, fontFamily: "var(--font-mono)", padding: "4px 10px",
              borderRadius: 6, cursor: "pointer",
              background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
              color: "#EF4444", letterSpacing: "0.06em",
            }}>
            LOGOUT
          </motion.button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg-base)" }}>
      {/* Desktop sidebar */}
      <aside style={{
        display: "none", position: "fixed", left: 0, top: 0,
        width: 240, height: "100vh", zIndex: 50, flexDirection: "column",
        background: "var(--bg-surface)", borderRight: "1px solid var(--border-dim)",
      }}
        className="lg:flex"
      >
        <Sidebar />
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden" style={{
        position: "fixed", top: 0, left: 0, right: 0, height: 52, zIndex: 50,
        background: "var(--bg-surface)", borderBottom: "1px solid var(--border-dim)",
        display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px",
      }}>
        <span style={{ fontSize: 14, fontWeight: 800, color: "var(--text-primary)", fontFamily: "var(--font-display)" }}>SS×DO</span>
        <button onClick={() => setMobileOpen(o => !o)}
          style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer", fontSize: 20 }}>
          ☰
        </button>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 55 }} />
            <motion.div initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              style={{
                position: "fixed", left: 0, top: 0, bottom: 0, width: 260, zIndex: 60,
                background: "var(--bg-surface)", borderRight: "1px solid var(--border-dim)",
              }}>
              <Sidebar mobile />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <main style={{ flex: 1, marginLeft: 0, paddingTop: 0 }} className="lg:ml-[240px]">
        <div className="pt-[52px] lg:pt-0">
          {children}
        </div>
      </main>
    </div>
  );
}
