import { NextResponse } from "next/server";
import { getDb, queryAll } from "@/lib/db/sqljs-client";

export async function GET() {
  try {
    const db = await getDb();

    const suppliers    = queryAll(db, "SELECT * FROM suppliers ORDER BY risk_score DESC");
    const disruptions  = queryAll(db, "SELECT * FROM disruption_events ORDER BY detected_at DESC");
    const risks        = queryAll(db, "SELECT * FROM risk_register ORDER BY risk_score DESC");
    const procurements = queryAll(db, "SELECT * FROM procurement_orders ORDER BY total_cost DESC");
    const snapshots    = queryAll(db, "SELECT * FROM analytics_snapshots ORDER BY snapshot_date ASC");
    const esgMetrics   = queryAll(db, "SELECT * FROM esg_metrics ORDER BY supplier_id, reporting_period");

    const criticalSuppliers = suppliers.filter((s:any) => s.status === "critical" || s.status === "suspended").length;
    const watchSuppliers    = suppliers.filter((s:any) => s.status === "watch").length;
    const activeDisruptions = disruptions.filter((d:any) => d.status === "active").length;
    const totalImpactUsd    = disruptions.filter((d:any) => d.status === "active")
                               .reduce((a:number, d:any) => a + (d.estimated_impact_usd || 0), 0);
    const openRisks         = risks.filter((r:any) => r.mitigation_status === "open").length;
    const criticalRisks     = risks.filter((r:any) => r.risk_score >= 16).length;
    const totalPOValue      = procurements.reduce((a:number, p:any) => a + (p.total_cost || 0), 0);
    const avgRiskScore      = Math.round(suppliers.reduce((a:number, s:any) => a + (s.risk_score || 0), 0) / suppliers.length);
    const avgEsgScore       = Math.round(suppliers.reduce((a:number, s:any) => a + (s.esg_score || 0), 0) / suppliers.length);

    const supplierByRegion: Record<string,number> = {};
    const spendByCategory:  Record<string,number> = {};
    const riskByCategory:   Record<string,number> = {};

    for (const s of suppliers) {
      supplierByRegion[s.region]   = (supplierByRegion[s.region]   || 0) + 1;
      spendByCategory[s.category]  = (spendByCategory[s.category]  || 0) + (s.annual_spend || 0);
    }
    for (const r of risks) {
      riskByCategory[r.category] = (riskByCategory[r.category] || 0) + 1;
    }

    return NextResponse.json({
      suppliers, disruptions, risks, procurements, snapshots, esgMetrics,
      summary: {
        totalSuppliers: suppliers.length,
        criticalSuppliers, watchSuppliers,
        activeDisruptions, totalImpactUsd,
        openRisks, criticalRisks,
        totalPOValue, avgRiskScore, avgEsgScore,
      },
      charts: { supplierByRegion, spendByCategory, riskByCategory },
    });
  } catch (err: any) {
    console.error("[API /data]", err?.message);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
