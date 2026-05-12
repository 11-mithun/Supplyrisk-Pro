"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
  motion, useScroll, useTransform, useSpring,
  AnimatePresence, useInView, useMotionValue, animate,
} from "framer-motion";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Particle { id:number; x:number; y:number; vx:number; vy:number; r:number; color:string; life:number; maxLife:number; }
interface FlowLine  { id:number; pts:{x:number;y:number}[]; color:string; speed:number; progress:number; }

// ─── Static data ──────────────────────────────────────────────────────────────
const NODES = [
  {x:72,y:28,r:28,name:"TSMC",risk:71,status:"watch"  as const},
  {x:68,y:25,r:24,name:"Foxconn",risk:68,status:"watch" as const},
  {x:62,y:55,r:22,name:"Tata Sys",risk:28,status:"active" as const},
  {x:48,y:20,r:20,name:"Rolls-Royce",risk:22,status:"active" as const},
  {x:52,y:22,r:18,name:"Rheinmetall",risk:19,status:"active" as const},
  {x:28,y:30,r:26,name:"Lockheed",risk:18,status:"active" as const},
  {x:30,y:28,r:18,name:"Honeywell",risk:21,status:"active" as const},
  {x:72,y:38,r:24,name:"Myanmar RE",risk:82,status:"critical" as const},
  {x:42,y:58,r:16,name:"SABIC",risk:55,status:"watch" as const},
  {x:55,y:15,r:22,name:"Ukraine Steel",risk:88,status:"critical" as const},
  {x:48,y:48,r:18,name:"Thales",risk:20,status:"active" as const},
  {x:80,y:45,r:16,name:"Hyundai Rotem",risk:32,status:"active" as const},
];

const DISRUPTIONS = [
  {x:72,y:27,label:"Taiwan Strait",impact:"$2.4B",sev:"critical"},
  {x:42,y:38,label:"Red Sea Blockade",impact:"$890M",sev:"high"},
  {x:55,y:15,label:"Ukraine Steel",impact:"$340M",sev:"critical"},
  {x:72,y:38,label:"Myanmar Ban",impact:"$580M",sev:"high"},
];

const RISK_CARDS = [
  {title:"Taiwan Semiconductor Dependency",score:20,cat:"Geopolitical",color:"#FF5D8F",icon:"⚡"},
  {title:"Red Sea Shipping Blockade",score:20,cat:"Logistics",color:"#FF9F68",icon:"🌊"},
  {title:"Rare Earth Supply Concentration",score:16,cat:"Supply",color:"#EF4444",icon:"⛏"},
  {title:"Nation-State Cyber Intrusion",score:15,cat:"Cyber",color:"#8B5CF6",icon:"🔐"},
  {title:"USD/INR Currency Volatility",score:12,cat:"Financial",color:"#F59E0B",icon:"📈"},
  {title:"ITAR Compliance Documentation",score:8,cat:"Regulatory",color:"#2DD4BF",icon:"📋"},
];

const MODULES = [
  {tag:"01",name:"SupplyShield AI",  desc:"Real-time disruption detection & Monte Carlo risk simulation across 40 global suppliers.",color:"#FF9F68",href:"/modules/supply-shield",metric:"15 LIVE ALERTS"},
  {tag:"02",name:"DefenceOps Hub",   desc:"ITAR compliance, offset obligation tracking, defence procurement pipeline analytics.",color:"#8B5CF6",href:"/modules/defence-ops",metric:"$8.2B PIPELINE"},
  {tag:"03",name:"Risk Register",    desc:"Likelihood × Impact matrix, ownership assignment, mitigation status tracking.",color:"#FF5D8F",href:"/modules/risk-register",metric:"12 RISK ITEMS"},
  {tag:"04",name:"ESG Compass",      desc:"Scope 3 carbon footprint, CSRD 2026 readiness, ESG scoring per supplier.",color:"#2DD4BF",href:"/modules/esg",metric:"40 SUPPLIERS"},
  {tag:"05",name:"Procurement Intel",desc:"Spend analytics, vendor benchmarking, category management & budget variance.",color:"#3B82F6",href:"/modules/procurement",metric:"$28B SPEND"},
];

const MC_OUTCOMES = [
  {pct:"P10",val:"$3.2B",label:"Optimistic",col:"#2DD4BF"},
  {pct:"P50",val:"$5.5B",label:"Base Case",col:"#FF9F68"},
  {pct:"P90",val:"$9.1B",label:"Adverse",col:"#FF5D8F"},
  {pct:"P99",val:"$14.8B",label:"Tail Risk",col:"#EF4444"},
];

const ESG_RINGS = [
  {value:82,label:"AIRBUS",color:"#2DD4BF"},
  {value:85,label:"SIEMENS",color:"#06B6D4"},
  {value:81,label:"ROLLS-ROYCE",color:"#10B981"},
  {value:79,label:"THALES",color:"#2DD4BF"},
  {value:77,label:"HONEYWELL",color:"#10B981"},
  {value:74,label:"RHEINMETALL",color:"#06B6D4"},
];

// ─── Hero Network Canvas ──────────────────────────────────────────────────────
function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const raf = useRef<number>(0);

  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    const resize = () => { c.width = c.offsetWidth*dpr; c.height = c.offsetHeight*dpr; ctx.scale(dpr,dpr); };
    resize();
    window.addEventListener("resize", resize);

    // particles
    const parts: Particle[] = Array.from({length:80},(_,i)=>({
      id:i, x:Math.random()*100, y:80+Math.random()*25,
      vx:(Math.random()-.5)*0.018, vy:-(Math.random()*0.03+0.01),
      r:Math.random()*2+0.5,
      color:["#FF9F68","#2DD4BF","#FF5D8F","#3B82F6","#8B5CF6"][i%5],
      life:Math.random(), maxLife:0.5+Math.random()*0.5,
    }));

    // flow lines connecting nodes
    const flows: FlowLine[] = NODES.flatMap((a,i)=>NODES.slice(i+1).map(b=>({
      id: i*100+NODES.indexOf(b),
      pts:[{x:a.x,y:a.y},{x:b.x,y:b.y}],
      color: a.status==="critical"||b.status==="critical"?"#EF4444"
            :a.status==="watch"||b.status==="watch"?"#FF9F68":"#2DD4BF",
      speed: 0.4+Math.random()*0.6,
      progress: Math.random(),
    }))).filter(f=>Math.hypot(f.pts[0].x-f.pts[1].x,f.pts[0].y-f.pts[1].y)<22);

    let t=0;
    const draw=(ts:number)=>{
      t = ts*.001;
      const W=c.offsetWidth, H=c.offsetHeight;
      ctx.clearRect(0,0,W,H);

      // grid
      ctx.lineWidth=.4; ctx.strokeStyle="rgba(59,130,246,0.04)";
      for(let x=0;x<W;x+=56){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
      for(let y=0;y<H;y+=56){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}

      // flows
      flows.forEach(f=>{
        f.progress = (f.progress + f.speed*.003)%1;
        const ax=f.pts[0].x/100*W, ay=f.pts[0].y/100*H;
        const bx=f.pts[1].x/100*W, by=f.pts[1].y/100*H;
        const alpha=0.12+.1*Math.sin(t*1.5+f.id*.3);
        ctx.beginPath(); ctx.strokeStyle=f.color+Math.floor(alpha*255).toString(16).padStart(2,"0");
        ctx.lineWidth=.7; ctx.moveTo(ax,ay); ctx.lineTo(bx,by); ctx.stroke();
        // data packet
        const px=ax+(bx-ax)*f.progress, py=ay+(by-ay)*f.progress;
        ctx.beginPath(); ctx.arc(px,py,2.5,0,Math.PI*2);
        ctx.fillStyle=f.color+"CC"; ctx.fill();
        ctx.beginPath(); ctx.arc(px,py,1,0,Math.PI*2);
        ctx.fillStyle="#fff"; ctx.fill();
      });

      // disruption rings
      DISRUPTIONS.forEach((d,i)=>{
        const dx=d.x/100*W, dy=d.y/100*H;
        const col=d.sev==="critical"?"239,68,68":"249,115,22";
        for(let k=0;k<3;k++){
          const ph=(t*.7+i*.25+k*.33)%1;
          ctx.beginPath(); ctx.arc(dx,dy,16+22*ph,0,Math.PI*2);
          ctx.strokeStyle=`rgba(${col},${(1-ph)*.6})`; ctx.lineWidth=1.2; ctx.stroke();
        }
      });

      // nodes
      NODES.forEach((n,i)=>{
        const nx=n.x/100*W, ny=n.y/100*H;
        const p=1+.07*Math.sin(t*2.2+i);
        const base=n.status==="critical"?"#EF4444":n.status==="watch"?"#FF9F68":"#2DD4BF";
        // glow
        const g=ctx.createRadialGradient(nx,ny,0,nx,ny,30*p);
        g.addColorStop(0,base+"40"); g.addColorStop(1,"transparent");
        ctx.beginPath(); ctx.arc(nx,ny,30*p,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
        // ping (critical)
        if(n.status==="critical"){
          const pr=16+16*((t*3+i)%1);
          ctx.beginPath(); ctx.arc(nx,ny,pr,0,Math.PI*2);
          ctx.strokeStyle=`rgba(239,68,68,${.7-pr/40})`; ctx.lineWidth=1.2; ctx.stroke();
        }
        // circle
        ctx.beginPath(); ctx.arc(nx,ny,7*p,0,Math.PI*2);
        ctx.fillStyle=base; ctx.shadowBlur=16; ctx.shadowColor=base; ctx.fill(); ctx.shadowBlur=0;
        ctx.beginPath(); ctx.arc(nx,ny,2.8,0,Math.PI*2); ctx.fillStyle="#fff"; ctx.fill();
        // label
        ctx.fillStyle="rgba(255,248,241,.88)"; ctx.font=`700 8.5px 'Space Mono',monospace`;
        ctx.textAlign="center"; ctx.fillText(n.name,nx,ny-14);
        // risk score badge
        const bw=28; ctx.fillStyle=base+"BB";
        ctx.beginPath(); ctx.roundRect?.(nx-bw/2,ny+9,bw,12,3); ctx.fill();
        ctx.fillStyle="#fff"; ctx.font=`700 7.5px 'Space Mono',monospace`;
        ctx.fillText(`R:${n.risk}`,nx,ny+18); ctx.textAlign="left";
      });

      // particles
      parts.forEach(p=>{
        p.x+=p.vx+Math.sin(t+p.id*.1)*.006; p.y+=p.vy; p.life-=.0022;
        if(p.life<=0||p.y<-5){
          p.x=Math.random()*100; p.y=100+Math.random()*8;
          p.life=p.maxLife; p.vx=(Math.random()-.5)*.018; p.vy=-(Math.random()*.03+.01);
        }
        ctx.beginPath(); ctx.arc(p.x/100*W,p.y/100*H,p.r,0,Math.PI*2);
        ctx.fillStyle=p.color+Math.floor(p.life/p.maxLife*200).toString(16).padStart(2,"0");
        ctx.fill();
      });

      raf.current=requestAnimationFrame(draw);
    };
    raf.current=requestAnimationFrame(draw);
    return ()=>{ cancelAnimationFrame(raf.current); window.removeEventListener("resize",resize); };
  },[]);

  return <canvas ref={ref} style={{width:"100%",height:"100%"}} />;
}

