"use client";
import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ScatterChart, Scatter, ZAxis, CartesianGrid } from "recharts";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"var(--bg-elevated)", border:"1px solid var(--border-mid)", borderRadius:8, padding:"10px 14px", fontSize:12, fontFamily:"Space Mono, monospace" }}>
      {label && <div style={{ color:"var(--text-primary)", marginBottom:4 }}>{label}</div>}
      {payload.map((p: any, i: number) => <div key={i} style={{ color:p.color||"var(--text-secondary)" }}>{p.name}: {p.value}</div>)}
    </div>
  );
};

const MITIGATION_COLOR: Record<string,string> = { open:"#EF4444", "in-progress":"#F59E0B", mitigated:"#10B981", accepted:"#8B5CF6", monitoring:"#3B82F6" };
const CATEGORY_COLOR: Record<string,string> = { geopolitical:"#EF4444", supply:"#F97316", cyber:"#8B5CF6", financial:"#EAB308", regulatory:"#3B82F6", operational:"#06B6D4", demand:"#10B981" };

export default function RiskRegisterPage() {
  const [data, setData] = useState<any>(null);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetch("/api/data").then(r=>r.json()).then(d=>{ setData(d); setLoading(false); }); }, []);
  if (loading) return <div className="flex items-center justify-center min-h-screen"><div style={{ fontFamily:"var(--font-mono)", color:"var(--text-muted)" }}>LOADING RISK REGISTER...</div></div>;

  const { risks } = data;

  const filtered = filter === "all" ? risks : risks.filter((r:any)=>r.category===filter);
  const openCount = risks.filter((r:any)=>r.mitigation_status==="open"||r.mitigationStatus==="open").length;
  const criticalCount = risks.filter((r:any)=>(r.risk_score??r.riskScore)>=16).length;
  const avgScore = Math.round(risks.reduce((a:number,r:any)=>a+(r.risk_score??r.riskScore),0)/risks.length);

  // Risk matrix data for scatter
  const matrixData = risks.map((r:any)=>({
    x: r.likelihood,
    y: r.impact,
    z: (r.risk_score??r.riskScore)*10,
    name: r.title,
    category: r.category,
    score: r.risk_score??r.riskScore,
  }));

  // Category distribution
  const catDist: Record<string,number> = {};
  risks.forEach((r:any)=>{ catDist[r.category]=(catDist[r.category]||0)+1; });
  const catData = Object.entries(catDist).map(([cat,count])=>({ cat, count })).sort((a,b)=>b.count-a.count);

  const categories = [...new Set(risks.map((r:any)=>r.category))];

  return (
    <div className="min-h-screen p-6 lg:p-8 pt-20 lg:pt-8" style={{ background:"var(--bg-base)" }}>
      <div className="mb-6">
        <div style={{ fontFamily:"var(--font-mono)", fontSize:10, color:"var(--text-muted)", letterSpacing:"0.12em" }}>MODULE 03</div>
        <h1 style={{ fontFamily:"var(--font-display)", fontSize:28, fontWeight:800, margin:"4px 0" }}>Risk Register</h1>
        <p style={{ color:"var(--text-secondary)", fontSize:14 }}>Enterprise risk quantification · Likelihood × Impact matrix · Ownership tracking · Mitigation progress</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label:"Total Risk Items", value:risks.length, color:"var(--accent-blue)" },
          { label:"Open Risks", value:openCount, color:"var(--risk-critical)" },
          { label:"Critical (Score ≥16)", value:criticalCount, color:"var(--risk-high)" },
          { label:"Avg Risk Score", value:`${avgScore}/25`, color:"var(--risk-medium)" },
        ].map(k=>(
          <div key={k.label} className="stat-card">
            <div style={{ fontSize:10, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:6 }}>{k.label}</div>
            <div style={{ fontFamily:"var(--font-display)", fontSize:24, fontWeight:800, color:k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        {/* Risk matrix scatter */}
        <div className="card p-5">
          <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>RISK MATRIX</div>
          <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Likelihood vs Impact (bubble = risk score)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <ScatterChart margin={{ top:10, right:20, bottom:20, left:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,142,255,0.06)" />
              <XAxis dataKey="x" name="Likelihood" domain={[0,6]} ticks={[1,2,3,4,5]} label={{ value:"Likelihood →", position:"insideBottomRight", fill:"#4B607A", fontSize:10 }} tick={{ fill:"#4B607A", fontSize:10 }} />
              <YAxis dataKey="y" name="Impact" domain={[0,6]} ticks={[1,2,3,4,5]} label={{ value:"Impact ↑", angle:-90, position:"insideLeft", fill:"#4B607A", fontSize:10 }} tick={{ fill:"#4B607A", fontSize:10 }} />
              <ZAxis dataKey="z" range={[60,400]} />
              <Tooltip content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0]?.payload;
                return (
                  <div style={{ background:"var(--bg-elevated)", border:"1px solid var(--border-mid)", borderRadius:8, padding:"10px 14px", fontSize:12 }}>
                    <div style={{ color:"var(--text-primary)", fontWeight:600, marginBottom:4, maxWidth:200 }}>{d?.name}</div>
                    <div style={{ color:"#94A3B8" }}>Score: <strong style={{ color: d?.score>=16?"#EF4444":d?.score>=9?"#F97316":"#EAB308" }}>{d?.score}/25</strong></div>
                    <div style={{ color:"#94A3B8", textTransform:"capitalize" }}>Category: {d?.category}</div>
                  </div>
                );
              }} />
              <Scatter data={matrixData} fill="#3B82F6">
                {matrixData.map((d:any,i:number)=>(
                  <Cell key={i} fill={d.score>=16?"#EF4444":d.score>=9?"#F97316":"#EAB308"} fillOpacity={0.75} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2">
            {[{color:"#EF4444",label:"Critical (≥16)"},{color:"#F97316",label:"High (9-15)"},{color:"#EAB308",label:"Medium (<9)"}].map(l=>(
              <div key={l.label} className="flex items-center gap-1.5 text-xs" style={{ color:"var(--text-muted)" }}>
                <div className="w-2.5 h-2.5 rounded-full" style={{ background:l.color }} />{l.label}
              </div>
            ))}
          </div>
        </div>

        {/* Category distribution */}
        <div className="card p-5">
          <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>RISK TAXONOMY</div>
          <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Risk Count by Category</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={catData} layout="vertical">
              <XAxis type="number" tick={{ fill:"#4B607A", fontSize:10 }} />
              <YAxis dataKey="cat" type="category" tick={{ fill:"#94A3B8", fontSize:11 }} width={90} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Risk Items" radius={[0,4,4,0]}>
                {catData.map((d,i)=><Cell key={i} fill={CATEGORY_COLOR[d.cat]||"#3B82F6"}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          <div className="mt-4 space-y-1">
            <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>MITIGATION STATUS</div>
            {(()=>{
              const ms: Record<string,number> = {};
              risks.forEach((r:any)=>{ const k=r.mitigation_status??r.mitigationStatus; ms[k]=(ms[k]||0)+1; });
              return Object.entries(ms).map(([status,count])=>(
                <div key={status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-2 h-2 rounded-sm" style={{ background:MITIGATION_COLOR[status]||"#3B82F6" }}/>
                    <span style={{ color:"var(--text-secondary)", textTransform:"capitalize" }}>{status}</span>
                  </div>
                  <span style={{ fontFamily:"var(--font-mono)", fontSize:12, color:"var(--text-primary)" }}>{count}</span>
                </div>
              ));
            })()}
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {["all", ...categories].map((cat:any)=>(
          <button key={cat} onClick={()=>setFilter(cat)}
            className="px-3 py-1.5 rounded-lg text-xs transition-all"
            style={{
              background:filter===cat?(CATEGORY_COLOR[cat]||"var(--accent-blue)"):"var(--bg-surface)",
              color:filter===cat?"#fff":"var(--text-secondary)",
              border:`1px solid ${filter===cat?(CATEGORY_COLOR[cat]||"var(--accent-blue)"):"var(--border-dim)"}`,
              fontFamily:"var(--font-mono)", textTransform:"capitalize"
            }}>
            {cat}
          </button>
        ))}
      </div>

      {/* Risk register table */}
      <div className="card p-5">
        <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, marginBottom:12 }}>Risk Register — {filtered.length} Items</h3>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>ID</th><th>TITLE</th><th>CATEGORY</th><th>LIKELIHOOD</th><th>IMPACT</th><th>SCORE</th><th>OWNER</th><th>REVIEW</th><th>STATUS</th></tr></thead>
            <tbody>
              {filtered.map((r:any)=>{
                const score = r.risk_score??r.riskScore;
                const status = r.mitigation_status??r.mitigationStatus;
                const scoreColor = score>=16?"var(--risk-critical)":score>=9?"var(--risk-high)":score>=4?"var(--risk-medium)":"var(--risk-low)";
                return (
                  <tr key={r.id}>
                    <td style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--text-muted)" }}>{r.id}</td>
                    <td style={{ color:"var(--text-primary)", fontWeight:500, maxWidth:240 }}>
                      <div className="truncate" style={{ maxWidth:220 }}>{r.title}</div>
                    </td>
                    <td><span className="badge" style={{ background:`${CATEGORY_COLOR[r.category]||"#3B82F6"}18`, color:CATEGORY_COLOR[r.category]||"#3B82F6", border:`1px solid ${CATEGORY_COLOR[r.category]||"#3B82F6"}30`, textTransform:"capitalize" }}>{r.category}</span></td>
                    <td style={{ fontFamily:"var(--font-mono)", color:"var(--text-secondary)" }}>{r.likelihood}/5</td>
                    <td style={{ fontFamily:"var(--font-mono)", color:"var(--text-secondary)" }}>{r.impact}/5</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span style={{ fontFamily:"var(--font-mono)", fontWeight:800, color:scoreColor, fontSize:15 }}>{score}</span>
                        <div className="progress-bar" style={{ width:40 }}>
                          <div className="progress-fill" style={{ width:`${(score/25)*100}%`, background:scoreColor }} />
                        </div>
                      </div>
                    </td>
                    <td style={{ color:"var(--text-muted)", fontSize:12 }}>{r.owner}</td>
                    <td style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--text-muted)" }}>{r.review_date??r.reviewDate}</td>
                    <td><span className="badge" style={{ background:`${MITIGATION_COLOR[status]||"#3B82F6"}18`, color:MITIGATION_COLOR[status]||"#3B82F6", border:`1px solid ${MITIGATION_COLOR[status]||"#3B82F6"}30`, textTransform:"capitalize" }}>{status}</span></td>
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
