"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Overview", icon: "⬡", group: "main" },
  { href: "/dashboard", label: "Dashboard", icon: "◈", group: "main" },
  { href: "/analytics", label: "Analytics", icon: "◎", group: "main" },
  { href: "/modules/supply-shield", label: "SupplyShield AI", icon: "⊕", group: "modules" },
  { href: "/modules/defence-ops", label: "DefenceOps Hub", icon: "⊞", group: "modules" },
  { href: "/modules/risk-register", label: "Risk Register", icon: "⊘", group: "modules" },
  { href: "/modules/esg", label: "ESG Compass", icon: "⊗", group: "modules" },
  { href: "/modules/procurement", label: "Procurement", icon: "⊜", group: "modules" },
];

export function NavBar() {
  const pathname = usePathname();
  const groups = [
    { key: "main", label: "PLATFORM" },
    { key: "modules", label: "MODULES" },
  ];

  return (
    <>
      {/* Sidebar desktop */}
      <aside
        className="hidden lg:flex fixed left-0 top-0 h-screen w-64 flex-col z-50"
        style={{
          background: "var(--bg-surface)",
          borderRight: "1px solid var(--border-dim)",
        }}
      >
        {/* Logo */}
        <div className="p-6 pb-4" style={{ borderBottom: "1px solid var(--border-dim)" }}>
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold"
              style={{ background: "var(--accent-blue)", color: "#fff", fontFamily: "var(--font-mono)" }}
            >
              SS
            </div>
            <div>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: "var(--text-primary)", lineHeight: 1.2 }}>
                SupplyShield
              </div>
              <div style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.1em" }}>
                × DEFENCEOPS PRO
              </div>
            </div>
          </div>
          {/* Status pill */}
          <div className="mt-3 flex items-center gap-2 text-xs" style={{ color: "var(--risk-low)", fontFamily: "var(--font-mono)" }}>
            <span className="pulse-dot green" style={{ width: 6, height: 6 }} />
            SYSTEMS NOMINAL
          </div>
        </div>

        {/* Nav groups */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-6">
          {groups.map((g) => (
            <div key={g.key}>
              <div
                className="mb-2 px-2"
                style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--text-muted)", letterSpacing: "0.1em" }}
              >
                {g.label}
              </div>
              <div className="space-y-1">
                {navItems
                  .filter((n) => n.group === g.key)
                  .map((item) => {
                    const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm"
                        style={{
                          background: active ? "rgba(59, 130, 246, 0.12)" : "transparent",
                          color: active ? "var(--accent-blue)" : "var(--text-secondary)",
                          borderLeft: active ? "2px solid var(--accent-blue)" : "2px solid transparent",
                          fontWeight: active ? 500 : 400,
                        }}
                      >
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: 14 }}>{item.icon}</span>
                        {item.label}
                      </Link>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4" style={{ borderTop: "1px solid var(--border-dim)" }}>
          <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
            v2.1.0 · SQLite · Next.js 14
          </div>
          <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 4 }}>
            MBA SCM Portfolio Project
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div
        className="lg:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 h-14"
        style={{ background: "var(--bg-surface)", borderBottom: "1px solid var(--border-dim)" }}
      >
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16, color: "var(--text-primary)" }}>
          SupplyShield×DO
        </div>
        <div className="flex gap-1 overflow-x-auto">
          {navItems.slice(0, 5).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="px-2 py-1 rounded text-xs whitespace-nowrap"
              style={{
                background: pathname === item.href ? "rgba(59,130,246,0.15)" : "transparent",
                color: pathname === item.href ? "var(--accent-blue)" : "var(--text-muted)",
              }}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