// ─── Monte Carlo Canvas ───────────────────────────────────────────────────────
function MonteCarloCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const raf = useRef<number>(0);

  useEffect(()=>{
    const c=ref.current; if(!c) return;
    const ctx=c.getContext("2d")!;
    const dpr=window.devicePixelRatio||1;
    c.width=c.offsetWidth*dpr; c.height=c.offsetHeight*dpr; ctx.scale(dpr,dpr);
    const W=c.offsetWidth, H=c.offsetHeight;

    // Generate 800 scenario paths
    const paths=Array.from({length:800},(_,i)=>({
      pts:Array.from({length:40},(_,j)=>j===0?0.5
        :0.5+(Math.random()-.5)*.28*Math.sqrt(j/39)+(Math.random()-.5)*.04),
      color:i<60?"#FF5D8F":i<200?"#FF9F68":i<560?"#2DD4BF":"#3B82F6",
      alpha:(0.04+Math.random()*.1),
      sp:0.1+Math.random()*.8,
    }));

    let t=0;
    const draw=()=>{
      t+=.006; ctx.clearRect(0,0,W,H);

      // convergence shading
      const cg=ctx.createLinearGradient(0,0,W,0);
      cg.addColorStop(0,"rgba(255,159,104,0)"); cg.addColorStop(1,"rgba(45,212,191,0.04)");
      ctx.fillStyle=cg; ctx.fillRect(0,0,W,H);

      paths.forEach((p,i)=>{
        ctx.beginPath();
        p.pts.forEach((y,j)=>{
          const px=j/39*W, py=y*H+Math.sin(t*p.sp+j*.2)*5;
          j===0?ctx.moveTo(px,py):ctx.lineTo(px,py);
        });
        ctx.strokeStyle=p.color+Math.floor(p.alpha*(0.6+0.4*Math.sin(t+i*.01))*255).toString(16).padStart(2,"0");
        ctx.lineWidth=.65; ctx.stroke();
      });

      // P lines
      [{x:.1,l:"P10",c:"#2DD4BF"},{x:.5,l:"P50",c:"#FF9F68"},{x:.9,l:"P90",c:"#FF5D8F"}].forEach(p=>{
        ctx.beginPath(); ctx.moveTo(p.x*W,0); ctx.lineTo(p.x*W,H);
        ctx.strokeStyle=p.c+"55"; ctx.lineWidth=1.5; ctx.setLineDash([5,4]); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle=p.c; ctx.font="bold 9px 'Space Mono',monospace"; ctx.fillText(p.l,p.x*W+4,14);
      });

      // Outcome labels on right edge
      const outcomes=[{y:.2,v:"$14.8B",c:"#EF4444"},{y:.4,v:"$9.1B",c:"#FF5D8F"},
        {y:.55,v:"$5.5B",c:"#FF9F68"},{y:.72,v:"$3.2B",c:"#2DD4BF"}];
      outcomes.forEach(o=>{
        ctx.fillStyle=o.c+"80"; ctx.beginPath();
        ctx.moveTo(W-4,o.y*H); ctx.lineTo(W-12,o.y*H-6); ctx.lineTo(W-12,o.y*H+6); ctx.closePath(); ctx.fill();
        ctx.fillStyle=o.c; ctx.font="bold 8px 'Space Mono',monospace"; ctx.textAlign="right";
        ctx.fillText(o.v,W-16,o.y*H+3); ctx.textAlign="left";
      });

      raf.current=requestAnimationFrame(draw);
    };
    raf.current=requestAnimationFrame(draw);
    return ()=>cancelAnimationFrame(raf.current);
  },[]);

  return <canvas ref={ref} style={{width:"100%",height:"100%",borderRadius:16}} />;
}

// ─── Orbit System ─────────────────────────────────────────────────────────────
function OrbitSystem({size=400}:{size?:number}) {
  const rings = [
    {r:size*.12,speed:12,nodes:[{col:"#FF9F68",label:"TSMC"},{col:"#EF4444",label:"Ukraine"}]},
    {r:size*.22,speed:20,nodes:[{col:"#2DD4BF",label:"Thales"},{col:"#8B5CF6",label:"Lockheed"},{col:"#FF5D8F",label:"Samsung"}]},
    {r:size*.34,speed:30,nodes:[{col:"#3B82F6",label:"Airbus"},{col:"#F59E0B",label:"Honeywell"},{col:"#10B981",label:"Maersk"},{col:"#06B6D4",label:"Nokia"}]},
  ];
  return (
    <div style={{position:"relative",width:size,height:size,flexShrink:0}}>
      {/* Center */}
      <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",
        width:64,height:64,borderRadius:"50%",
        background:"linear-gradient(135deg,#FF9F68,#FF5D8F)",
        boxShadow:"0 0 40px rgba(255,93,143,0.6)",
        display:"flex",alignItems:"center",justifyContent:"center",
        fontSize:14,color:"#fff",fontFamily:"var(--font-mono)",fontWeight:700,zIndex:10}}>
        SS×DO
      </div>
      {/* Rings */}
      {rings.map((ring,ri)=>(
        <div key={ri}>
          {/* Ring line */}
          <div style={{position:"absolute",top:"50%",left:"50%",
            width:ring.r*2,height:ring.r*2,borderRadius:"50%",
            border:`1px solid rgba(255,159,104,${0.18-ri*.04})`,
            transform:"translate(-50%,-50%)",pointerEvents:"none"}} />
          {/* Nodes on ring */}
          {ring.nodes.map((node,ni)=>{
            const angle=(ni/ring.nodes.length)*360;
            return (
              <motion.div key={ni}
                animate={{rotate:360}}
                transition={{duration:ring.speed,repeat:Infinity,ease:"linear"}}
                style={{position:"absolute",top:"50%",left:"50%",
                  width:ring.r*2,height:ring.r*2,borderRadius:"50%",
                  transform:"translate(-50%,-50%)",
                  marginTop:0}}>
                <div style={{
                  position:"absolute",
                  top:0,left:"50%",
                  width:28,height:28,borderRadius:"50%",
                  background:node.col+"22",border:`1.5px solid ${node.col}60`,
                  transform:`rotate(${angle}deg) translateY(-${ring.r}px) translateX(-50%)`,
                  display:"flex",alignItems:"center",justifyContent:"center",
                  boxShadow:`0 0 10px ${node.col}40`,
                }}>
                  <div style={{width:8,height:8,borderRadius:"50%",background:node.col,
                    boxShadow:`0 0 6px ${node.col}`}} />
                </div>
              </motion.div>
            );
          })}
        </div>
      ))}
      {/* Outer glow */}
      <div style={{position:"absolute",inset:0,borderRadius:"50%",
        background:`radial-gradient(circle,rgba(255,159,104,0.08) 0%,transparent 70%)`,pointerEvents:"none"}} />
    </div>
  );
}

