"use client";
import { useEffect, useState } from "react";
import { RadialBarChart, RadialBar, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LineChart, Line, CartesianGrid } from "recharts";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"var(--bg-elevated)", border:"1px solid var(--border-mid)", borderRadius:8, padding:"10px 14px", fontSize:12, fontFamily:"Space Mono, monospace" }}>
      {label && <div style={{ color:"var(--text-primary)", marginBottom:4 }}>{label}</div>}
      {payload.map((p: any, i: number) => <div key={i} style={{ color:p.color||"var(--text-secondary)" }}>{p.name}: {p.value}</div>)}
    </div>
  );
};

export default function SupplyShieldPage() {
  const [data, setData] = useState<any>(null);
  const [selectedDisruption, setSelectedDisruption] = useState<any>(null);
  const [scenario, setScenario] = useState({ severity: "high", probability: 70, affectedTiers: [1, 2] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/data").then(r => r.json()).then(d => { setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center min-h-screen"><div style={{ fontFamily:"var(--font-mono)", color:"var(--text-muted)" }}>LOADING SUPPLY INTELLIGENCE...</div></div>;

  const { suppliers, disruptions } = data;

  const active = disruptions.filter((d: any) => d.status === "active");
  const monitoring = disruptions.filter((d: any) => d.status === "monitoring");
  const resolved = disruptions.filter((d: any) => d.status === "resolved");

  const totalActiveImpact = active.reduce((a: number, d: any) => a + (d.estimated_impact_usd ?? d.estimatedImpactUsd), 0);

  // Monte Carlo simulation (simplified)
  const simulateMonteCarlo = () => {
    const runs = 1000;
    const results: number[] = [];
    for (let i = 0; i < runs; i++) {
      let totalImpact = 0;
      disruptions.forEach((d: any) => {
        const prob = (d.probability_percent ?? d.probabilityPercent) / 100;
        if (Math.random() < prob) {
          const impact = (d.estimated_impact_usd ?? d.estimatedImpactUsd) * (0.5 + Math.random());
          totalImpact += impact;
        }
      });
      results.push(totalImpact / 1e9);
    }
    results.sort((a, b) => a - b);
    return {
      p10: results[100].toFixed(2),
      p50: results[500].toFixed(2),
      p90: results[900].toFixed(2),
      max: results[990].toFixed(2),
    };
  };

  const mcResults = simulateMonteCarlo();

  // Risk by type
  const typeRisk: Record<string, number> = {};
  disruptions.forEach((d: any) => {
    typeRisk[d.type] = (typeRisk[d.type] || 0) + (((d.estimated_impact_usd ?? d.estimatedImpactUsd) || 0) / 1e6);
  });
  const typeData = Object.entries(typeRisk).map(([type, impact]) => ({ type, impact: Math.round(impact) }))
    .sort((a, b) => b.impact - a.impact);

  const TYPE_COLORS: Record<string,string> = {
    geopolitical:"#EF4444", climate:"#10B981", cyber:"#8B5CF6",
    financial:"#F59E0B", logistics:"#06B6D4", operational:"#F97316", regulatory:"#3B82F6"
  };

  const severityOrder: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };

  return (
    <div className="min-h-screen p-6 lg:p-8 pt-20 lg:pt-8" style={{ background:"var(--bg-base)" }}>
      {/* Header */}
      <div className="mb-6">
        <div style={{ fontFamily:"var(--font-mono)", fontSize:10, color:"var(--text-muted)", letterSpacing:"0.12em" }}>MODULE 01</div>
        <h1 style={{ fontFamily:"var(--font-display)", fontSize:28, fontWeight:800, margin:"4px 0" }}>SupplyShield AI</h1>
        <p style={{ color:"var(--text-secondary)", fontSize:14 }}>Real-time disruption detection · Geopolitical + climate signal fusion · Monte Carlo scenario simulation</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label:"Active Disruptions", value: active.length, color:"var(--risk-critical)", icon:"⚠" },
          { label:"Monitoring", value: monitoring.length, color:"var(--risk-medium)", icon:"◎" },
          { label:"Resolved (All Time)", value: resolved.length, color:"var(--risk-low)", icon:"✓" },
          { label:"Total Active Impact", value:`$${(totalActiveImpact/1e9).toFixed(1)}B`, color:"var(--risk-high)", icon:"$" },
        ].map(k => (
          <div key={k.label} className="stat-card">
            <div className="flex items-center gap-2 mb-1">
              <span style={{ fontSize:14, color:k.color }}>{k.icon}</span>
              <span style={{ fontSize:10, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.06em", textTransform:"uppercase" }}>{k.label}</span>
            </div>
            <div style={{ fontFamily:"var(--font-display)", fontSize:24, fontWeight:800, color:k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        {/* Disruption feed */}
        <div className="card p-5 lg:col-span-2">
          <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em", marginBottom:2 }}>LIVE DISRUPTION FEED</div>
          <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, marginBottom:12 }}>All Events</h3>
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {[...disruptions].sort((a: any, b: any) => (severityOrder[b.severity]||0)-(severityOrder[a.severity]||0)).map((d: any) => {
              const impact = (((d.estimated_impact_usd ?? d.estimatedImpactUsd) || 0) / 1e6);
              const prob = d.probability_percent ?? d.probabilityPercent;
              return (
                <div
                  key={d.id}
                  className="rounded-lg p-3 cursor-pointer transition-all"
                  onClick={() => setSelectedDisruption(selectedDisruption?.id === d.id ? null : d)}
                  style={{
                    background: selectedDisruption?.id === d.id ? "var(--bg-hover)" : "var(--bg-surface)",
                    border: `1px solid ${selectedDisruption?.id === d.id ? "var(--border-bright)" : "var(--border-dim)"}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className={`badge badge-${d.severity}`}>{d.severity?.toUpperCase()}</span>
                        <span className="badge badge-active" style={{ textTransform:"capitalize" }}>{d.type}</span>
                        {d.status === "active" && <span className="pulse-dot" style={{ width:6, height:6 }} />}
                      </div>
                      <div style={{ color:"var(--text-primary)", fontWeight:500, fontSize:14 }}>{d.title}</div>
                      <div style={{ color:"var(--text-muted)", fontSize:12, marginTop:2 }}>{d.affected_region ?? d.affectedRegion} · {(d.detected_at ?? d.detectedAt)?.slice(0,10)}</div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div style={{ fontFamily:"var(--font-mono)", fontWeight:700, color:"var(--risk-high)", fontSize:14 }}>${impact.toFixed(0)}M</div>
                      <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)" }}>{prob}% prob</div>
                    </div>
                  </div>
                  {selectedDisruption?.id === d.id && (
                    <div className="mt-3 pt-3" style={{ borderTop:"1px solid var(--border-dim)" }}>
                      <div style={{ fontSize:12, color:"var(--text-secondary)", lineHeight:1.6 }}>{(d.mitigation_plan ?? d.mitigationPlan) || "No mitigation plan recorded."}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <span style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)" }}>SOURCE:</span>
                        <span style={{ fontSize:11, color:"var(--accent-blue)", fontFamily:"var(--font-mono)" }}>{d.source?.toUpperCase()}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Impact by type */}
        <div className="card p-5">
          <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em", marginBottom:2 }}>RISK TOPOLOGY</div>
          <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, marginBottom:12 }}>Impact by Event Type</h3>
          <div className="space-y-3">
            {typeData.map((t) => {
              const maxImpact = typeData[0].impact;
              return (
                <div key={t.type}>
                  <div className="flex justify-between mb-1">
                    <span className="text-xs" style={{ color:"var(--text-secondary)", textTransform:"capitalize" }}>{t.type}</span>
                    <span className="text-xs font-bold" style={{ fontFamily:"var(--font-mono)", color:TYPE_COLORS[t.type]||"var(--accent-blue)" }}>${t.impact}M</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width:`${(t.impact/maxImpact)*100}%`, background:TYPE_COLORS[t.type]||"var(--accent-blue)" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Monte Carlo Simulator */}
      <div className="card p-5 mb-5">
        <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em", marginBottom:2 }}>MODULE FEATURE — SCENARIO ENGINE</div>
        <h3 style={{ fontFamily:"var(--font-display)", fontSize:20, fontWeight:700, marginBottom:4 }}>Monte Carlo Scenario Simulator</h3>
        <p style={{ fontSize:13, color:"var(--text-secondary)", marginBottom:16 }}>
          1,000-run probabilistic simulation of supply chain financial exposure across all 15 disruption events.
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          {[
            { label:"P10 (Optimistic)", value:`$${mcResults.p10}B`, desc:"10th percentile outcome", color:"var(--risk-low)" },
            { label:"P50 (Base Case)", value:`$${mcResults.p50}B`, desc:"Median expected impact", color:"var(--risk-medium)" },
            { label:"P90 (Adverse)", value:`$${mcResults.p90}B`, desc:"90th percentile outcome", color:"var(--risk-high)" },
            { label:"P99 (Tail Risk)", value:`$${mcResults.max}B`, desc:"Extreme scenario", color:"var(--risk-critical)" },
          ].map(r => (
            <div key={r.label} className="rounded-lg p-4" style={{ background:"var(--bg-surface)", border:"1px solid var(--border-dim)" }}>
              <div style={{ fontSize:10, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.06em", textTransform:"uppercase" }}>{r.label}</div>
              <div style={{ fontFamily:"var(--font-display)", fontSize:22, fontWeight:800, color:r.color, margin:"4px 0" }}>{r.value}</div>
              <div style={{ fontSize:11, color:"var(--text-muted)" }}>{r.desc}</div>
            </div>
          ))}
        </div>
        <div className="rounded-lg p-4" style={{ background:"rgba(59,130,246,0.06)", border:"1px solid rgba(59,130,246,0.15)" }}>
          <div style={{ fontSize:12, color:"var(--accent-blue)", fontFamily:"var(--font-mono)", marginBottom:4 }}>⬡ ANALYST INSIGHT</div>
          <div style={{ fontSize:13, color:"var(--text-secondary)", lineHeight:1.7 }}>
            Base case exposure of <strong style={{ color:"var(--text-primary)" }}>${mcResults.p50}B</strong> driven primarily by geopolitical risks
            in East Asia (Taiwan Strait) and Eastern Europe (Ukraine). Red Sea disruption adds persistent Tier-2 logistics exposure.
            Recommend <strong style={{ color:"var(--text-primary)" }}>increasing safety stock to 75 days</strong> for critical electronic components
            and accelerating Tier-1 supplier diversification into Southeast Asia.
          </div>
        </div>
      </div>

      {/* Supplier risk heatmap */}
      <div className="card p-5">
        <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em", marginBottom:2 }}>SUPPLIER RISK HEATMAP</div>
        <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, marginBottom:12 }}>All Suppliers — Risk Scoring</h3>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>SUPPLIER</th><th>REGION</th><th>CATEGORY</th><th>TIER</th><th>RISK SCORE</th><th>SPEND $M</th><th>OTD%</th><th>ESG</th><th>DEFENCE</th></tr></thead>
            <tbody>
              {suppliers.sort((a:any, b:any)=>(b.risk_score??b.riskScore)-(a.risk_score??a.riskScore)).map((s:any) => {
                const risk = s.risk_score ?? s.riskScore;
                const riskColor = risk>=70?"var(--risk-critical)":risk>=50?"var(--risk-high)":risk>=30?"var(--risk-medium)":"var(--risk-low)";
                return (
                  <tr key={s.id}>
                    <td style={{ color:"var(--text-primary)", fontWeight:500 }}>{s.name}</td>
                    <td style={{ color:"var(--text-muted)", fontSize:12 }}>{s.region}</td>
                    <td><span className="badge badge-active" style={{ textTransform:"capitalize" }}>{s.category}</span></td>
                    <td style={{ fontFamily:"var(--font-mono)", color:"var(--text-secondary)" }}>T{s.tier}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span style={{ fontFamily:"var(--font-mono)", fontWeight:700, color:riskColor, minWidth:28 }}>{risk}</span>
                        <div className="progress-bar" style={{ width:56 }}>
                          <div className="progress-fill" style={{ width:`${risk}%`, background:riskColor }} />
                        </div>
                      </div>
                    </td>
                    <td style={{ fontFamily:"var(--font-mono)", color:"var(--text-primary)" }}>${(s.annual_spend??s.annualSpend).toFixed(1)}</td>
                    <td style={{ fontFamily:"var(--font-mono)", color:(s.on_time_delivery??s.onTimeDelivery)>=90?"var(--risk-low)":"var(--risk-medium)" }}>
                      {s.on_time_delivery??s.onTimeDelivery}%
                    </td>
                    <td style={{ fontFamily:"var(--font-mono)", color:(s.esg_score??s.esgScore)>=70?"var(--risk-low)":(s.esg_score??s.esgScore)>=50?"var(--risk-medium)":"var(--risk-high)" }}>
                      {s.esg_score??s.esgScore}
                    </td>
                    <td style={{ color:(s.is_defence_approved??s.isDefenceApproved)?"var(--risk-low)":"var(--text-muted)", fontFamily:"var(--font-mono)", fontSize:12 }}>
                      {(s.is_defence_approved??s.isDefenceApproved) ? "✓ YES" : "—"}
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
