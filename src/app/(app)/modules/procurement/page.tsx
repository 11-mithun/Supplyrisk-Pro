"use client";
import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ComposedChart, Line, CartesianGrid } from "recharts";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"var(--bg-elevated)", border:"1px solid var(--border-mid)", borderRadius:8, padding:"10px 14px", fontSize:12, fontFamily:"Space Mono, monospace" }}>
      {label && <div style={{ color:"var(--text-primary)", marginBottom:4 }}>{label}</div>}
      {payload.map((p: any, i: number) => <div key={i} style={{ color:p.color||"var(--text-secondary)" }}>{p.name}: {p.value}</div>)}
    </div>
  );
};

const PIE_COLORS = ["#3B82F6","#8B5CF6","#F97316","#EAB308","#10B981","#06B6D4","#EC4899","#F43F5E"];

export default function ProcurementPage() {
  const [data, setData] = useState<any>(null);
  const [sort, setSort] = useState<"value"|"risk"|"esg">("value");
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetch("/api/data").then(r=>r.json()).then(d=>{ setData(d); setLoading(false); }); }, []);
  if (loading) return <div className="flex items-center justify-center min-h-screen"><div style={{ fontFamily:"var(--font-mono)", color:"var(--text-muted)" }}>LOADING SPEND DATA...</div></div>;

  const { procurements, suppliers, summary } = data;

  // Spend by category
  const catSpend: Record<string,{value:number;count:number}> = {};
  suppliers.forEach((s:any)=>{
    const cat = s.category;
    if(!catSpend[cat]) catSpend[cat]={value:0,count:0};
    catSpend[cat].value += s.annual_spend??s.annualSpend;
    catSpend[cat].count++;
  });
  const catChart = Object.entries(catSpend).map(([cat,v])=>({ cat, value:Math.round(v.value), count:v.count })).sort((a,b)=>b.value-a.value);

  // Vendor performance — join supplier with their POs
  const vendorPerf = suppliers.map((s:any)=>{
    const pos = procurements.filter((p:any)=>(p.supplier_id??p.supplierId)===s.id);
    const totalPOValue = pos.reduce((a:number,p:any)=>a+(p.total_cost??p.totalCost),0);
    return {
      name: s.name.length > 20 ? s.name.slice(0,18)+"…" : s.name,
      fullName: s.name,
      annualSpend: s.annual_spend??s.annualSpend,
      riskScore: s.risk_score??s.riskScore,
      esgScore: s.esg_score??s.esgScore,
      onTimeDelivery: s.on_time_delivery??s.onTimeDelivery,
      qualityRating: s.quality_rating??s.qualityRating,
      poCount: pos.length,
      poValue: totalPOValue,
      tier: s.tier,
      status: s.status,
      country: s.country,
      category: s.category,
    };
  });

  const sortedVendors = [...vendorPerf].sort((a,b)=>
    sort==="value" ? b.annualSpend-a.annualSpend :
    sort==="risk" ? b.riskScore-a.riskScore :
    b.esgScore-a.esgScore
  );

  // Spend concentration (top 5)
  const top5Spend = sortedVendors.slice(0,5).reduce((a:number,v)=>a+v.annualSpend,0);
  const totalSpend = sortedVendors.reduce((a:number,v)=>a+v.annualSpend,0);
  const concentration = Math.round(top5Spend/totalSpend*100);

  // Budget year breakdown for procurements
  const yearSpend: Record<number,number> = {};
  procurements.forEach((p:any)=>{ const yr=p.budget_year??p.budgetYear; yearSpend[yr]=(yearSpend[yr]||0)+(p.total_cost??p.totalCost)/1e6; });
  const yearChart = Object.entries(yearSpend).map(([yr,val])=>({ year:yr, value:Math.round(val) })).sort((a,b)=>parseInt(a.year)-parseInt(b.year));

  const statusBadge = (status:string) => {
    const colors: Record<string,string> = { active:"#3B82F6", watch:"#EAB308", critical:"#EF4444", suspended:"#6B7280" };
    return <span className="badge" style={{ background:`${colors[status]||"#3B82F6"}18`, color:colors[status]||"#3B82F6", border:`1px solid ${colors[status]||"#3B82F6"}30` }}>{status?.toUpperCase()}</span>;
  };

  return (
    <div className="min-h-screen p-6 lg:p-8 pt-20 lg:pt-8" style={{ background:"var(--bg-base)" }}>
      <div className="mb-6">
        <div style={{ fontFamily:"var(--font-mono)", fontSize:10, color:"var(--text-muted)", letterSpacing:"0.12em" }}>MODULE 05</div>
        <h1 style={{ fontFamily:"var(--font-display)", fontSize:28, fontWeight:800, margin:"4px 0" }}>Procurement Intelligence</h1>
        <p style={{ color:"var(--text-secondary)", fontSize:14 }}>Spend analytics · Vendor performance benchmarking · Category management · Budget variance tracking</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label:"Total Annual Spend", value:`$${Math.round(totalSpend)}M`, color:"var(--accent-blue)" },
          { label:"Spend Concentration", value:`${concentration}%`, unit:"Top 5 suppliers", color:"var(--risk-medium)" },
          { label:"Active Vendors", value:sortedVendors.filter(v=>v.status==="active").length, color:"var(--risk-low)" },
          { label:"Avg Supplier Rating", value:`${(sortedVendors.reduce((a,v)=>a+v.qualityRating,0)/sortedVendors.length).toFixed(1)}/5.0`, color:"var(--accent-cyan)" },
        ].map(k=>(
          <div key={k.label} className="stat-card">
            <div style={{ fontSize:10, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:6 }}>{k.label}</div>
            <div style={{ fontFamily:"var(--font-display)", fontSize:22, fontWeight:800, color:k.color }}>{k.value}</div>
            {"unit" in k && <div style={{ fontSize:11, color:"var(--text-muted)", marginTop:2 }}>{(k as any).unit}</div>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        {/* Category spend */}
        <div className="card p-5">
          <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>SPEND BREAKDOWN</div>
          <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Annual Spend by Category ($M)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={catChart}>
              <XAxis dataKey="cat" tick={{ fill:"#4B607A", fontSize:10 }} />
              <YAxis tick={{ fill:"#4B607A", fontSize:10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" name="Spend ($M)" radius={[4,4,0,0]}>
                {catChart.map((_,i)=><Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Budget year trend */}
        <div className="card p-5">
          <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>PROCUREMENT TREND</div>
          <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Procurement Value by Budget Year ($M)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <ComposedChart data={yearChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,142,255,0.06)" />
              <XAxis dataKey="year" tick={{ fill:"#4B607A", fontSize:11 }} />
              <YAxis tick={{ fill:"#4B607A", fontSize:10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" name="Value ($M)" fill="#3B82F6" radius={[4,4,0,0]} opacity={0.8} />
              <Line type="monotone" dataKey="value" name="Trend" stroke="#F59E0B" strokeWidth={2} dot={{ fill:"#F59E0B", r:4 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Vendor performance table */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div>
            <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>VENDOR INTELLIGENCE</div>
            <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700 }}>Supplier Performance Benchmarks</h3>
          </div>
          <div className="flex gap-2">
            {(["value","risk","esg"] as const).map(s=>(
              <button key={s} onClick={()=>setSort(s)}
                className="px-3 py-1.5 rounded-lg text-xs transition-all"
                style={{
                  background:sort===s?"var(--accent-blue)":"var(--bg-surface)",
                  color:sort===s?"#fff":"var(--text-secondary)",
                  border:`1px solid ${sort===s?"var(--accent-blue)":"var(--border-dim)"}`,
                  fontFamily:"var(--font-mono)", textTransform:"uppercase"
                }}>
                Sort: {s}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>#</th><th>SUPPLIER</th><th>CATEGORY</th><th>TIER</th><th>ANNUAL SPEND</th><th>OTD%</th><th>QUALITY</th><th>RISK</th><th>ESG</th><th>STATUS</th></tr></thead>
            <tbody>
              {sortedVendors.map((v,idx)=>(
                <tr key={v.fullName}>
                  <td style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--text-muted)" }}>{idx+1}</td>
                  <td>
                    <div style={{ color:"var(--text-primary)", fontWeight:500, fontSize:13 }}>{v.fullName}</div>
                    <div style={{ fontSize:11, color:"var(--text-muted)" }}>{v.country}</div>
                  </td>
                  <td><span className="badge badge-active" style={{ textTransform:"capitalize" }}>{v.category}</span></td>
                  <td style={{ fontFamily:"var(--font-mono)", color:"var(--text-secondary)" }}>T{v.tier}</td>
                  <td style={{ fontFamily:"var(--font-mono)", fontWeight:700, color:"var(--text-primary)" }}>${v.annualSpend.toFixed(1)}M</td>
                  <td>
                    <div className="flex items-center gap-1.5">
                      <span style={{ fontFamily:"var(--font-mono)", fontSize:12, color:v.onTimeDelivery>=90?"var(--risk-low)":v.onTimeDelivery>=80?"var(--risk-medium)":"var(--risk-high)" }}>
                        {v.onTimeDelivery}%
                      </span>
                    </div>
                  </td>
                  <td style={{ fontFamily:"var(--font-mono)", color:v.qualityRating>=4.5?"var(--risk-low)":v.qualityRating>=4?"var(--risk-medium)":"var(--risk-high)" }}>
                    {v.qualityRating.toFixed(1)}★
                  </td>
                  <td>
                    <div className="flex items-center gap-1.5">
                      <span style={{ fontFamily:"var(--font-mono)", fontSize:12, color:v.riskScore>=70?"var(--risk-critical)":v.riskScore>=50?"var(--risk-high)":v.riskScore>=30?"var(--risk-medium)":"var(--risk-low)" }}>
                        {v.riskScore}
                      </span>
                      <div className="progress-bar" style={{ width:36 }}>
                        <div className="progress-fill" style={{ width:`${v.riskScore}%`, background:v.riskScore>=70?"var(--risk-critical)":v.riskScore>=50?"var(--risk-high)":"var(--risk-medium)" }} />
                      </div>
                    </div>
                  </td>
                  <td style={{ fontFamily:"var(--font-mono)", fontSize:12, color:v.esgScore>=70?"var(--risk-low)":v.esgScore>=50?"var(--risk-medium)":"var(--risk-high)" }}>
                    {v.esgScore}
                  </td>
                  <td>{statusBadge(v.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function statusBadge(status: string) {
  const colors: Record<string,string> = { active:"#3B82F6", watch:"#EAB308", critical:"#EF4444", suspended:"#6B7280" };
  return <span className="badge" style={{ background:`${colors[status]||"#3B82F6"}18`, color:colors[status]||"#3B82F6", border:`1px solid ${colors[status]||"#3B82F6"}30` }}>{status?.toUpperCase()}</span>;
}