// ─── ESG Ring ─────────────────────────────────────────────────────────────────
function ESGRing({value,label,color,size=108}:{value:number;label:string;color:string;size?:number}) {
  const r=size*.38,circ=2*Math.PI*r;
  return (
    <motion.div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:7}}
      whileHover={{scale:1.06}}>
      <div style={{position:"relative",width:size,height:size}}>
        <svg width={size} height={size} style={{transform:"rotate(-90deg)"}}>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,248,241,0.07)" strokeWidth={5}/>
          <motion.circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={5}
            strokeLinecap="round" strokeDasharray={circ}
            initial={{strokeDashoffset:circ}}
            whileInView={{strokeDashoffset:circ-(value/100)*circ}}
            transition={{duration:1.8,ease:[0.16,1,0.3,1]}}
            style={{filter:`drop-shadow(0 0 6px ${color}80)`}}/>
        </svg>
        <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",
          alignItems:"center",justifyContent:"center"}}>
          <motion.span style={{fontSize:size*.22,fontWeight:800,color,fontFamily:"var(--font-display)"}}
            initial={{opacity:0}} whileInView={{opacity:1}} transition={{delay:.6}}>
            {value}
          </motion.span>
          <span style={{fontSize:8,color:"rgba(255,248,241,0.35)",fontFamily:"var(--font-mono)"}}>/100</span>
        </div>
      </div>
      <span style={{fontSize:9,color:"rgba(255,248,241,0.5)",fontFamily:"var(--font-mono)",
        letterSpacing:"0.06em",textAlign:"center"}}>
        {label}
      </span>
    </motion.div>
  );
}

// ─── Animated Number ──────────────────────────────────────────────────────────
function AnimNum({to,prefix="",suffix=""}:{to:number;prefix?:string;suffix?:string}) {
  const ref=useRef<HTMLSpanElement>(null);
  const inView=useInView(ref,{once:true});
  const mv=useMotionValue(0);
  const [display,setDisplay]=useState("0");

  useEffect(()=>{
    if(!inView) return;
    const ctrl=animate(mv,to,{duration:2,ease:[0.16,1,0.3,1]});
    const unsub=mv.on("change",v=>setDisplay(Math.round(v).toLocaleString()));
    return ()=>{ ctrl.stop(); unsub(); };
  },[inView,to,mv]);

  return <span ref={ref}>{prefix}{display}{suffix}</span>;
}

// ─── Floating Alert Card ──────────────────────────────────────────────────────
function FloatingAlertCard({label,value,color,delay,className=""}:{label:string;value:string;color:string;delay:number;className?:string}) {
  return (
    <motion.div
      initial={{opacity:0,scale:.85,y:20}} animate={{opacity:1,scale:1,y:0}}
      transition={{delay,duration:.7,ease:[0.16,1,0.3,1]}}
      whileHover={{y:-4,scale:1.03}}
      style={{
        padding:"12px 16px",borderRadius:12,cursor:"default",
        background:"rgba(13,21,37,0.85)",backdropFilter:"blur(16px)",
        border:`1px solid ${color}25`,
        boxShadow:`0 8px 32px rgba(0,0,0,0.4),0 0 0 1px ${color}15`,
      }}
      className={className}
    >
      <div style={{fontSize:8,fontFamily:"var(--font-mono)",color:color,letterSpacing:"0.1em",marginBottom:3}}>{label}</div>
      <div style={{fontSize:18,fontWeight:800,color:"rgba(255,248,241,0.95)",fontFamily:"var(--font-display)"}}>{value}</div>
    </motion.div>
  );
}

