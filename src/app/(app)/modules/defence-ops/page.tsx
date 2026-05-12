"use client";
import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, ComposedChart, Line } from "recharts";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"var(--bg-elevated)", border:"1px solid var(--border-mid)", borderRadius:8, padding:"10px 14px", fontSize:12, fontFamily:"Space Mono, monospace" }}>
      {label && <div style={{ color:"var(--text-primary)", marginBottom:4 }}>{label}</div>}
      {payload.map((p: any, i: number) => <div key={i} style={{ color:p.color||"var(--text-secondary)" }}>{p.name}: {p.value}</div>)}
    </div>
  );
};

const STATUS_COLOR: Record<string,string> = {
  rfq:"#8B5CF6", negotiation:"#F59E0B", approved:"#3B82F6",
  "in-transit":"#06B6D4", delivered:"#10B981", cancelled:"#EF4444"
};
const PRIORITY_COLOR: Record<string,string> = { critical:"#EF4444", urgent:"#F97316", routine:"#22C55E", emergency:"#FF1744" };

export default function DefenceOpsPage() {
  const [data, setData] = useState<any>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/data").then(r=>r.json()).then(d=>{ setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center min-h-screen"><div style={{ fontFamily:"var(--font-mono)", color:"var(--text-muted)" }}>LOADING DEFENCE INTEL...</div></div>;

  const { procurements, suppliers } = data;
  const defenceSuppliers = suppliers.filter((s:any)=>s.is_defence_approved??s.isDefenceApproved);

  // Stats
  const totalValue = procurements.reduce((a:number,p:any)=>a+(p.total_cost??p.totalCost),0);
  const itarCompliant = procurements.filter((p:any)=>p.is_itar_compliant??p.isITARCompliant).length;
  const pendingValue = procurements.filter((p:any)=>["rfq","negotiation","approved"].includes(p.status))
    .reduce((a:number,p:any)=>a+(p.total_cost??p.totalCost),0);
  const avgOffset = Math.round(procurements.reduce((a:number,p:any)=>a+(p.offset_obligation_percent??p.offsetObligationPercent),0)/procurements.length);

  // Category spend breakdown
  const catSpend: Record<string,number> = {};
  procurements.forEach((p:any)=>{ catSpend[p.category]=(catSpend[p.category]||0)+(p.total_cost??p.totalCost)/1e6; });
  const catChart = Object.entries(catSpend).map(([cat,val])=>({ cat, value:Math.round(val) })).sort((a,b)=>b.value-a.value);

  // Status pipeline
  const pipeline: Record<string,{count:number;value:number}> = {};
  procurements.forEach((p:any)=>{
    if(!pipeline[p.status]) pipeline[p.status]={count:0,value:0};
    pipeline[p.status].count++;
    pipeline[p.status].value+=(p.total_cost??p.totalCost)/1e6;
  });
  const pipelineData = Object.entries(pipeline).map(([status,v])=>({status,count:v.count,value:Math.round(v.value)}));

  const filtered = procurements.filter((p:any)=>{
    if(filterStatus!=="all" && p.status!==filterStatus) return false;
    if(filterPriority!=="all" && (p.priority_level??p.priorityLevel)!==filterPriority) return false;
    return true;
  });

  const PIE_COLORS = ["#3B82F6","#8B5CF6","#F97316","#EAB308","#10B981","#06B6D4"];

  return (
    <div className="min-h-screen p-6 lg:p-8 pt-20 lg:pt-8" style={{ background:"var(--bg-base)" }}>
      <div className="mb-6">
        <div style={{ fontFamily:"var(--font-mono)", fontSize:10, color:"var(--text-muted)", letterSpacing:"0.12em" }}>MODULE 02</div>
        <h1 style={{ fontFamily:"var(--font-display)", fontSize:28, fontWeight:800, margin:"4px 0" }}>DefenceOps Hub</h1>
        <p style={{ color:"var(--text-secondary)", fontSize:14 }}>Defence procurement analytics · ITAR compliance · Offset obligation tracking · Dual-use supply chain visibility</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label:"Total Pipeline Value", value:`$${(totalValue/1e9).toFixed(2)}B`, color:"var(--accent-blue)" },
          { label:"Pending Approvals", value:`$${(pendingValue/1e9).toFixed(1)}B`, color:"var(--risk-medium)" },
          { label:"ITAR Compliance", value:`${Math.round(itarCompliant/procurements.length*100)}%`, color:"var(--accent-green)" },
          { label:"Avg Offset Obligation", value:`${avgOffset}%`, color:"var(--accent-purple)" },
        ].map(k=>(
          <div key={k.label} className="stat-card">
            <div style={{ fontSize:10, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:6 }}>{k.label}</div>
            <div style={{ fontFamily:"var(--font-display)", fontSize:24, fontWeight:800, color:k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <div className="card p-5">
          <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>PROCUREMENT PIPELINE</div>
          <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Pipeline by Status ($M)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={pipelineData}>
              <XAxis dataKey="status" tick={{ fill:"#4B607A", fontSize:10 }} />
              <YAxis tick={{ fill:"#4B607A", fontSize:10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" name="Value ($M)" radius={[4,4,0,0]}>
                {pipelineData.map((d,i)=><Cell key={i} fill={STATUS_COLOR[d.status]||"#3B82F6"}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em" }}>CATEGORY BREAKDOWN</div>
          <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, margin:"4px 0 16px" }}>Spend by Category ($M)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={catChart} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" nameKey="cat" paddingAngle={3}
                label={({cat,value})=>`${cat}: $${value}M`}>
                {catChart.map((_,i)=><Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]}/>)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4 flex-wrap">
        <div className="flex gap-2">
          {["all","rfq","negotiation","approved","in-transit","delivered"].map(s=>(
            <button key={s} onClick={()=>setFilterStatus(s)}
              className="px-3 py-1.5 rounded-lg text-xs transition-all"
              style={{
                background:filterStatus===s?"var(--accent-blue)":"var(--bg-surface)",
                color:filterStatus===s?"#fff":"var(--text-secondary)",
                border:`1px solid ${filterStatus===s?"var(--accent-blue)":"var(--border-dim)"}`,
                fontFamily:"var(--font-mono)"
              }}>
              {s.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {["all","critical","urgent","routine"].map(p=>(
            <button key={p} onClick={()=>setFilterPriority(p)}
              className="px-3 py-1.5 rounded-lg text-xs transition-all"
              style={{
                background:filterPriority===p?PRIORITY_COLOR[p]||"var(--accent-blue)":"var(--bg-surface)",
                color:filterPriority===p?"#fff":"var(--text-secondary)",
                border:`1px solid ${filterPriority===p?PRIORITY_COLOR[p]||"var(--accent-blue)":"var(--border-dim)"}`,
                fontFamily:"var(--font-mono)"
              }}>
              {p.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Procurement table */}
      <div className="card p-5 mb-5">
        <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em", marginBottom:2 }}>PROCUREMENT ORDERS</div>
        <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, marginBottom:12 }}>
          {filtered.length} Orders · ${(filtered.reduce((a:number,p:any)=>a+(p.total_cost??p.totalCost),0)/1e9).toFixed(2)}B Total
        </h3>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>ID</th><th>ITEM</th><th>CATEGORY</th><th>TOTAL VALUE</th><th>PRIORITY</th><th>ITAR</th><th>OFFSET%</th><th>DELIVERY</th><th>STATUS</th></tr></thead>
            <tbody>
              {filtered.map((p:any)=>{
                const pri = p.priority_level ?? p.priorityLevel;
                return (
                  <tr key={p.id}>
                    <td style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--text-muted)" }}>{p.id}</td>
                    <td style={{ color:"var(--text-primary)", maxWidth:220 }}>
                      <div className="truncate" style={{ maxWidth:200 }}>{p.item_description??p.itemDescription}</div>
                    </td>
                    <td><span className="badge badge-active" style={{ textTransform:"capitalize" }}>{p.category}</span></td>
                    <td style={{ fontFamily:"var(--font-mono)", fontWeight:700, color:"var(--text-primary)" }}>
                      ${((p.total_cost??p.totalCost)/1e6).toFixed(1)}M
                    </td>
                    <td><span className="badge" style={{ background:`${PRIORITY_COLOR[pri]||"#3B82F6"}18`, color:PRIORITY_COLOR[pri]||"#3B82F6", border:`1px solid ${PRIORITY_COLOR[pri]||"#3B82F6"}30` }}>{pri?.toUpperCase()}</span></td>
                    <td style={{ color:(p.is_itar_compliant??p.isITARCompliant)?"var(--risk-low)":"var(--risk-critical)", fontFamily:"var(--font-mono)", fontSize:12 }}>
                      {(p.is_itar_compliant??p.isITARCompliant)?"✓ YES":"✗ NO"}
                    </td>
                    <td style={{ fontFamily:"var(--font-mono)", color:"var(--text-secondary)" }}>{p.offset_obligation_percent??p.offsetObligationPercent}%</td>
                    <td style={{ fontFamily:"var(--font-mono)", fontSize:12, color:"var(--text-muted)" }}>{p.expected_delivery??p.expectedDelivery}</td>
                    <td><span className="badge" style={{ background:`${STATUS_COLOR[p.status]||"#3B82F6"}18`, color:STATUS_COLOR[p.status]||"#3B82F6", border:`1px solid ${STATUS_COLOR[p.status]||"#3B82F6"}30` }}>{p.status?.toUpperCase()}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Defence suppliers */}
      <div className="card p-5">
        <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)", letterSpacing:"0.08em", marginBottom:2 }}>APPROVED VENDORS</div>
        <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, marginBottom:12 }}>Defence-Approved Supplier Registry ({defenceSuppliers.length})</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {defenceSuppliers.map((s:any)=>(
            <div key={s.id} className="rounded-lg p-3 flex items-center justify-between"
              style={{ background:"var(--bg-surface)", border:"1px solid var(--border-dim)" }}>
              <div>
                <div style={{ color:"var(--text-primary)", fontWeight:500, fontSize:14 }}>{s.name}</div>
                <div style={{ fontSize:12, color:"var(--text-muted)" }}>{s.country} · {s.category} · Tier {s.tier}</div>
              </div>
              <div className="text-right">
                <div style={{ fontFamily:"var(--font-mono)", fontSize:12, color:"var(--risk-low)" }}>✓ APPROVED</div>
                <div style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--font-mono)" }}>Risk: {s.risk_score??s.riskScore}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
