"use client";
import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"var(--bg-elevated)", border:"1px solid var(--border-mid)", borderRadius:8, padding:"10px 14px", fontSize:12, fontFamily:"Space Mono, monospace" }}>
      {label && <div style={{ color:"var(--text-primary)", marginBottom:4 }}>{label}</div>}
      {payload.map((p: any, i: number) => <div key={i} style={{ color:p.color||"var(--text-secondary)" }}>{p.name}: {p.value}</div>)}
    </div>
  );
};

export default function ESGPage() {
  const [data, setData] = useState<any>(null);
  const [selected, setSelected] = useState<string|null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetch("/api/data").then(r=>r.json()).then(d=>{ setData(d); setLoading(false); }); }, []);
  if (loading) return <div className="flex items-center justify-center min-h-screen"><div style={{ fontFamily:"var(--font-mono)", color:"var(--text-muted)" }}>LOADING ESG DATA...</div></div>;

  const { suppliers } = data;

  // ESG computed metrics
  const avgEsg = Math.round(suppliers.reduce((a:number,s:any)=>a+(s.esg_score??s.esgScore),0)/suppliers.length);
  const excellent = suppliers.filter((s:any)=>(s.esg_score??s.esgScore)>=75).length;
  const poor = suppliers.filter((s:any)=>(s.esg_score??s.esgScore)<40).length;
  const totalCarbon = suppliers.reduce((a:number,s:any)=>a+(s.carbon_footprint??s.carbonFootprint??0),0);

  // ESG sorted
  const sorted = [...suppliers].sort((a:any,b:any)=>(b.esg_score??b.esgScore)-(a.esg_score??a.esgScore));

  // Carbon by category
  const catCarbon: Record<string,number> = {};
  suppliers.forEach((s:any)=>{ catCarbon[s.category]=(catCarbon[s.category]||0)+(s.carbon_footprint??s.carbonFootprint??0)/1000; });
  const carbonChart = Object.entries(catCarbon).map(([cat,tons])=>({ cat, tons:Math.round(tons) })).sort((a,b)=>b.tons-a.tons);

  // Selected supplier for radar
  const selectedSupplier = selected ? suppliers.find((s:any)=>s.id===selected) : null;
  const radarData = selectedSupplier ? [
    { metric:"ESG Score", value:selectedSupplier.esg_score??selectedSupplier.esgScore },
    { metric:"Reliability", value:selectedSupplier.reliability_score??selectedSupplier.reliabilityScore },
    { metric:"OTD Score", value:selectedSupplier.on_time_delivery??selectedSupplier.onTimeDelivery },
    { metric:"Quality ×20", value:Math.min(100,(selectedSupplier.quality_rating??selectedSupplier.qualityRating)*20) },
    { metric:"Risk Inverse", value:100-(selectedSupplier.risk_score??selectedSupplier.riskScore) },
  ] : null;

  const esgColor = (v:number) => v>=75?"var(--risk-low)":v>=60?"var(--accent-cyan)":v>=40?"var(--risk-medium)":"var(--risk-critical)";

  const CARBON_COLORS = ["#F97316","#EF4444","#8B5CF6","#F59E0B","#3B82F6","#06B6D4"];

  return (
    <div className="min-h-screen p-6 lg:p-8 pt-20 lg:pt-8" style={{ background:"var(--bg-base)" }}>
      <div className="mb-6">
        <div style={{ fontFamily:"var(--font-mono)", fontSize:10, color:"var(--text-muted)", letterSpacing:"0.12em" }}>MODULE 04</div>
        <h1 style={{ fontFamily:"var(--font-display)", fontSize:28, fontWeight:800, margin:"4px 0" }}>ESG Compass</h1>
        <p style={{ color:"var(--text-secondary)", fontSize:14 }}>Environmental · Social · Governance scoring · Carbon footprint tracking · CSRD-aligned supplier assessment</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label:"Portfolio ESG Avg", value:avgEsg, unit:"/100", color:"var(--accent-green)" },
          { label:"Excellent Suppliers", value:excellent, unit:" (≥75)", color:"var(--risk-low)" },
          { label:"Poor ESG Suppliers", value:poor, unit:" (<40)", color:"var(--risk-critical)" },
          { label:"Total Carbon Footprint", value:`${Math.round(totalCarbon/1000)}K`, unit:"tons CO₂e/yr", color:"var(--risk-medium)" },
        ].map(k=>(
          <div key={k.label} className="stat-card">
            <div style={{ fontSize:10, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:6 }}>{k.label}</div>
            <div style={{ fontFamily:"var(--font-display)", fontSize:24, fontWeight:800, color:k.color }}>
              {k.value}<span style={{ fontSize:13, fontWeight:400, color:"var(--text-muted)" }}>{k.unit}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        {/* Carbon by category */}
        <div className="card p-5">
          <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>SCOPE 3 CARBON</div>
          <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>CO₂e by Supplier Category (Ktons/yr)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={carbonChart}>
              <XAxis dataKey="cat" tick={{ fill:"#4B607A", fontSize:10 }} />
              <YAxis tick={{ fill:"#4B607A", fontSize:10 }} unit="kt" />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="tons" name="CO₂e (Ktons)" radius={[4,4,0,0]}>
                {carbonChart.map((_,i)=><Cell key={i} fill={CARBON_COLORS[i%CARBON_COLORS.length]}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 p-3 rounded-lg" style={{ background:"rgba(16,185,129,0.06)", border:"1px solid rgba(16,185,129,0.15)" }}>
            <div style={{ fontSize:11, color:"var(--accent-green)", fontFamily:"var(--font-mono)", marginBottom:2 }}>CSRD 2026 READINESS</div>
            <div style={{ fontSize:12, color:"var(--text-secondary)" }}>
              {suppliers.filter((s:any)=>(s.esg_score??s.esgScore)>=60).length} of {suppliers.length} suppliers meet EU CSRD threshold (ESG ≥60). 
              Action required for {suppliers.filter((s:any)=>(s.esg_score??s.esgScore)<60).length} suppliers.
            </div>
          </div>
        </div>

        {/* Radar for selected supplier */}
        <div className="card p-5">
          <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>SUPPLIER PROFILE RADAR</div>
          <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 8px" }}>Select supplier to analyze</h3>
          <select
            className="w-full mb-4 px-3 py-2 rounded-lg text-sm"
            style={{ background:"var(--bg-surface)", border:"1px solid var(--border-mid)", color:"var(--text-primary)", fontFamily:"var(--font-body)" }}
            value={selected||""}
            onChange={e=>setSelected(e.target.value||null)}
          >
            <option value="">— Choose Supplier —</option>
            {sorted.map((s:any)=><option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {radarData && selectedSupplier ? (
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(99,142,255,0.1)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill:"#94A3B8", fontSize:10 }} />
                <PolarRadiusAxis domain={[0,100]} tick={false} axisLine={false} />
                <Radar name={selectedSupplier.name} dataKey="value" stroke={esgColor(selectedSupplier.esg_score??selectedSupplier.esgScore)} fill={esgColor(selectedSupplier.esg_score??selectedSupplier.esgScore)} fillOpacity={0.2} strokeWidth={2} />
                <Tooltip content={<CustomTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-40" style={{ color:"var(--text-muted)", fontSize:13 }}>
              Select a supplier above to view radar profile
            </div>
          )}
        </div>
      </div>

      {/* ESG Leaderboard */}
      <div className="card p-5">
        <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em", marginBottom:2 }}>ESG LEADERBOARD</div>
        <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, marginBottom:12 }}>All Suppliers — ESG Ranking</h3>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>#</th><th>SUPPLIER</th><th>COUNTRY</th><th>CATEGORY</th><th>ESG SCORE</th><th>CARBON (tons/yr)</th><th>OTD%</th><th>TIER</th><th>RISK SCORE</th></tr></thead>
            <tbody>
              {sorted.map((s:any,idx:number)=>{
                const esg = s.esg_score??s.esgScore;
                const carbon = s.carbon_footprint??s.carbonFootprint??0;
                return (
                  <tr key={s.id}>
                    <td style={{ fontFamily:"var(--font-mono)", fontSize:11, color:idx<3?"var(--risk-low)":"var(--text-muted)", fontWeight:idx<3?700:400 }}>{idx+1}</td>
                    <td style={{ color:"var(--text-primary)", fontWeight:500 }}>{s.name}</td>
                    <td style={{ color:"var(--text-muted)", fontSize:12 }}>{s.country}</td>
                    <td><span className="badge badge-active" style={{ textTransform:"capitalize" }}>{s.category}</span></td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span style={{ fontFamily:"var(--font-mono)", fontWeight:700, color:esgColor(esg), minWidth:28 }}>{esg}</span>
                        <div className="progress-bar" style={{ width:60 }}>
                          <div className="progress-fill" style={{ width:`${esg}%`, background:esgColor(esg) }} />
                        </div>
                      </div>
                    </td>
                    <td style={{ fontFamily:"var(--font-mono)", color:carbon>50000?"var(--risk-high)":carbon>20000?"var(--risk-medium)":"var(--risk-low)", fontSize:12 }}>
                      {carbon.toLocaleString()}
                    </td>
                    <td style={{ fontFamily:"var(--font-mono)", color:"var(--text-secondary)" }}>{s.on_time_delivery??s.onTimeDelivery}%</td>
                    <td style={{ fontFamily:"var(--font-mono)", color:"var(--text-secondary)" }}>T{s.tier}</td>
                    <td style={{ fontFamily:"var(--font-mono)", color:(s.risk_score??s.riskScore)>=70?"var(--risk-critical)":(s.risk_score??s.riskScore)>=50?"var(--risk-high)":"var(--risk-low)" }}>
                      {s.risk_score??s.riskScore}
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