// ─── Risk Card ────────────────────────────────────────────────────────────────
function RiskCard({card,i}:{card:typeof RISK_CARDS[0];i:number}) {
  const [hov,setHov]=useState(false);
  return (
    <motion.div
      initial={{opacity:0,y:40}} whileInView={{opacity:1,y:0}}
      transition={{delay:i*.1,duration:.65,ease:[0.16,1,0.3,1]}}
      onHoverStart={()=>setHov(true)} onHoverEnd={()=>setHov(false)}
      whileHover={{y:-5}}
      style={{
        background:hov?"rgba(255,248,241,.97)":"rgba(255,248,241,.9)",
        border:`1px solid ${card.color}${hov?"40":"20"}`,
        borderRadius:16,padding:"20px 20px 18px",cursor:"pointer",
        boxShadow:hov?`0 20px 60px ${card.color}20,0 0 0 1px ${card.color}10`:"0 2px 12px rgba(0,0,0,0.05)",
        transition:"background .2s,box-shadow .25s",
      }}
    >
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
        <motion.span style={{fontSize:22}} animate={{rotate:hov?[0,10,-5,0]:0}} transition={{duration:.4}}>{card.icon}</motion.span>
        <span style={{fontSize:9,fontFamily:"var(--font-mono)",padding:"2px 8px",borderRadius:6,
          background:card.color+"18",color:card.color,border:`1px solid ${card.color}28`,letterSpacing:"0.08em"}}>
          {card.cat.toUpperCase()}
        </span>
      </div>
      <div style={{fontSize:14,fontWeight:700,color:"#1a1a2e",marginBottom:10,lineHeight:1.3,fontFamily:"var(--font-display)"}}>
        {card.title}
      </div>
      <div style={{marginBottom:10}}>
        <div style={{height:4,borderRadius:2,background:"rgba(0,0,0,0.07)",overflow:"hidden"}}>
          <motion.div style={{height:"100%",borderRadius:2,background:card.color}}
            initial={{width:0}} whileInView={{width:`${(card.score/25)*100}%`}}
            transition={{duration:1.4,ease:[0.16,1,0.3,1]}}/>
        </div>
      </div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <span style={{fontSize:22,fontWeight:800,color:card.color,fontFamily:"var(--font-display)"}}>
          {card.score}<span style={{fontSize:11,fontWeight:400,color:"#bbb"}}>/25</span>
        </span>
        <motion.span animate={{x:hov?4:0,opacity:hov?1:0.4}}
          style={{fontSize:11,color:card.color,fontFamily:"var(--font-mono)"}}>MITIGATE →</motion.span>
      </div>
      <AnimatePresence>
        {hov&&(
          <motion.div initial={{opacity:0,height:0}} animate={{opacity:1,height:"auto"}} exit={{opacity:0,height:0}}
            transition={{duration:.25}}
            style={{marginTop:12,paddingTop:12,borderTop:`1px solid ${card.color}18`}}>
            <p style={{fontSize:11,color:"#666",lineHeight:1.55,margin:0}}>
              AI Recommendation: Activate dual-sourcing, increase safety stock to 90 days, escalate to procurement committee.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Module Card ──────────────────────────────────────────────────────────────
function ModuleCard({mod,i}:{mod:typeof MODULES[0];i:number}) {
  const [hov,setHov]=useState(false);
  return (
    <motion.div
      initial={{opacity:0,y:40}} whileInView={{opacity:1,y:0}}
      transition={{delay:i*.1,duration:.65,ease:[0.16,1,0.3,1]}}
    >
      <Link href={mod.href} style={{textDecoration:"none"}}>
        <motion.div onHoverStart={()=>setHov(true)} onHoverEnd={()=>setHov(false)}
          whileHover={{y:-6}}
          style={{
            background:hov?"rgba(255,248,241,.97)":"rgba(255,248,241,.9)",
            border:`1.5px solid ${mod.color}${hov?"45":"1A"}`,
            borderRadius:20,padding:"26px 24px 22px",cursor:"pointer",height:"100%",
            boxShadow:hov?`0 24px 80px ${mod.color}1E,0 0 0 1px ${mod.color}12`:"0 4px 20px rgba(0,0,0,0.04)",
            transition:"all .28s cubic-bezier(0.16,1,0.3,1)",
          }}>
          <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:14}}>
            <motion.div animate={{scale:hov?1.1:1,rotate:hov?3:0}}
              style={{width:42,height:42,borderRadius:12,
                background:`linear-gradient(135deg,${mod.color}1A,${mod.color}35)`,
                display:"flex",alignItems:"center",justifyContent:"center",
                fontSize:19,border:`1px solid ${mod.color}25`,boxShadow:hov?`0 0 20px ${mod.color}30`:"none"}}>
              {["◈","◉","◊","◌","◎"][i]}
            </motion.div>
            <span style={{fontSize:9,fontFamily:"var(--font-mono)",padding:"3px 10px",borderRadius:20,
              background:mod.color+"10",color:mod.color,border:`1px solid ${mod.color}20`,
              letterSpacing:"0.1em",fontWeight:700}}>
              MODULE {mod.tag}
            </span>
          </div>
          <h3 style={{fontSize:16,fontWeight:800,color:"#1a1a2e",marginBottom:8,fontFamily:"var(--font-display)"}}>{mod.name}</h3>
          <p style={{fontSize:13,color:"#777",lineHeight:1.6,marginBottom:16}}>{mod.desc}</p>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <span style={{fontSize:9,fontFamily:"var(--font-mono)",padding:"3px 10px",borderRadius:6,
              background:mod.color+"0E",color:mod.color,letterSpacing:"0.06em"}}>{mod.metric}</span>
            <motion.span animate={{x:hov?5:0}}
              style={{fontSize:13,color:mod.color,fontWeight:700,fontFamily:"var(--font-mono)"}}>→</motion.span>
          </div>
        </motion.div>
      </Link>
    </motion.div>
  );
}

// ─── Section Label ────────────────────────────────────────────────────────────
function SLabel({n,text,color="#FF9F68"}:{n:string;text:string;color?:string}) {
  return (
    <motion.div initial={{opacity:0,x:-20}} whileInView={{opacity:1,x:0}} transition={{duration:.6}}
      style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
      <span style={{fontSize:9,fontFamily:"var(--font-mono)",color,letterSpacing:"0.16em"}}>{n}</span>
      <div style={{flex:1,maxWidth:40,height:1,background:`linear-gradient(to right,${color}60,transparent)`}} />
      <span style={{fontSize:9,fontFamily:"var(--font-mono)",color:"rgba(255,248,241,0.35)",
        letterSpacing:"0.1em",textTransform:"uppercase"}}>{text}</span>
    </motion.div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function LandingPage() {
  const bodyRef=useRef<HTMLDivElement>(null);
  const {scrollYProgress}=useScroll({target:bodyRef});
  const heroOpacity=useTransform(scrollYProgress,[0,.12],[1,0]);
  const heroScale=useTransform(scrollYProgress,[0,.12],[1,.96]);
  const heroY=useTransform(scrollYProgress,[0,.12],[0,-60]);

  const [mouse,setMouse]=useState({x:.5,y:.5});
  const onMouse=useCallback((e:React.MouseEvent)=>{
    const r=(e.currentTarget as HTMLElement).getBoundingClientRect();
    setMouse({x:e.clientX/r.width,y:e.clientY/r.height});
  },[]);
  const spX=useSpring(mouse.x,{stiffness:50,damping:18});
  const spY=useSpring(mouse.y,{stiffness:50,damping:18});

  const darkSection={background:"linear-gradient(160deg,#080D1C 0%,#0D1525 60%,#080D1C 100%)"};

  return (
    <div ref={bodyRef} onMouseMove={onMouse}
      style={{background:"#FFF8F1",color:"#1a1a2e",fontFamily:"var(--font-body)",overflowX:"hidden"}}>

      {/* ═══════════════════════════════════════════════════════════
          § 1 — HERO: IMMERSIVE OPERATIONS WALL
      ═══════════════════════════════════════════════════════════ */}
      <section style={{...darkSection,position:"relative",minHeight:"100vh",overflow:"hidden"}}>
        {/* Topology grid */}
        <div className="topology-grid-blue" style={{position:"absolute",inset:0,opacity:.55}}/>

        {/* Parallax ambient orbs */}
        <motion.div style={{position:"absolute",top:"10%",left:"6%",width:420,height:420,borderRadius:"50%",
          background:"radial-gradient(circle,rgba(255,159,104,.1) 0%,transparent 70%)",
          x:useTransform(spX,[0,1],[-24,24]),y:useTransform(spY,[0,1],[-24,24]),pointerEvents:"none"}}/>
        <motion.div style={{position:"absolute",top:"42%",right:"3%",width:320,height:320,borderRadius:"50%",
          background:"radial-gradient(circle,rgba(45,212,191,.09) 0%,transparent 70%)",
          x:useTransform(spX,[0,1],[20,-20]),pointerEvents:"none"}}/>
        <motion.div style={{position:"absolute",bottom:"16%",left:"25%",width:500,height:240,borderRadius:"50%",
          background:"radial-gradient(ellipse,rgba(255,93,143,.06) 0%,transparent 70%)",pointerEvents:"none"}}/>

        {/* Full-bg network canvas */}
        <div style={{position:"absolute",inset:0,opacity:.9}}><HeroCanvas/></div>

        {/* Scan line sweep */}
        <motion.div
          animate={{x:["-100%","110%"]}}
          transition={{duration:5,repeat:Infinity,repeatDelay:8,ease:"linear"}}
          style={{position:"absolute",top:0,bottom:0,width:200,
            background:"linear-gradient(90deg,transparent,rgba(255,159,104,.03),transparent)",
            pointerEvents:"none"}}
        />

        {/* Content */}
        <motion.div style={{opacity:heroOpacity,scale:heroScale,y:heroY}}
          className="relative z-10 flex flex-col justify-center min-h-screen px-6 lg:px-16 xl:px-24 pt-24 pb-28">

          {/* Live badge */}
          <motion.div initial={{opacity:0,y:-20}} animate={{opacity:1,y:0}}
            transition={{duration:.7,delay:.2}} style={{marginBottom:28,width:"fit-content"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,padding:"7px 20px",borderRadius:40,
              background:"rgba(255,248,241,.05)",border:"1px solid rgba(255,159,104,.28)",
              backdropFilter:"blur(14px)"}}>
              <div className="pulse-dot green" style={{width:6,height:6}}/>
              <span style={{fontSize:10,fontFamily:"var(--font-mono)",color:"rgba(255,248,241,.72)",letterSpacing:"0.1em"}}>
                LIVE INTELLIGENCE FEED
              </span>
              <span style={{width:1,height:12,background:"rgba(255,248,241,.12)"}}/>
              <motion.span animate={{opacity:[1,.5,1]}} transition={{duration:2,repeat:Infinity}}
                style={{fontSize:10,fontFamily:"var(--font-mono)",color:"#FF9F68"}}>
                {DISRUPTIONS.length} DISRUPTIONS ACTIVE
              </motion.span>
            </div>
          </motion.div>

          {/* Headline stack */}
          <div style={{maxWidth:880}}>
            {["Supply Chain","War Room","× DefenceOps"].map((line,i)=>(
              <motion.div key={line}
                initial={{opacity:0,y:50,clipPath:"inset(100% 0 0 0)"}}
                animate={{opacity:1,y:0,clipPath:"inset(0% 0 0 0)"}}
                transition={{duration:.9,delay:.3+i*.18,ease:[0.16,1,0.3,1]}}>
                {i===1
                  ? <span className="shimmer-text" style={{fontSize:"clamp(42px,7.2vw,90px)",fontWeight:800,
                      lineHeight:1.0,letterSpacing:"-0.025em",display:"block",marginBottom:4,
                      fontFamily:"var(--font-display)"}}>
                      {line}
                    </span>
                  : <h1 style={{fontSize:"clamp(42px,7.2vw,90px)",fontWeight:800,lineHeight:1.0,
                      letterSpacing:"-0.025em",margin:"0 0 4px",fontFamily:"var(--font-display)",
                      color:i===2?"rgba(255,248,241,.32)":"rgba(255,248,241,.96)"}}>
                      {line}
                    </h1>
                }
              </motion.div>
            ))}

            <motion.p initial={{opacity:0,y:20}} animate={{opacity:1,y:0}}
              transition={{duration:.8,delay:.85}}
              style={{fontSize:"clamp(14px,1.7vw,18px)",color:"rgba(255,248,241,.48)",
                maxWidth:560,lineHeight:1.8,marginTop:24,marginBottom:36}}>
              An immersive intelligence platform where 40 global suppliers, $8.2B in defence
              procurement, and geopolitical disruptions are visualized, predicted, and mitigated in real time.
            </motion.p>

            {/* CTAs */}
            <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}}
              transition={{duration:.8,delay:1}} style={{display:"flex",gap:14,flexWrap:"wrap"}}>
              <Link href="/login">
                <motion.button whileHover={{scale:1.04,y:-3}} whileTap={{scale:.97}}
                  style={{padding:"14px 30px",borderRadius:13,border:"none",cursor:"pointer",
                    background:"linear-gradient(135deg,#FF9F68,#FF5D8F)",color:"#fff",
                    fontSize:14,fontWeight:700,fontFamily:"var(--font-display)",letterSpacing:".02em",
                    boxShadow:"0 10px 36px rgba(255,93,143,.45)"}}>
                  Launch Command Center →
                </motion.button>
              </Link>
              <Link href="/login">
                <motion.button whileHover={{scale:1.04,y:-3}} whileTap={{scale:.97}}
                  style={{padding:"14px 30px",borderRadius:13,cursor:"pointer",
                    background:"rgba(255,248,241,.06)",border:"1px solid rgba(255,248,241,.14)",
                    color:"rgba(255,248,241,.82)",fontSize:14,fontWeight:600,
                    fontFamily:"var(--font-display)",backdropFilter:"blur(14px)"}}>
                  Quick Demo Login
                </motion.button>
              </Link>
            </motion.div>
          </div>

          {/* Floating alert cards */}
          <div style={{position:"absolute",right:"4%",top:"18%",display:"flex",flexDirection:"column",gap:10}}>
            {[
              {label:"ACTIVE DISRUPTIONS",value:"6 EVENTS",color:"#EF4444",delay:1.1},
              {label:"AI CONFIDENCE",value:"94.2%",color:"#2DD4BF",delay:1.25},
              {label:"PORTFOLIO RISK",value:"39 / 100",color:"#FF9F68",delay:1.4},
              {label:"CRITICAL ALERTS",value:"3 OPEN",color:"#FF5D8F",delay:1.55},
            ].map(a=><FloatingAlertCard key={a.label} {...a}/>)}
          </div>

          {/* Metrics strip */}
          <motion.div initial={{opacity:0,y:30}} animate={{opacity:1,y:0}}
            transition={{duration:.8,delay:1.2}}
            style={{position:"absolute",bottom:32,left:"4%",right:"4%",
              display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:2}}>
            {[
              {label:"Suppliers",value:"40",color:"#2DD4BF"},
              {label:"Disruptions",value:"6",color:"#EF4444"},
              {label:"Pipeline",value:"$8.2B",color:"#FF9F68"},
              {label:"Risk Score",value:"39/100",color:"#8B5CF6"},
              {label:"ESG Avg",value:"64",color:"#10B981"},
              {label:"Critical",value:"3 risks",color:"#FF5D8F"},
            ].map(m=>(
              <div key={m.label} style={{background:"rgba(255,248,241,.04)",
                border:"1px solid rgba(255,248,241,.07)",borderRadius:10,
                padding:"12px 14px",backdropFilter:"blur(8px)"}}>
                <div style={{fontSize:8,fontFamily:"var(--font-mono)",color:m.color,
                  letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:3}}>{m.label}</div>
                <div style={{fontSize:20,fontWeight:800,color:"#FFF8F1",fontFamily:"var(--font-display)",lineHeight:1}}>{m.value}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>

        {/* Scroll cue */}
        <motion.div animate={{y:[0,12,0]}} transition={{repeat:Infinity,duration:2.2}}
          style={{position:"absolute",bottom:118,right:32,display:"flex",flexDirection:"column",
            alignItems:"center",gap:5}}>
          <div style={{width:1,height:50,background:"linear-gradient(to bottom,transparent,rgba(255,159,104,.6))"}}/>
          <span style={{fontSize:8,fontFamily:"var(--font-mono)",color:"rgba(255,248,241,.25)",
            letterSpacing:"0.12em",writingMode:"vertical-rl"}}>SCROLL</span>
        </motion.div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          § 2 — DISRUPTION STORYTELLING
      ═══════════════════════════════════════════════════════════ */}
      <section style={{...darkSection,padding:"100px 0",position:"relative",overflow:"hidden"}}>
        <div className="topology-grid-blue" style={{position:"absolute",inset:0,opacity:.32}}/>
        <div style={{position:"absolute",top:"20%",right:"-5%",width:400,height:400,borderRadius:"50%",
          background:"radial-gradient(circle,rgba(239,68,68,.07) 0%,transparent 70%)",pointerEvents:"none"}}/>

        <div style={{maxWidth:1160,margin:"0 auto",padding:"0 24px",position:"relative"}}>
          <SLabel n="02" text="Global Disruption Intelligence" color="#FF9F68"/>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:52,alignItems:"center"}}>
            {/* Left */}
            <div>
              <motion.h2 initial={{opacity:0,y:30}} whileInView={{opacity:1,y:0}}
                transition={{duration:.7}}
                style={{fontSize:"clamp(28px,4.5vw,52px)",fontWeight:800,
                  color:"rgba(255,248,241,.94)",fontFamily:"var(--font-display)",lineHeight:1.1,marginBottom:16}}>
                When routes break,<br/><span style={{color:"#FF9F68"}}>AI activates.</span>
              </motion.h2>
              <div style={{display:"flex",flexDirection:"column",gap:9}}>
                {DISRUPTIONS.map((d,i)=>(
                  <motion.div key={d.label}
                    initial={{opacity:0,x:30}} whileInView={{opacity:1,x:0}}
                    transition={{delay:i*.1,duration:.5}}
                    whileHover={{x:4}}
                    style={{background:"rgba(239,68,68,.07)",border:"1px solid rgba(239,68,68,.18)",
                      borderRadius:10,padding:"11px 14px",display:"flex",
                      alignItems:"center",justifyContent:"space-between",gap:12,cursor:"default"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <div className="pulse-dot" style={{width:6,height:6,flexShrink:0}}/>
                      <span style={{fontSize:12,color:"rgba(255,248,241,.85)",fontFamily:"var(--font-mono)"}}>{d.label}</span>
                    </div>
                    <div style={{textAlign:"right",flexShrink:0}}>
                      <div style={{fontSize:12,fontWeight:700,color:"#FF9F68",fontFamily:"var(--font-mono)"}}>{d.impact}</div>
                      <div style={{fontSize:9,color:"rgba(255,248,241,.3)",fontFamily:"var(--font-mono)",textTransform:"uppercase"}}>{d.sev}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
              {/* AI response */}
              <motion.div initial={{opacity:0,y:16}} whileInView={{opacity:1,y:0}}
                transition={{delay:.5,duration:.7}}
                style={{marginTop:18,padding:"18px 20px",borderRadius:14,
                  background:"rgba(45,212,191,.06)",border:"1px solid rgba(45,212,191,.18)"}}>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                  <div className="pulse-dot green" style={{width:6,height:6}}/>
                  <span style={{fontSize:10,fontFamily:"var(--font-mono)",color:"#2DD4BF",letterSpacing:".08em"}}>
                    AI MITIGATION ACTIVE
                  </span>
                </div>
                <p style={{fontSize:12,color:"rgba(255,248,241,.6)",lineHeight:1.65,margin:0}}>
                  Taiwan Strait escalation detected. Routing to Samsung SDI (Korea) + SK Hynix backup.
                  Lead time +12 days. Cost delta +4.2%. Risk exposure reduced <strong style={{color:"#2DD4BF"}}>67%</strong>.
                </p>
              </motion.div>
            </div>

            {/* Right: stat cards */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
              {[
                {val:5510,pre:"$",suf:"M",label:"Active Exposure",color:"#FF5D8F"},
                {val:6,pre:"",suf:"",label:"Live Disruptions",color:"#EF4444"},
                {val:67,pre:"",suf:"%",label:"Risk Reduction",color:"#2DD4BF"},
                {val:15,pre:"",suf:"",label:"Events Monitored",color:"#FF9F68"},
              ].map((s,i)=>(
                <motion.div key={i}
                  initial={{opacity:0,scale:.88}} whileInView={{opacity:1,scale:1}}
                  transition={{delay:i*.12,duration:.6}}
                  whileHover={{scale:1.03}}
                  style={{padding:"24px 18px",borderRadius:16,
                    background:`linear-gradient(135deg,${s.color}10,${s.color}05)`,
                    border:`1px solid ${s.color}22`}}>
                  <div style={{fontSize:34,fontWeight:800,color:s.color,fontFamily:"var(--font-display)",lineHeight:1}}>
                    <AnimNum to={s.val} prefix={s.pre} suffix={s.suf}/>
                  </div>
                  <div style={{fontSize:12,color:"rgba(255,248,241,.42)",marginTop:5}}>{s.label}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          § 3 — ORBIT / AI INTELLIGENCE ECOSYSTEM
      ═══════════════════════════════════════════════════════════ */}
      <section style={{...darkSection,padding:"100px 0",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",inset:0,opacity:.28,
          backgroundImage:"linear-gradient(rgba(139,92,246,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(139,92,246,.08) 1px,transparent 1px)",
          backgroundSize:"52px 52px"}}/>

        <div style={{maxWidth:1160,margin:"0 auto",padding:"0 24px",position:"relative"}}>
          <SLabel n="03" text="AI Command Ecosystem" color="#8B5CF6"/>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:56,alignItems:"center"}}>
            <motion.div initial={{opacity:0,x:-40}} whileInView={{opacity:1,x:0}} transition={{duration:.8}}>
              <h2 style={{fontSize:"clamp(28px,4.5vw,52px)",fontWeight:800,
                color:"rgba(255,248,241,.94)",fontFamily:"var(--font-display)",lineHeight:1.1,marginBottom:18}}>
                Every supplier<br/><span style={{color:"#8B5CF6"}}>in orbit.</span>
              </h2>
              <p style={{fontSize:15,color:"rgba(255,248,241,.45)",lineHeight:1.8,marginBottom:32}}>
                The AI command ecosystem keeps all 40 suppliers in continuous monitoring orbit.
                Critical nodes pulse red. Geopolitical signals flow in real-time. Every connection
                is a live intelligence thread.
              </p>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                {[
                  {v:"40",l:"Suppliers tracked",c:"#8B5CF6"},
                  {v:"98%",l:"System uptime",c:"#2DD4BF"},
                  {v:"<2s",l:"Alert response",c:"#FF9F68"},
                  {v:"∞",l:"Scenario runs",c:"#FF5D8F"},
                ].map((s,i)=>(
                  <motion.div key={i} whileHover={{scale:1.04}}
                    initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}}
                    transition={{delay:i*.1}}
                    style={{padding:"14px 16px",borderRadius:12,
                      background:`${s.c}10`,border:`1px solid ${s.c}22`}}>
                    <div style={{fontSize:28,fontWeight:800,color:s.c,fontFamily:"var(--font-display)"}}>{s.v}</div>
                    <div style={{fontSize:11,color:"rgba(255,248,241,.4)",marginTop:2}}>{s.l}</div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            <motion.div initial={{opacity:0,scale:.85}} whileInView={{opacity:1,scale:1}}
              transition={{duration:.9}} style={{display:"flex",justifyContent:"center"}}>
              <OrbitSystem size={400}/>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          § 4 — RISK DETECTION WALL (warm cream)
      ═══════════════════════════════════════════════════════════ */}
      <section style={{background:"#FFF8F1",padding:"100px 0",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",inset:0,opacity:.4,
          backgroundImage:"linear-gradient(rgba(255,159,104,.055) 1px,transparent 1px),linear-gradient(90deg,rgba(255,159,104,.055) 1px,transparent 1px)",
          backgroundSize:"60px 60px"}}/>
        <div style={{position:"absolute",top:0,left:0,right:0,height:90,
          background:"linear-gradient(to bottom,#0D1525,transparent)"}}/>
        <div style={{position:"absolute",top:"15%",right:"-4%",width:380,height:380,borderRadius:"50%",
          background:"radial-gradient(circle,rgba(255,93,143,.1) 0%,transparent 70%)",pointerEvents:"none"}}/>

        <div style={{maxWidth:1160,margin:"0 auto",padding:"0 24px",position:"relative"}}>
          <motion.div initial={{opacity:0,y:30}} whileInView={{opacity:1,y:0}} transition={{duration:.7}}>
            <div style={{fontSize:9,fontFamily:"var(--font-mono)",color:"#FF5D8F",
              letterSpacing:".14em",marginBottom:10,textTransform:"uppercase"}}>04 — AI RISK DETECTION WALL</div>
            <h2 style={{fontSize:"clamp(28px,4.5vw,52px)",fontWeight:800,color:"#1a1a2e",
              fontFamily:"var(--font-display)",lineHeight:1.1,marginBottom:12}}>
              Every risk, scored.<br/>
              <span className="shimmer-text">Every threat, mitigated.</span>
            </h2>
            <p style={{fontSize:15,color:"#777",maxWidth:520,lineHeight:1.7,marginBottom:44}}>
              Hover any card to reveal the AI-generated mitigation strategy. Live data from SQLite.
            </p>
          </motion.div>

          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(268px,1fr))",gap:14}}>
            {RISK_CARDS.map((c,i)=><RiskCard key={i} card={c} i={i}/>)}
          </div>

          {/* MC snapshot banner */}
          <motion.div initial={{opacity:0,y:36}} whileInView={{opacity:1,y:0}}
            transition={{duration:.8,delay:.3}}
            style={{marginTop:44,padding:"28px 36px",borderRadius:22,
              background:"rgba(255,248,241,.97)",border:"1px solid rgba(255,159,104,.14)",
              boxShadow:"0 16px 64px rgba(255,159,104,.08)",
              display:"flex",alignItems:"center",gap:36,flexWrap:"wrap"}}>
            <div>
              <div style={{fontSize:9,fontFamily:"var(--font-mono)",color:"#FF9F68",letterSpacing:".1em",marginBottom:5}}>MONTE CARLO ENGINE</div>
              <div style={{fontSize:36,fontWeight:800,color:"#1a1a2e",fontFamily:"var(--font-display)",lineHeight:1}}>1,000 runs</div>
              <div style={{fontSize:11,color:"#999"}}>probabilistic scenarios</div>
            </div>
            {MC_OUTCOMES.map(p=>(
              <motion.div key={p.pct} whileHover={{scale:1.06}}>
                <div style={{fontSize:9,fontFamily:"var(--font-mono)",color:p.col,letterSpacing:".06em",marginBottom:3}}>{p.pct} — {p.label}</div>
                <div style={{fontSize:26,fontWeight:800,color:"#1a1a2e",fontFamily:"var(--font-display)"}}>{p.val}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          § 5 — MONTE CARLO EXPERIENCE
      ═══════════════════════════════════════════════════════════ */}
      <section style={{...darkSection,padding:"100px 0",position:"relative",overflow:"hidden"}}>
        <div className="topology-grid-blue" style={{position:"absolute",inset:0,opacity:.25}}/>

        <div style={{maxWidth:1160,margin:"0 auto",padding:"0 24px",position:"relative"}}>
          <SLabel n="05" text="Monte Carlo Experience" color="#2DD4BF"/>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:56,alignItems:"center"}}>
            <motion.div initial={{opacity:0,x:-40}} whileInView={{opacity:1,x:0}} transition={{duration:.8}}>
              <h2 style={{fontSize:"clamp(26px,4vw,48px)",fontWeight:800,
                color:"rgba(255,248,241,.94)",fontFamily:"var(--font-display)",lineHeight:1.1,marginBottom:18}}>
                1,000 futures.<br/><span style={{color:"#2DD4BF"}}>One decision.</span>
              </h2>
              <p style={{fontSize:15,color:"rgba(255,248,241,.42)",lineHeight:1.78,marginBottom:32}}>
                Each animated path represents a possible supply chain future. 
                AI narrows probabilistic chaos into optimized procurement decisions with quantified P-values.
              </p>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                {MC_OUTCOMES.map((p,i)=>(
                  <motion.div key={p.pct}
                    initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}}
                    transition={{delay:i*.1,duration:.6}}
                    whileHover={{scale:1.04,y:-2}}
                    style={{padding:"16px",borderRadius:12,
                      background:`linear-gradient(135deg,${p.col}10,${p.col}05)`,
                      border:`1px solid ${p.col}22`}}>
                    <div style={{fontSize:9,fontFamily:"var(--font-mono)",color:p.col,letterSpacing:".08em",marginBottom:4}}>{p.pct}</div>
                    <div style={{fontSize:24,fontWeight:800,color:"rgba(255,248,241,.9)",fontFamily:"var(--font-display)"}}>{p.val}</div>
                    <div style={{fontSize:10,color:"rgba(255,248,241,.35)",marginTop:2}}>{p.label}</div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            <motion.div initial={{opacity:0,scale:.9}} whileInView={{opacity:1,scale:1}}
              transition={{duration:.9}}
              style={{height:370,borderRadius:18,overflow:"hidden",
                border:"1px solid rgba(45,212,191,.14)",
                boxShadow:"0 0 60px rgba(45,212,191,.1),0 0 0 1px rgba(45,212,191,.05)"}}>
              <MonteCarloCanvas/>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          § 6 — ESG INTELLIGENCE (green dark)
      ═══════════════════════════════════════════════════════════ */}
      <section style={{background:"linear-gradient(135deg,#071A0E 0%,#0D1A2E 55%,#071A0E 100%)",
        padding:"100px 0",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",inset:0,opacity:.28,
          backgroundImage:"linear-gradient(rgba(45,212,191,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(45,212,191,.08) 1px,transparent 1px)",
          backgroundSize:"54px 54px"}}/>
        <div style={{position:"absolute",top:"18%",left:"4%",width:500,height:500,borderRadius:"50%",
          background:"radial-gradient(circle,rgba(16,185,129,.07) 0%,transparent 70%)",pointerEvents:"none"}}/>

        <div style={{maxWidth:1160,margin:"0 auto",padding:"0 24px",position:"relative"}}>
          <motion.div initial={{opacity:0,y:30}} whileInView={{opacity:1,y:0}} transition={{duration:.7}}
            style={{textAlign:"center",marginBottom:52}}>
            <SLabel n="06" text="ESG Intelligence Ecosystem" color="#2DD4BF"/>
            <h2 style={{fontSize:"clamp(28px,4.5vw,52px)",fontWeight:800,
              color:"rgba(255,248,241,.94)",fontFamily:"var(--font-display)",lineHeight:1.1,margin:"0 0 14px"}}>
              Sustainability is a<br/><span style={{color:"#2DD4BF"}}>living intelligence layer.</span>
            </h2>
            <p style={{fontSize:15,color:"rgba(255,248,241,.4)",maxWidth:480,margin:"0 auto",lineHeight:1.7}}>
              Scope 3 carbon per supplier · CSRD 2026 readiness · ESG across 40 global vendors.
            </p>
          </motion.div>

          <div style={{display:"flex",justifyContent:"center",gap:28,flexWrap:"wrap",marginBottom:48}}>
            {ESG_RINGS.map(e=><ESGRing key={e.label} {...e}/>)}
          </div>

          <motion.div initial={{opacity:0,y:30}} whileInView={{opacity:1,y:0}} transition={{duration:.8}}
            style={{padding:"28px 32px",borderRadius:20,
              background:"rgba(45,212,191,.05)",border:"1px solid rgba(45,212,191,.13)",
              display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:22}}>
            {[
              {l:"CSRD Compliant",v:"62%",n:"23/37 Tier 1+2",c:"#2DD4BF"},
              {l:"Total Scope 3",v:"1.1M",n:"tons CO₂e/yr",c:"#10B981"},
              {l:"ESG Portfolio Avg",v:"64",n:"/100 score",c:"#06B6D4"},
              {l:"YTD Improvement",v:"+4.2",n:"pts vs last year",c:"#2DD4BF"},
              {l:"Excellent ESG",v:"15",n:"suppliers ≥75",c:"#10B981"},
            ].map(s=>(
              <motion.div key={s.l} whileHover={{scale:1.04}}>
                <div style={{fontSize:30,fontWeight:800,color:s.c,fontFamily:"var(--font-display)"}}>{s.v}</div>
                <div style={{fontSize:12,color:"rgba(255,248,241,.65)",fontWeight:500,marginTop:2}}>{s.l}</div>
                <div style={{fontSize:10,color:"rgba(255,248,241,.3)"}}>{s.n}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          § 7 — DEFENCE PROCUREMENT
      ═══════════════════════════════════════════════════════════ */}
      <section style={{background:"linear-gradient(180deg,#110A28 0%,#0D0F1A 100%)",
        padding:"100px 0",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",inset:0,opacity:.26,
          backgroundImage:"linear-gradient(rgba(139,92,246,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(139,92,246,.08) 1px,transparent 1px)",
          backgroundSize:"52px 52px"}}/>
        <div style={{position:"absolute",top:"25%",right:"8%",width:380,height:380,borderRadius:"50%",
          background:"radial-gradient(circle,rgba(139,92,246,.09) 0%,transparent 70%)",pointerEvents:"none"}}/>

        <div style={{maxWidth:1160,margin:"0 auto",padding:"0 24px",position:"relative"}}>
          <SLabel n="07" text="Defence Procurement Network" color="#8B5CF6"/>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1.1fr",gap:56,alignItems:"center"}}>
            <motion.div initial={{opacity:0,x:-40}} whileInView={{opacity:1,x:0}} transition={{duration:.8}}>
              <h2 style={{fontSize:"clamp(26px,4vw,48px)",fontWeight:800,
                color:"rgba(255,248,241,.94)",fontFamily:"var(--font-display)",lineHeight:1.1,marginBottom:18}}>
                $8.2B pipeline.<br/>
                <span style={{color:"#8B5CF6"}}>ITAR compliant.<br/>Offset tracked.</span>
              </h2>
              <p style={{fontSize:14,color:"rgba(255,248,241,.42)",lineHeight:1.78,marginBottom:26}}>
                Every defence order tracked from RFQ to delivery.
                ITAR compliance verified. Offset obligations monitored across 20 active orders.
              </p>
              <div style={{display:"flex",flexWrap:"wrap",gap:7}}>
                {["Lockheed Martin","Airbus Defence","Rolls-Royce","Thales Group",
                  "Rheinmetall AG","General Electric","Safran Aerospace","Honeywell"].map(oem=>(
                  <motion.span key={oem} whileHover={{scale:1.05,y:-1}}
                    style={{fontSize:10,fontFamily:"var(--font-mono)",padding:"4px 11px",
                      borderRadius:6,background:"rgba(139,92,246,.09)",
                      color:"#8B5CF6",border:"1px solid rgba(139,92,246,.18)",cursor:"default"}}>
                    {oem}
                  </motion.span>
                ))}
              </div>
            </motion.div>

            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {[
                {id:"PO001",item:"Advanced Missile Guidance Mk-IV",value:"$100.8M",status:"approved",itar:true,col:"#EF4444"},
                {id:"PO002",item:"Rolls-Royce AE 2100 Turboprops",value:"$100M",status:"in-transit",itar:true,col:"#F97316"},
                {id:"PO011",item:"GE F414 Fighter Jet Engines",value:"$448M",status:"approved",itar:true,col:"#8B5CF6"},
                {id:"PO017",item:"K2 Black Panther MBT Transfer",value:"$320M",status:"negotiation",itar:false,col:"#F59E0B"},
                {id:"PO014",item:"Palantir Gotham Intel Platform",value:"$24M",status:"approved",itar:true,col:"#3B82F6"},
              ].map((po,i)=>(
                <motion.div key={po.id}
                  initial={{opacity:0,x:40}} whileInView={{opacity:1,x:0}}
                  transition={{delay:i*.1,duration:.6}}
                  whileHover={{x:-4,background:"rgba(255,248,241,.05)"}}
                  style={{padding:"12px 16px",borderRadius:12,
                    background:"rgba(255,248,241,.03)",border:`1px solid rgba(139,92,246,.14)`,
                    display:"flex",alignItems:"center",gap:12,cursor:"pointer",transition:"background .2s"}}>
                  <div style={{fontSize:8,fontFamily:"var(--font-mono)",color:"#8B5CF6",minWidth:44,letterSpacing:".06em"}}>{po.id}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:12,color:"rgba(255,248,241,.82)",fontWeight:500,
                      overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{po.item}</div>
                    <div style={{display:"flex",gap:5,marginTop:3}}>
                      <span style={{fontSize:8,padding:"1px 5px",borderRadius:3,
                        background:`${po.col}15`,color:po.col,fontFamily:"var(--font-mono)"}}>
                        {po.status.toUpperCase()}
                      </span>
                      {po.itar&&<span style={{fontSize:8,padding:"1px 5px",borderRadius:3,
                        background:"rgba(16,185,129,.12)",color:"#10B981",fontFamily:"var(--font-mono)"}}>✓ ITAR</span>}
                    </div>
                  </div>
                  <div style={{fontSize:13,fontWeight:800,color:"#8B5CF6",fontFamily:"var(--font-display)",flexShrink:0}}>{po.value}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          § 8 — MODULES (warm cream)
      ═══════════════════════════════════════════════════════════ */}
      <section style={{background:"#FFF8F1",padding:"100px 0",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:0,left:0,right:0,height:100,
          background:"linear-gradient(to bottom,#0D0F1A,transparent)"}}/>
        <div style={{position:"absolute",top:"20%",right:"-4%",width:460,height:460,borderRadius:"50%",
          background:"radial-gradient(circle,rgba(255,159,104,.09) 0%,transparent 70%)",pointerEvents:"none"}}/>

        <div style={{maxWidth:1160,margin:"0 auto",padding:"0 24px",position:"relative"}}>
          <motion.div initial={{opacity:0,y:30}} whileInView={{opacity:1,y:0}}
            transition={{duration:.7}} style={{textAlign:"center",marginBottom:52}}>
            <div style={{fontSize:9,fontFamily:"var(--font-mono)",color:"#FF9F68",
              letterSpacing:".14em",marginBottom:12,textTransform:"uppercase"}}>08 — INTELLIGENCE MODULES</div>
            <h2 style={{fontSize:"clamp(28px,4.5vw,52px)",fontWeight:800,color:"#1a1a2e",
              fontFamily:"var(--font-display)",lineHeight:1.1,margin:0}}>
              Five modules.<br/>
              <span className="shimmer-text">One unified operations wall.</span>
            </h2>
          </motion.div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(270px,1fr))",gap:16}}>
            {MODULES.map((m,i)=><ModuleCard key={m.tag} mod={m} i={i}/>)}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          § 9 — FINAL CTA
      ═══════════════════════════════════════════════════════════ */}
      <section style={{...darkSection,padding:"112px 0",position:"relative",overflow:"hidden"}}>
        <div className="topology-grid-blue" style={{position:"absolute",inset:0,opacity:.36}}/>

        {/* Orbit rings */}
        {[200,320,440,580].map((r,i)=>(
          <motion.div key={i}
            animate={{rotate:i%2===0?360:-360}}
            transition={{duration:20+i*7,repeat:Infinity,ease:"linear"}}
            style={{position:"absolute",top:"50%",left:"50%",
              border:`1px solid rgba(255,159,104,${.07-i*.013})`,
              width:r*2,height:r*2,borderRadius:"50%",
              transform:"translate(-50%,-50%)",pointerEvents:"none"}}/>
        ))}

        {/* Central glow */}
        <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",
          width:300,height:300,borderRadius:"50%",
          background:"radial-gradient(circle,rgba(255,159,104,.14) 0%,transparent 70%)",
          pointerEvents:"none"}}/>

        {/* Scan sweep */}
        <motion.div animate={{x:["-100%","110%"]}}
          transition={{duration:6,repeat:Infinity,repeatDelay:10,ease:"linear"}}
          style={{position:"absolute",top:0,bottom:0,width:180,
            background:"linear-gradient(90deg,transparent,rgba(255,159,104,.04),transparent)",
            pointerEvents:"none"}}/>

        <div style={{maxWidth:840,margin:"0 auto",padding:"0 24px",position:"relative",textAlign:"center"}}>
          <motion.div initial={{opacity:0,scale:.92}} whileInView={{opacity:1,scale:1}}
            transition={{duration:1,ease:[0.16,1,0.3,1]}}>

            <div style={{fontSize:9,fontFamily:"var(--font-mono)",color:"#FF9F68",
              letterSpacing:".16em",marginBottom:22,textTransform:"uppercase"}}>
              AI COMMAND CENTER — READY
            </div>

            <h2 style={{fontSize:"clamp(34px,5.5vw,70px)",fontWeight:800,
              color:"rgba(255,248,241,.95)",fontFamily:"var(--font-display)",lineHeight:1.05,marginBottom:22}}>
              The intelligence wall<br/>
              <span className="shimmer-text">is waiting for you.</span>
            </h2>

            <p style={{fontSize:17,color:"rgba(255,248,241,.4)",maxWidth:520,margin:"0 auto 44px",lineHeight:1.78}}>
              40 suppliers · 15 disruption events · $8.2B procurement pipeline ·
              Monte Carlo simulations · ESG intelligence · Defence ITAR compliance.
            </p>

            <div style={{display:"flex",gap:14,justifyContent:"center",flexWrap:"wrap",marginBottom:40}}>
              <Link href="/login">
                <motion.button whileHover={{scale:1.06,y:-4}} whileTap={{scale:.97}}
                  style={{padding:"17px 38px",borderRadius:14,border:"none",cursor:"pointer",
                    background:"linear-gradient(135deg,#FF9F68,#FF5D8F)",color:"#fff",
                    fontSize:15,fontWeight:700,fontFamily:"var(--font-display)",letterSpacing:".02em",
                    boxShadow:"0 14px 50px rgba(255,93,143,.45)"}}>
                  Enter the Command Center →
                </motion.button>
              </Link>
              <Link href="/login">
                <motion.button whileHover={{scale:1.06,y:-4}} whileTap={{scale:.97}}
                  style={{padding:"17px 38px",borderRadius:14,cursor:"pointer",
                    background:"rgba(255,248,241,.06)",border:"1px solid rgba(255,248,241,.13)",
                    color:"rgba(255,248,241,.82)",fontSize:15,fontWeight:600,
                    fontFamily:"var(--font-display)",backdropFilter:"blur(14px)"}}>
                  Quick Demo Login
                </motion.button>
              </Link>
            </div>

            <div style={{display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap"}}>
              {MODULES.map(m=>(
                <Link key={m.tag} href="/login">
                  <motion.span whileHover={{y:-2,scale:1.05}}
                    style={{display:"inline-block",fontSize:10,fontFamily:"var(--font-mono)",
                      padding:"5px 13px",borderRadius:8,background:`${m.color}10`,
                      color:m.color,border:`1px solid ${m.color}22`,cursor:"pointer",letterSpacing:".06em"}}>
                    {m.name}
                  </motion.span>
                </Link>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{background:"#070B14",borderTop:"1px solid rgba(59,130,246,.07)",
        padding:"26px 24px",display:"flex",alignItems:"center",
        justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
        <div style={{fontSize:12,fontWeight:700,color:"rgba(255,248,241,.32)",fontFamily:"var(--font-display)"}}>
          SupplyShield × DefenceOps Pro
        </div>
        <div style={{fontSize:10,fontFamily:"var(--font-mono)",color:"rgba(255,248,241,.16)"}}>
          MBA SCM Portfolio · Next.js 15 · Framer Motion · SQLite
        </div>
        <div style={{display:"flex",gap:14}}>
          {[{h:"/login",l:"ENTER"},{h:"/login",l:"ANALYTICS"},{h:"/login",l:"MODULES"}].map(x=>(
            <Link key={x.l} href={x.h}>
              <span style={{fontSize:10,fontFamily:"var(--font-mono)",color:"rgba(255,248,241,.22)",cursor:"pointer"}}>{x.l}</span>
            </Link>
          ))}
        </div>
      </footer>
    </div>
  );
}
