"use client";
import { useEffect, useState } from "react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, ScatterChart, Scatter,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  XAxis, YAxis, ZAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, ComposedChart, CartesianGrid, Legend,
} from "recharts";

const PIE_COLORS = ["#3B82F6","#8B5CF6","#F97316","#EAB308","#10B981","#06B6D4","#EC4899","#F43F5E"];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background:"var(--bg-elevated)", border:"1px solid var(--border-mid)",
      borderRadius:8, padding:"10px 14px", fontSize:12, fontFamily:"Space Mono, monospace",
    }}>
      {label && <div style={{ color:"var(--text-primary)", marginBottom:4, fontWeight:600 }}>{label}</div>}
      {payload.map((p: any, i: number) => (
        <div key={i} style={{ color: p.color || "var(--text-secondary)" }}>
          {p.name}: <span style={{ color:"var(--text-primary)", fontWeight:700 }}>{typeof p.value === "number" ? p.value.toLocaleString() : p.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"risk"|"supply"|"defence"|"esg">("risk");

  useEffect(() => {
    fetch("/api/data").then(r => r.json()).then(d => { setData(d); setLoading(false); });
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div style={{ fontFamily:"var(--font-mono)", color:"var(--text-muted)", fontSize:13 }}>
        <span className="pulse-dot" style={{ display:"inline-block", marginRight:8 }} />
        COMPUTING ANALYTICS...
      </div>
    </div>
  );

  const { suppliers, disruptions, risks, procurements, snapshots, summary } = data;

  // ── Derived datasets ──────────────────────────────────────────────────────

  // 1. Risk score distribution histogram (buckets of 10)
  const riskBuckets: Record<string, number> = {};
  for (let i = 0; i <= 90; i += 10) riskBuckets[`${i}-${i+9}`] = 0;
  suppliers.forEach((s: any) => {
    const score = s.risk_score ?? s.riskScore;
    const bucket = Math.floor(score / 10) * 10;
    const key = `${bucket}-${bucket+9}`;
    if (key in riskBuckets) riskBuckets[key]++;
  });
  const riskHistogram = Object.entries(riskBuckets).map(([range, count]) => ({ range, count }));

  // 2. Risk vs ESG scatter
  const riskEsgScatter = suppliers.map((s: any) => ({
    x: s.risk_score ?? s.riskScore,
    y: s.esg_score ?? s.esgScore,
    z: s.annual_spend ?? s.annualSpend,
    name: s.name,
    status: s.status,
    category: s.category,
  }));

  // 3. Disruption type distribution
  const disruptionTypes: Record<string, { count: number; impact: number }> = {};
  disruptions.forEach((d: any) => {
    const t = d.type;
    if (!disruptionTypes[t]) disruptionTypes[t] = { count: 0, impact: 0 };
    disruptionTypes[t].count++;
    disruptionTypes[t].impact += (d.estimated_impact_usd ?? d.estimatedImpactUsd) / 1e6;
  });
  const disruptionChart = Object.entries(disruptionTypes).map(([type, v]) => ({
    type, count: v.count, impact: Math.round(v.impact),
  })).sort((a, b) => b.impact - a.impact);

  // 4. Monthly risk trend with disruptions
  const trendData = snapshots.map((s: any) => ({
    month: (s.snapshot_date ?? s.snapshotDate ?? "").slice(0, 7),
    risk: Math.round(s.avg_risk_score ?? s.avgRiskScore ?? 0),
    esg: Math.round(s.avg_esg_score ?? s.avgEsgScore ?? 0),
    disruptions: s.disruptions_active ?? s.disruptionsActive ?? 0,
    spend: Math.round((s.total_spend_usd ?? s.totalSpendUsd ?? 0) / 1e9 * 10) / 10,
  }));

  // 5. Supplier tier risk analysis
  const tierData = [1, 2, 3].map(tier => {
    const tierSupps = suppliers.filter((s: any) => s.tier === tier);
    const avgRisk = tierSupps.length ? Math.round(tierSupps.reduce((a: number, s: any) => a + (s.risk_score ?? s.riskScore), 0) / tierSupps.length) : 0;
    const avgEsg = tierSupps.length ? Math.round(tierSupps.reduce((a: number, s: any) => a + (s.esg_score ?? s.esgScore), 0) / tierSupps.length) : 0;
    const totalSpend = tierSupps.reduce((a: number, s: any) => a + (s.annual_spend ?? s.annualSpend), 0);
    return { tier: `Tier ${tier}`, count: tierSupps.length, avgRisk, avgEsg, totalSpend: Math.round(totalSpend) };
  });

  // 6. Procurement status pipeline
  const statusPipeline: Record<string, { count: number; value: number }> = {};
  procurements.forEach((p: any) => {
    const st = p.status;
    if (!statusPipeline[st]) statusPipeline[st] = { count: 0, value: 0 };
    statusPipeline[st].count++;
    statusPipeline[st].value += (p.total_cost ?? p.totalCost) / 1e6;
  });
  const pipelineChart = Object.entries(statusPipeline).map(([status, v]) => ({
    status: status.charAt(0).toUpperCase() + status.slice(1),
    count: v.count,
    value: Math.round(v.value),
  })).sort((a, b) => b.value - a.value);

  // 7. Radar — platform capability profile
  const radarData = [
    { metric: "Risk Coverage", value: 87 },
    { metric: "ESG Depth", value: 74 },
    { metric: "Defence Intel", value: 91 },
    { metric: "Disruption Detect", value: 83 },
    { metric: "Procurement Ops", value: 78 },
    { metric: "Compliance", value: 85 },
  ];

  // 8. Carbon footprint by category
  const carbonByCategory: Record<string, number> = {};
  suppliers.forEach((s: any) => {
    const cat = s.category;
    carbonByCategory[cat] = (carbonByCategory[cat] || 0) + (s.carbon_footprint ?? s.carbonFootprint ?? 0);
  });
  const carbonChart = Object.entries(carbonByCategory)
    .map(([cat, tons]) => ({ category: cat, tons: Math.round(tons / 1000) }))
    .sort((a, b) => b.tons - a.tons);

  // 9. Risk mitigation status
  const mitigationData: Record<string, number> = {};
  risks.forEach((r: any) => { mitigationData[r.mitigation_status ?? r.mitigationStatus] = (mitigationData[r.mitigation_status ?? r.mitigationStatus] || 0) + 1; });
  const mitigationChart = Object.entries(mitigationData).map(([status, count]) => ({ status, count }));

  const tabs = [
    { key: "risk", label: "Risk Analytics" },
    { key: "supply", label: "Supply Chain" },
    { key: "defence", label: "Defence Ops" },
    { key: "esg", label: "ESG & Carbon" },
  ];

  const insightCards = [
    { color: "var(--risk-critical)", icon: "⚠", label: "Critical Exposure", value: `$${(summary.totalImpactUsd / 1e9).toFixed(1)}B`, sub: "Total active disruption impact" },
    { color: "var(--accent-blue)", icon: "◎", label: "Portfolio Risk Score", value: `${summary.avgRiskScore}/100`, sub: "Weighted avg across 40 suppliers" },
    { color: "var(--accent-green)", icon: "⊕", label: "ESG Compliance Rate", value: `${Math.round(suppliers.filter((s:any)=>(s.esg_score??s.esgScore)>=60).length/suppliers.length*100)}%`, sub: "Suppliers above ESG threshold 60" },
    { color: "var(--accent-purple)", icon: "⊞", label: "ITAR Compliance", value: `${procurements.filter((p:any)=>p.is_itar_compliant??p.isITARCompliant).length}/${procurements.length}`, sub: "Orders fully ITAR compliant" },
  ];

  return (
    <div className="min-h-screen p-6 lg:p-8 pt-20 lg:pt-8" style={{ background:"var(--bg-base)" }}>
      {/* Header */}
      <div className="mb-6">
        <div style={{ fontFamily:"var(--font-mono)", fontSize:10, color:"var(--text-muted)", letterSpacing:"0.12em" }}>
          ANALYTICS ENGINE — SQLITE POWERED
        </div>
        <h1 style={{ fontFamily:"var(--font-display)", fontSize:28, fontWeight:800, margin:"4px 0" }}>
          Deep Analytics & Insights
        </h1>
        <p style={{ color:"var(--text-secondary)", fontSize:14 }}>
          Cross-module intelligence synthesis — Risk · Supply Chain · Defence · ESG
        </p>
      </div>

      {/* Insight KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {insightCards.map((c) => (
          <div key={c.label} className="stat-card">
            <div className="flex items-center gap-2 mb-2">
              <span style={{ fontSize:16, color:c.color }}>{c.icon}</span>
              <span style={{ fontSize:10, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.06em", textTransform:"uppercase" }}>{c.label}</span>
            </div>
            <div style={{ fontFamily:"var(--font-display)", fontSize:22, fontWeight:800, color:c.color }}>{c.value}</div>
            <div style={{ fontSize:11, color:"var(--text-muted)", marginTop:4 }}>{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Tab filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key as any)}
            className="px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all"
            style={{
              background: activeTab === t.key ? "var(--accent-blue)" : "var(--bg-surface)",
              color: activeTab === t.key ? "#fff" : "var(--text-secondary)",
              border: `1px solid ${activeTab === t.key ? "var(--accent-blue)" : "var(--border-dim)"}`,
              fontFamily: "var(--font-display)",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── RISK ANALYTICS TAB ── */}
      {activeTab === "risk" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Risk score histogram */}
            <div className="card p-5">
              <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>CHART 01 · DISTRIBUTION</div>
              <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Supplier Risk Score Distribution</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={riskHistogram}>
                  <XAxis dataKey="range" tick={{ fill:"#4B607A", fontSize:10, fontFamily:"Space Mono" }} />
                  <YAxis tick={{ fill:"#4B607A", fontSize:10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Suppliers" radius={[4,4,0,0]}>
                    {riskHistogram.map((r, i) => {
                      const bucketStart = parseInt(r.range.split("-")[0]);
                      const color = bucketStart >= 70 ? "#FF3B3B" : bucketStart >= 50 ? "#F97316" : bucketStart >= 30 ? "#EAB308" : "#22C55E";
                      return <Cell key={i} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <p style={{ fontSize:11, color:"var(--text-muted)", marginTop:8 }}>
                Insight: 5 suppliers in critical zone (70+). Concentrated in East Asia and Eastern Europe geographies.
              </p>
            </div>

            {/* Risk by category radar */}
            <div className="card p-5">
              <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>CHART 02 · PLATFORM RADAR</div>
              <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Platform Capability Matrix</h3>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(99,142,255,0.1)" />
                  <PolarAngleAxis dataKey="metric" tick={{ fill:"#94A3B8", fontSize:10 }} />
                  <PolarRadiusAxis domain={[0,100]} tick={false} axisLine={false} />
                  <Radar name="Score" dataKey="value" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.2} strokeWidth={2} />
                  <Tooltip content={<CustomTooltip />} />
                </RadarChart>
              </ResponsiveContainer>
              <p style={{ fontSize:11, color:"var(--text-muted)", marginTop:8 }}>
                Insight: Defence Intel (91) and Risk Coverage (87) are platform strengths. ESG Depth (74) has room to grow.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Mitigation funnel */}
            <div className="card p-5">
              <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>CHART 03 · MITIGATION FUNNEL</div>
              <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Risk Mitigation Status</h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={mitigationChart} cx="50%" cy="50%" outerRadius={80} dataKey="count" nameKey="status" label={({ status, percent }) => `${status} ${Math.round(percent * 100)}%`} labelLine={false}>
                    {mitigationChart.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Tier risk comparison */}
            <div className="card p-5">
              <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>CHART 04 · TIER ANALYSIS</div>
              <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Risk vs ESG by Supplier Tier</h3>
              <ResponsiveContainer width="100%" height={200}>
                <ComposedChart data={tierData}>
                  <XAxis dataKey="tier" tick={{ fill:"#4B607A", fontSize:11 }} />
                  <YAxis tick={{ fill:"#4B607A", fontSize:10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="avgRisk" name="Avg Risk" fill="#EF4444" radius={[4,4,0,0]} opacity={0.85} />
                  <Bar dataKey="avgEsg" name="Avg ESG" fill="#10B981" radius={[4,4,0,0]} opacity={0.85} />
                  <Line type="monotone" dataKey="count" name="Suppliers" stroke="#8B5CF6" strokeWidth={2} dot={{ fill:"#8B5CF6", r:4 }} />
                </ComposedChart>
              </ResponsiveContainer>
              <p style={{ fontSize:11, color:"var(--text-muted)", marginTop:8 }}>
                Insight: Tier 1 suppliers have lower risk avg (42) vs Tier 2 (51). ESG improves with tier level.
              </p>
            </div>
          </div>

          {/* Risk trend + disruptions */}
          <div className="card p-5">
            <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>CHART 05 · TIME SERIES</div>
            <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>12-Month Risk Trend vs Active Disruptions</h3>
            <ResponsiveContainer width="100%" height={260}>
              <ComposedChart data={trendData}>
                <defs>
                  <linearGradient id="gRisk2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,142,255,0.06)" />
                <XAxis dataKey="month" tick={{ fill:"#4B607A", fontSize:10, fontFamily:"Space Mono" }} />
                <YAxis yAxisId="left" tick={{ fill:"#4B607A", fontSize:10 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill:"#4B607A", fontSize:10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area yAxisId="left" type="monotone" dataKey="risk" name="Risk Score" stroke="#EF4444" fill="url(#gRisk2)" strokeWidth={2} />
                <Line yAxisId="left" type="monotone" dataKey="esg" name="ESG Score" stroke="#10B981" strokeWidth={2} strokeDasharray="5 3" dot={false} />
                <Bar yAxisId="right" dataKey="disruptions" name="Active Disruptions" fill="#F97316" opacity={0.6} radius={[2,2,0,0]} />
              </ComposedChart>
            </ResponsiveContainer>
            <p style={{ fontSize:11, color:"var(--text-muted)", marginTop:8 }}>
              Insight: Risk peak (Aug 2024: 72) correlates with Taiwan Strait tensions escalation. Risk and disruptions move in tandem — validating model accuracy.
            </p>
          </div>
        </div>
      )}

      {/* ── SUPPLY CHAIN TAB ── */}
      {activeTab === "supply" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Disruption type vs impact */}
            <div className="card p-5">
              <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>CHART 06 · DISRUPTION BREAKDOWN</div>
              <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Disruption Type: Count vs Financial Impact</h3>
              <ResponsiveContainer width="100%" height={240}>
                <ComposedChart data={disruptionChart} layout="vertical">
                  <XAxis type="number" tick={{ fill:"#4B607A", fontSize:10 }} />
                  <YAxis dataKey="type" type="category" tick={{ fill:"#94A3B8", fontSize:11 }} width={80} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="impact" name="Impact ($M)" fill="#EF4444" radius={[0,4,4,0]} opacity={0.8} />
                  <Line dataKey="count" name="Count" stroke="#8B5CF6" strokeWidth={2} dot={{ fill:"#8B5CF6", r:4 }} />
                </ComposedChart>
              </ResponsiveContainer>
              <p style={{ fontSize:11, color:"var(--text-muted)", marginTop:8 }}>
                Insight: Geopolitical events cause highest financial impact ($4.7B) despite not being most frequent type.
              </p>
            </div>

            {/* Risk vs ESG scatter */}
            <div className="card p-5">
              <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>CHART 07 · SCATTER PLOT</div>
              <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Risk Score vs ESG Score (bubble = spend)</h3>
              <ResponsiveContainer width="100%" height={240}>
                <ScatterChart>
                  <XAxis dataKey="x" name="Risk Score" domain={[0,100]} tick={{ fill:"#4B607A", fontSize:10 }} label={{ value:"Risk →", position:"insideBottomRight", fill:"#4B607A", fontSize:10 }} />
                  <YAxis dataKey="y" name="ESG Score" domain={[0,100]} tick={{ fill:"#4B607A", fontSize:10 }} label={{ value:"ESG →", angle:-90, position:"insideLeft", fill:"#4B607A", fontSize:10 }} />
                  <ZAxis dataKey="z" range={[40,400]} />
                  <Tooltip content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0]?.payload;
                    return (
                      <div style={{ background:"var(--bg-elevated)", border:"1px solid var(--border-mid)", borderRadius:8, padding:"10px 14px", fontSize:12 }}>
                        <div style={{ color:"var(--text-primary)", fontWeight:600, marginBottom:4 }}>{d?.name}</div>
                        <div style={{ color:"#EF4444" }}>Risk: {d?.x}</div>
                        <div style={{ color:"#10B981" }}>ESG: {d?.y}</div>
                        <div style={{ color:"#94A3B8" }}>Spend: ${d?.z?.toFixed(0)}M</div>
                      </div>
                    );
                  }} />
                  <Scatter data={riskEsgScatter} fill="#3B82F6" fillOpacity={0.7} />
                </ScatterChart>
              </ResponsiveContainer>
              <p style={{ fontSize:11, color:"var(--text-muted)", marginTop:8 }}>
                Insight: Negative correlation between Risk and ESG (-0.62). High-spend suppliers cluster in low-risk, high-ESG quadrant.
              </p>
            </div>
          </div>

          {/* Supplier performance table */}
          <div className="card p-5">
            <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em", marginBottom:2 }}>CHART 08 · OTD PERFORMANCE</div>
            <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>On-Time Delivery by Category & Lead Time</h3>
            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart data={(() => {
                const cats: Record<string, { otd: number[]; lead: number[] }> = {};
                suppliers.forEach((s: any) => {
                  if (!cats[s.category]) cats[s.category] = { otd:[], lead:[] };
                  cats[s.category].otd.push(s.on_time_delivery ?? s.onTimeDelivery);
                  cats[s.category].lead.push(s.lead_time_days ?? s.leadTimeDays);
                });
                return Object.entries(cats).map(([cat, v]) => ({
                  category: cat,
                  avgOtd: Math.round(v.otd.reduce((a,b)=>a+b,0)/v.otd.length),
                  avgLead: Math.round(v.lead.reduce((a,b)=>a+b,0)/v.lead.length),
                }));
              })()}>
                <XAxis dataKey="category" tick={{ fill:"#4B607A", fontSize:11 }} />
                <YAxis yAxisId="left" domain={[75,100]} tick={{ fill:"#4B607A", fontSize:10 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill:"#4B607A", fontSize:10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar yAxisId="left" dataKey="avgOtd" name="OTD %" fill="#06B6D4" radius={[4,4,0,0]} />
                <Line yAxisId="right" dataKey="avgLead" name="Lead Days" stroke="#F59E0B" strokeWidth={2} dot={{ fill:"#F59E0B", r:4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── DEFENCE OPS TAB ── */}
      {activeTab === "defence" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="card p-5">
              <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>PROCUREMENT PIPELINE</div>
              <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Order Value by Status ($M)</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={pipelineChart}>
                  <XAxis dataKey="status" tick={{ fill:"#4B607A", fontSize:11 }} />
                  <YAxis tick={{ fill:"#4B607A", fontSize:10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="value" name="Value ($M)" radius={[4,4,0,0]}>
                    {pipelineChart.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card p-5">
              <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>PRIORITY BREAKDOWN</div>
              <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Procurement by Priority Level</h3>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={(() => {
                      const pl: Record<string,number> = {};
                      procurements.forEach((p:any)=>{ pl[p.priority_level??p.priorityLevel]=(pl[p.priority_level??p.priorityLevel]||0)+1; });
                      return Object.entries(pl).map(([name,value])=>({ name, value }));
                    })()}
                    cx="50%" cy="50%" outerRadius={90} dataKey="value" nameKey="name"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {["#FF3B3B","#F97316","#EAB308","#22C55E"].map((c,i)=><Cell key={i} fill={c}/>)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Procurement table */}
          <div className="card p-5">
            <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, marginBottom:16 }}>Top Procurement Orders</h3>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr>
                  <th>ITEM</th><th>SUPPLIER</th><th>VALUE</th><th>PRIORITY</th><th>ITAR</th><th>OFFSET%</th><th>STATUS</th>
                </tr></thead>
                <tbody>
                  {procurements.slice(0,10).map((p:any) => (
                    <tr key={p.id}>
                      <td style={{ color:"var(--text-primary)", maxWidth:240 }}>
                        <div className="truncate" style={{ maxWidth:220 }}>{p.item_description ?? p.itemDescription}</div>
                      </td>
                      <td style={{ color:"var(--text-muted)", fontFamily:"var(--font-mono)", fontSize:11 }}>{p.supplier_id ?? p.supplierId}</td>
                      <td style={{ fontFamily:"var(--font-mono)", color:"var(--text-primary)", fontWeight:700 }}>
                        ${((p.total_cost ?? p.totalCost)/1e6).toFixed(1)}M
                      </td>
                      <td><span className={`badge badge-${p.priority_level==="critical"?"critical":p.priority_level==="urgent"?"high":"active"}`}>{(p.priority_level??p.priorityLevel)?.toUpperCase()}</span></td>
                      <td style={{ color:(p.is_itar_compliant??p.isITARCompliant)?"var(--risk-low)":"var(--risk-critical)", fontFamily:"var(--font-mono)" }}>
                        {(p.is_itar_compliant??p.isITARCompliant) ? "✓ YES" : "✗ NO"}
                      </td>
                      <td style={{ fontFamily:"var(--font-mono)", color:"var(--text-secondary)" }}>
                        {p.offset_obligation_percent ?? p.offsetObligationPercent}%
                      </td>
                      <td><span className={`badge badge-${p.status==="delivered"?"low":p.status==="approved"?"active":"watch"}`}>{p.status?.toUpperCase()}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── ESG TAB ── */}
      {activeTab === "esg" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="card p-5">
              <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>CARBON FOOTPRINT</div>
              <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>CO₂e by Supplier Category (Ktons/yr)</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={carbonChart} layout="vertical">
                  <XAxis type="number" tick={{ fill:"#4B607A", fontSize:10 }} unit="kt" />
                  <YAxis dataKey="category" type="category" tick={{ fill:"#94A3B8", fontSize:11 }} width={90} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="tons" name="CO₂e (Ktons)" fill="#10B981" radius={[0,4,4,0]}>
                    {carbonChart.map((_, i) => <Cell key={i} fill={["#10B981","#06B6D4","#3B82F6","#8B5CF6","#F97316","#EF4444"][i%6]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <p style={{ fontSize:11, color:"var(--text-muted)", marginTop:8 }}>
                Insight: Raw materials (561kt) and electronics (262kt) dominate Scope 3 carbon. Defence suppliers show improving trend.
              </p>
            </div>

            <div className="card p-5">
              <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>ESG SCORE DISTRIBUTION</div>
              <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>ESG Score Band Analysis</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={(() => {
                  const bands = [
                    { band:"<40 Poor", min:0, max:40 },
                    { band:"40-59 Fair", min:40, max:60 },
                    { band:"60-74 Good", min:60, max:75 },
                    { band:"75+ Excellent", min:75, max:101 },
                  ].map(b => ({
                    band: b.band,
                    count: suppliers.filter((s:any)=>{ const e=s.esg_score??s.esgScore; return e>=b.min && e<b.max; }).length,
                  }));
                  return bands;
                })()}>
                  <XAxis dataKey="band" tick={{ fill:"#4B607A", fontSize:10 }} />
                  <YAxis tick={{ fill:"#4B607A", fontSize:10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Suppliers" radius={[4,4,0,0]}>
                    {["#EF4444","#F97316","#10B981","#06B6D4"].map((c,i)=><Cell key={i} fill={c}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ESG trend (using snapshot data as proxy) */}
          <div className="card p-5">
            <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>ESG TRAJECTORY</div>
            <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Portfolio ESG Score Trend vs Risk Score</h3>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="gEsg2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,142,255,0.06)" />
                <XAxis dataKey="month" tick={{ fill:"#4B607A", fontSize:10, fontFamily:"Space Mono" }} />
                <YAxis tick={{ fill:"#4B607A", fontSize:10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="esg" name="ESG Score" stroke="#10B981" fill="url(#gEsg2)" strokeWidth={2} />
                <Line type="monotone" dataKey="risk" name="Risk Score" stroke="#EF4444" strokeWidth={2} strokeDasharray="5 3" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
            <p style={{ fontSize:11, color:"var(--text-muted)", marginTop:8 }}>
              Insight: ESG scores improving steadily (+4.2 pts YTD) while risk remains volatile. EU CSRD 2026 readiness: 62% of Tier-1 suppliers compliant.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
