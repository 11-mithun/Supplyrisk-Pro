"use client";
import { useEffect, useState } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend,
} from "recharts";

interface DashboardData {
  suppliers: any[];
  disruptions: any[];
  risks: any[];
  procurements: any[];
  snapshots: any[];
  summary: any;
  charts: any;
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#FF3B3B", high: "#F97316", medium: "#EAB308", low: "#22C55E",
};
const STATUS_COLORS: Record<string, string> = {
  active: "#3B82F6", watch: "#EAB308", critical: "#FF3B3B", suspended: "#6B7280",
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/data").then(r => r.json()).then(d => { setData(d); setLoading(false); });
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div style={{ fontFamily: "var(--font-mono)", color: "var(--text-muted)", fontSize: 13 }}>
        <span className="pulse-dot" style={{ display: "inline-block", marginRight: 8 }} />
        LOADING INTELLIGENCE FEED...
      </div>
    </div>
  );

  if (!data) return <div className="p-12 text-red-400">Error loading data</div>;

  const { summary, charts, disruptions, risks, suppliers, snapshots, procurements } = data;

  // Prepare chart data
  const trendData = snapshots.map((s: any) => ({
    month: s.snapshot_date?.slice(0, 7) || s.snapshotDate?.slice(0, 7),
    risk: Math.round(s.avg_risk_score ?? s.avgRiskScore),
    esg: Math.round(s.avg_esg_score ?? s.avgEsgScore),
    disruptions: s.disruptions_active ?? s.disruptionsActive,
  }));

  const regionData = Object.entries(charts.supplierByRegion).map(([k, v]) => ({ name: k, value: v as number }));
  const categoryData = Object.entries(charts.spendByCategory).map(([k, v]) => ({
    name: k, spend: Math.round((v as number) * 10) / 10,
  })).sort((a, b) => b.spend - a.spend);

  const riskMatrixData = risks.slice(0, 12).map((r: any) => ({
    name: r.title?.slice(0, 28) + "...",
    score: r.risk_score ?? r.riskScore,
    likelihood: r.likelihood, impact: r.impact,
    category: r.category,
  }));

  const PIE_COLORS = ["#3B82F6","#8B5CF6","#F97316","#EAB308","#10B981","#06B6D4","#EC4899"];

  const customTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{
        background: "var(--bg-elevated)", border: "1px solid var(--border-mid)",
        borderRadius: 8, padding: "10px 14px", fontSize: 12, fontFamily: "var(--font-mono)",
      }}>
        <div style={{ color: "var(--text-primary)", marginBottom: 4 }}>{label}</div>
        {payload.map((p: any) => (
          <div key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</div>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen p-6 lg:p-8 pt-20 lg:pt-8" style={{ background: "var(--bg-base)" }}>
      {/* Header */}
      <div className="mb-8 flex items-start justify-between">
        <div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", letterSpacing: "0.12em" }}>
            COMMAND DASHBOARD
          </div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 800, margin: "4px 0" }}>
            SCM Intelligence Overview
          </h1>
          <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
            Live data — {new Date().toLocaleDateString("en-IN", { weekday:"long", year:"numeric", month:"long", day:"numeric" })}
          </div>
        </div>
        <div className="hidden lg:flex items-center gap-2 text-xs px-3 py-2 rounded-lg"
          style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)", color: "var(--risk-low)", fontFamily: "var(--font-mono)" }}>
          <span className="pulse-dot green" style={{ width: 6, height: 6 }} /> LIVE
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total Suppliers", value: summary.totalSuppliers, sub: `${summary.criticalSuppliers} critical`, color: "var(--accent-blue)" },
          { label: "Active Disruptions", value: summary.activeDisruptions, sub: `$${(summary.totalImpactUsd / 1e9).toFixed(1)}B impact`, color: "var(--risk-critical)" },
          { label: "Open Risk Items", value: summary.openRisks, sub: `${summary.criticalRisks} critical risk`, color: "var(--risk-high)" },
          { label: "Avg Risk Score", value: summary.avgRiskScore + "/100", sub: `ESG avg: ${summary.avgEsgScore}`, color: "var(--risk-medium)" },
        ].map((kpi) => (
          <div key={kpi.label} className="stat-card">
            <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 6 }}>
              {kpi.label}
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 800, color: kpi.color, lineHeight: 1.1 }}>
              {kpi.value}
            </div>
            <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        {/* Risk trend */}
        <div className="card p-5 lg:col-span-2">
          <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.08em", marginBottom: 2 }}>
            RISK TREND — 12 MONTHS
          </div>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
            Avg Risk Score vs ESG Score
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="gRisk" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gEsg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fill: "#4B607A", fontSize: 10, fontFamily: "Space Mono" }} />
              <YAxis tick={{ fill: "#4B607A", fontSize: 10, fontFamily: "Space Mono" }} />
              <Tooltip content={customTooltip} />
              <Area type="monotone" dataKey="risk" stroke="#EF4444" strokeWidth={2} fill="url(#gRisk)" name="Risk Score" />
              <Area type="monotone" dataKey="esg" stroke="#10B981" strokeWidth={2} fill="url(#gEsg)" name="ESG Score" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Suppliers by region */}
        <div className="card p-5">
          <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.08em", marginBottom: 2 }}>
            SUPPLIER DISTRIBUTION
          </div>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
            By Region
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={regionData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                dataKey="value" nameKey="name" paddingAngle={2}>
                {regionData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip content={customTooltip} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {regionData.slice(0, 4).map((r, i) => (
              <div key={r.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-sm" style={{ background: PIE_COLORS[i] }} />
                  <span style={{ color: "var(--text-secondary)" }}>{r.name}</span>
                </div>
                <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{r.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        {/* Spend by category */}
        <div className="card p-5">
          <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.08em", marginBottom: 2 }}>
            ANNUAL SPEND ANALYSIS
          </div>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
            Spend by Category ($M)
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={categoryData} layout="vertical">
              <XAxis type="number" tick={{ fill: "#4B607A", fontSize: 10, fontFamily: "Space Mono" }} />
              <YAxis dataKey="name" type="category" tick={{ fill: "#94A3B8", fontSize: 11 }} width={90} />
              <Tooltip content={customTooltip} />
              <Bar dataKey="spend" name="Spend ($M)" radius={[0,4,4,0]}>
                {categoryData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Risk register heatmap */}
        <div className="card p-5">
          <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.08em", marginBottom: 2 }}>
            RISK REGISTER
          </div>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
            Top Risk Items by Score
          </h3>
          <div className="space-y-2">
            {risks.slice(0, 6).map((r: any) => {
              const score = r.risk_score ?? r.riskScore;
              const pct = (score / 25) * 100;
              const color = score >= 20 ? "var(--risk-critical)" : score >= 12 ? "var(--risk-high)" : score >= 8 ? "var(--risk-medium)" : "var(--risk-low)";
              return (
                <div key={r.id}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs truncate" style={{ color: "var(--text-secondary)", maxWidth: "75%" }}>
                      {r.title}
                    </span>
                    <span className="text-xs font-bold" style={{ fontFamily: "var(--font-mono)", color }}>{score}/25</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Disruptions Table */}
      <div className="card p-5 mb-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.08em" }}>
              DISRUPTION INTELLIGENCE FEED
            </div>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700 }}>
              Active & Monitoring Events
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs" style={{ color: "var(--risk-critical)", fontFamily: "var(--font-mono)" }}>
            <span className="pulse-dot" style={{ width: 6, height: 6 }} />
            {summary.activeDisruptions} ACTIVE
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>EVENT</th><th>TYPE</th><th>SEVERITY</th><th>REGION</th><th>IMPACT</th><th>PROB%</th><th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {disruptions.filter((d: any) => d.status !== "resolved").slice(0, 10).map((d: any) => (
                <tr key={d.id}>
                  <td style={{ color: "var(--text-primary)", fontWeight: 500, maxWidth: 280 }}>
                    <div className="truncate" style={{ maxWidth: 260 }}>{d.title}</div>
                  </td>
                  <td>
                    <span className="badge badge-active" style={{ textTransform: "capitalize" }}>{d.type}</span>
                  </td>
                  <td>
                    <span className={`badge badge-${d.severity}`}>{d.severity.toUpperCase()}</span>
                  </td>
                  <td style={{ color: "var(--text-muted)" }}>{d.affected_region ?? d.affectedRegion}</td>
                  <td style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                    ${((d.estimated_impact_usd ?? d.estimatedImpactUsd) / 1e6).toFixed(0)}M
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)", color: d.probability_percent >= 70 ? "var(--risk-high)" : "var(--text-secondary)" }}>
                    {d.probability_percent ?? d.probabilityPercent}%
                  </td>
                  <td>
                    <span className={`badge badge-${d.status === "active" ? "critical" : "watch"}`}>
                      {(d.status ?? "").toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Supplier Watch List */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.08em" }}>
              SUPPLIER WATCH LIST
            </div>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700 }}>
              High-Risk Suppliers
            </h3>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>SUPPLIER</th><th>COUNTRY</th><th>TIER</th><th>RISK SCORE</th><th>ESG</th><th>OTD%</th><th>SPEND $M</th><th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {suppliers
                .sort((a: any, b: any) => (b.risk_score ?? b.riskScore) - (a.risk_score ?? a.riskScore))
                .slice(0, 8)
                .map((s: any) => {
                  const risk = s.risk_score ?? s.riskScore;
                  const esg = s.esg_score ?? s.esgScore;
                  return (
                    <tr key={s.id}>
                      <td style={{ color: "var(--text-primary)", fontWeight: 500 }}>{s.name}</td>
                      <td style={{ color: "var(--text-muted)" }}>{s.country}</td>
                      <td style={{ fontFamily: "var(--font-mono)", color: "var(--text-secondary)" }}>T{s.tier}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: risk >= 70 ? "var(--risk-critical)" : risk >= 50 ? "var(--risk-high)" : "var(--risk-medium)" }}>
                            {risk}
                          </span>
                          <div className="progress-bar" style={{ width: 48 }}>
                            <div className="progress-fill" style={{
                              width: `${risk}%`,
                              background: risk >= 70 ? "var(--risk-critical)" : risk >= 50 ? "var(--risk-high)" : "var(--risk-medium)"
                            }} />
                          </div>
                        </div>
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", color: esg >= 70 ? "var(--risk-low)" : esg >= 50 ? "var(--risk-medium)" : "var(--risk-high)" }}>
                        {esg}
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", color: "var(--text-secondary)" }}>
                        {s.on_time_delivery ?? s.onTimeDelivery}%
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                        ${(s.annual_spend ?? s.annualSpend).toFixed(1)}
                      </td>
                      <td>
                        <span className={`badge badge-${s.status}`}>{s.status.toUpperCase()}</span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
