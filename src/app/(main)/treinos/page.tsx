"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LabelList,
  LineChart, Line, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from "recharts";
import { MapPin, Clock, Zap, Target, Calendar, ChevronDown, Activity } from "lucide-react";
import FilterSheet from "@/components/FilterSheet";

const formatPaceStr = (p: number) => {
  if (!p) return "0'00\"/km";
  const m = Math.floor(p), s = Math.round((p-m)*60);
  return `${m}'${s.toString().padStart(2,'0')}"/km`;
};

const formatTime = (sec: number) => {
  const h = Math.floor(sec/3600), m = Math.floor((sec%3600)/60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const getGroupKey = (dateString: string, daysDiff: number) => {
  const d = new Date(dateString + "T12:00:00");
  if (daysDiff >= 730) return d.getFullYear().toString();
  if (daysDiff > 60) return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  if (daysDiff >= 14) {
    const day = d.getDay(); const sow = new Date(d); sow.setDate(d.getDate()-day);
    return `${sow.getFullYear()}-${String(sow.getMonth()+1).padStart(2,'0')}-${String(sow.getDate()).padStart(2,'0')}`;
  }
  return dateString;
};

const formatChartLabel = (key: string, diff: number) => {
  if (!key) return "";
  if (key.length === 4) return key;
  if (key.length === 7) { const [,m] = key.split("-"); return m; }
  const [,m,d] = key.split("-");
  return `${d}/${m}`;
};

export default function TreinosPage() {
  const [loading, setLoading] = useState(true);
  const [workouts, setWorkouts] = useState<any[]>([]);
  const [activeView, setActiveView] = useState<"resumo"|"analises">("resumo");

  const [periodType, setPeriodType] = useState("30");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  useEffect(() => {
    async function fetchData() {
      const { data } = await supabase.from("running_workouts").select("*").order("date", { ascending: true });
      if (data) setWorkouts(data);
      setLoading(false);
    }
    fetchData();
  }, []);

  const periodLabels: Record<string,string> = {
    today:"Hoje", yesterday:"Ontem", "7":"7 dias", "30":"30 dias", "90":"90 dias", "365":"1 ano"
  };

  const { filteredWorkouts, daysDiff, currentStartDate, currentEndDate } = useMemo(() => {
    const today = new Date(); today.setHours(23,59,59,999);
    let startDate = new Date(), endDate = new Date(today);

    if (periodType==="today") { startDate.setHours(0,0,0,0); }
    else if (periodType==="yesterday") { startDate.setDate(today.getDate()-1); startDate.setHours(0,0,0,0); endDate=new Date(startDate); endDate.setHours(23,59,59,999); }
    else if (periodType==="custom") {
      if (customStartDate) { const [sy,sm,sd]=customStartDate.split("-"); startDate=new Date(parseInt(sy),parseInt(sm)-1,parseInt(sd),0,0,0,0); }
      if (customEndDate) { const [ey,em,ed]=customEndDate.split("-"); endDate=new Date(parseInt(ey),parseInt(em)-1,parseInt(ed),23,59,59,999); }
      else { endDate=new Date(startDate); endDate.setHours(23,59,59,999); }
    } else {
      const p=parseInt(periodType);
      if (!isNaN(p)) { startDate.setDate(today.getDate()-p+1); startDate.setHours(0,0,0,0); }
    }

    const diffTime=Math.abs(endDate.getTime()-startDate.getTime());
    let calcDiff=Math.ceil(diffTime/(1000*60*60*24)); if(calcDiff<1) calcDiff=1;

    const filterByDate = (item:any) => {
      const [y,m,d]=item.date.split("-");
      const itemD=new Date(parseInt(y),parseInt(m)-1,parseInt(d),12,0,0);
      return itemD>=startDate && itemD<=endDate;
    };

    return { filteredWorkouts:workouts.filter(filterByDate), daysDiff:calcDiff, currentStartDate:startDate, currentEndDate:endDate };
  }, [workouts, periodType, customStartDate, customEndDate]);

  const totalDistance = filteredWorkouts.reduce((a,c)=>a+Number(c.distance_km),0);
  const totalDuration = filteredWorkouts.reduce((a,c)=>a+Number(c.duration_seconds),0);
  const totalRuns = filteredWorkouts.length;
  const avgDistance = totalRuns>0 ? totalDistance/totalRuns : 0;
  const globalAvgPace = totalDuration>0&&totalDistance>0 ? (totalDuration/60)/totalDistance : 0;

  const evolutionData = useMemo(() => {
    const totals: Record<string,{date:string;Distancia:number;Duracao:number}> = {};
    if (currentStartDate && daysDiff) {
      for (let i=0;i<daysDiff;i++) { const d=new Date(currentStartDate); d.setDate(d.getDate()+i); const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; const k=getGroupKey(ds,daysDiff); if(!totals[k]) totals[k]={date:k,Distancia:0,Duracao:0}; }
    }
    filteredWorkouts.forEach(w => { const k=getGroupKey(w.date,daysDiff); if(!totals[k]) totals[k]={date:k,Distancia:0,Duracao:0}; totals[k].Distancia+=Number(w.distance_km); totals[k].Duracao+=Number(w.duration_seconds); });
    return Object.values(totals).map(t=>({date:t.date,Distancia:Number(t.Distancia.toFixed(2)),Pace:t.Distancia>0?Number(((t.Duracao/60)/t.Distancia).toFixed(2)):null})).sort((a,b)=>a.date.localeCompare(b.date));
  }, [filteredWorkouts, daysDiff, currentStartDate]);

  const distanceByTypeData = useMemo(() => {
    const t: Record<string,number> = {};
    filteredWorkouts.forEach(w => { t[w.type]=(t[w.type]||0)+Number(w.distance_km); });
    return Object.entries(t).map(([name,value])=>({name:name.charAt(0).toUpperCase()+name.slice(1),value:Number(value.toFixed(2))})).sort((a,b)=>b.value-a.value);
  }, [filteredWorkouts]);

  const dayOfWeekData = useMemo(() => {
    const totals: Record<string,number> = {"Dom":0,"Seg":0,"Ter":0,"Qua":0,"Qui":0,"Sex":0,"Sáb":0};
    const days = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
    filteredWorkouts.forEach(w => { const di=new Date(w.date+"T12:00:00").getDay(); totals[days[di]]+=Number(w.distance_km); });
    return Object.entries(totals).map(([day,value])=>({day,Distancia:Number(value.toFixed(2))}));
  }, [filteredWorkouts]);

  const runsByTypeData = useMemo(() => {
    const t: Record<string,number> = {};
    filteredWorkouts.forEach(w => { const ts=w.type.charAt(0).toUpperCase()+w.type.slice(1); t[ts]=(t[ts]||0)+1; });
    return Object.entries(t).map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value);
  }, [filteredWorkouts]);

  const formattedStart = currentStartDate?.toLocaleDateString('pt-BR') || "";
  const formattedEnd = currentEndDate?.toLocaleDateString('pt-BR') || "";
  const periodLabel = periodType==="custom" ? `${formattedStart} - ${formattedEnd}` : periodLabels[periodType] || "";

  if (loading) {
    return <div style={{display:"flex",height:"60vh",alignItems:"center",justifyContent:"center"}}><p className="text-secondary">Carregando treinos...</p></div>;
  }

  return (
    <div className="animate-fade-in">
      <div style={{marginBottom:"20px"}}>
        <h1 style={{fontSize:"22px",fontWeight:"700",marginBottom:"4px"}}>🏃 Treinos</h1>
        <p className="text-secondary" style={{fontSize:"13px"}}>Seus treinos de corrida</p>
      </div>

      <button onClick={()=>setIsFilterOpen(true)} style={{display:"flex",alignItems:"center",gap:"8px",padding:"10px 16px",background:"rgba(255,255,255,0.04)",border:"1px solid var(--border-color)",borderRadius:"12px",color:"white",cursor:"pointer",marginBottom:"20px",fontSize:"14px",fontWeight:"500",width:"100%",justifyContent:"space-between"}}>
        <span style={{display:"flex",alignItems:"center",gap:"8px"}}><Calendar size={16} className="text-secondary" />{periodLabel}</span>
        <ChevronDown size={16} className="text-secondary" />
      </button>

      <FilterSheet isOpen={isFilterOpen} onClose={()=>setIsFilterOpen(false)} periodType={periodType} onPeriodChange={setPeriodType} periodLabels={periodLabels} customStartDate={customStartDate} customEndDate={customEndDate} onCustomDateChange={(s,e)=>{setCustomStartDate(s);setCustomEndDate(e);setPeriodType("custom");}} accentColor="var(--color-green)" />

      <div className="view-tabs">
        <button className={`view-tab ${activeView==="resumo"?"active":""}`} onClick={()=>setActiveView("resumo")} style={activeView==="resumo"?{background:"rgba(46,204,113,0.2)"}:{}}>Resumo</button>
        <button className={`view-tab ${activeView==="analises"?"active":""}`} onClick={()=>setActiveView("analises")} style={activeView==="analises"?{background:"rgba(46,204,113,0.2)"}:{}}>Análises</button>
      </div>

      {activeView==="resumo" ? (
        <>
          <div className="card-grid" style={{marginBottom:"20px"}}>
            <div className="glass-panel" style={{padding:"16px"}}>
              <div className="flex-between" style={{marginBottom:"8px"}}><span className="text-secondary" style={{fontSize:"12px",fontWeight:"500"}}>Distância</span><MapPin size={16} className="text-green" /></div>
              <h2 style={{fontSize:"20px",fontWeight:"700"}}>{totalDistance.toFixed(1)} km</h2>
            </div>
            <div className="glass-panel" style={{padding:"16px"}}>
              <div className="flex-between" style={{marginBottom:"8px"}}><span className="text-secondary" style={{fontSize:"12px",fontWeight:"500"}}>Tempo</span><Clock size={16} color="#3498db" /></div>
              <h2 style={{fontSize:"20px",fontWeight:"700"}}>{formatTime(totalDuration)}</h2>
            </div>
            <div className="glass-panel" style={{padding:"16px"}}>
              <div className="flex-between" style={{marginBottom:"8px"}}><span className="text-secondary" style={{fontSize:"12px",fontWeight:"500"}}>Pace Médio</span><Zap size={16} color="#f1c40f" /></div>
              <h2 style={{fontSize:"20px",fontWeight:"700"}}>{formatPaceStr(globalAvgPace)}</h2>
            </div>
            <div className="glass-panel" style={{padding:"16px"}}>
              <div className="flex-between" style={{marginBottom:"8px"}}><span className="text-secondary" style={{fontSize:"12px",fontWeight:"500"}}>Treinos</span><Target size={16} color="var(--color-purple-light)" /></div>
              <h2 style={{fontSize:"20px",fontWeight:"700"}}>{totalRuns}</h2>
              <p style={{fontSize:"11px",color:"var(--text-secondary)",marginTop:"2px"}}>{avgDistance.toFixed(1)} km/treino</p>
            </div>
          </div>

          {/* Performance Insight */}
          {totalRuns > 0 && (
            <div className="glass-panel" style={{padding:"16px",marginBottom:"20px",borderLeft:"3px solid var(--color-green)"}}>
              <div style={{display:"flex",alignItems:"center",gap:"8px",marginBottom:"8px"}}>
                <Activity size={16} className="text-green" />
                <h3 style={{fontSize:"14px",fontWeight:"600"}}>Desempenho</h3>
              </div>
              <p className="text-secondary" style={{fontSize:"13px",lineHeight:"1.5"}}>
                Você realizou <strong style={{color:"white"}}>{totalRuns} treinos</strong> neste período com pace médio de <strong style={{color:"white"}}>{formatPaceStr(globalAvgPace)}</strong>.
              </p>
            </div>
          )}

          {/* Distance Evolution */}
          <div className="glass-panel" style={{padding:"16px",marginBottom:"20px"}}>
            <h3 style={{fontSize:"15px",fontWeight:"600",marginBottom:"16px"}}>Evolução de Distância</h3>
            <div style={{height:"200px"}}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={evolutionData} margin={{top:10,right:10,left:-10,bottom:0}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="date" stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v)=>formatChartLabel(v,daysDiff)} />
                  <YAxis stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v)=>`${v}km`} domain={['auto','auto']} />
                  <RechartsTooltip formatter={(v:any)=>`${v} km`} contentStyle={{background:'#14141e',border:'1px solid var(--border-color)',borderRadius:'12px'}} itemStyle={{color:'#fff'}} />
                  <Line type="monotone" dataKey="Distancia" stroke="var(--color-green)" strokeWidth={2} dot={{r:3,fill:"var(--color-green)"}} connectNulls={true} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Radar Chart */}
          <div className="glass-panel" style={{padding:"16px"}}>
            <h3 style={{fontSize:"15px",fontWeight:"600",marginBottom:"16px"}}>Distância por Dia</h3>
            <div style={{height:"250px"}}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={dayOfWeekData}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="day" stroke="var(--text-secondary)" fontSize={11} />
                  <PolarRadiusAxis angle={30} domain={[0,'auto']} tick={false} axisLine={false} />
                  <Radar name="Distância" dataKey="Distancia" stroke="var(--color-green)" fill="var(--color-green)" fillOpacity={0.35} />
                  <RechartsTooltip formatter={(v:any)=>`${v} km`} contentStyle={{background:'#14141e',border:'1px solid var(--border-color)',borderRadius:'12px'}} itemStyle={{color:'#fff'}} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Pace Evolution */}
          <div className="glass-panel" style={{padding:"16px",marginBottom:"20px"}}>
            <h3 style={{fontSize:"15px",fontWeight:"600",marginBottom:"16px"}}>Evolução do Pace</h3>
            <div style={{height:"220px"}}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={evolutionData} margin={{top:10,right:10,left:-10,bottom:0}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="date" stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v)=>formatChartLabel(v,daysDiff)} />
                  <YAxis stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v)=>formatPaceStr(v)} domain={['auto','auto']} />
                  <RechartsTooltip formatter={(v:any)=>formatPaceStr(Number(v))} contentStyle={{background:'#14141e',border:'1px solid var(--border-color)',borderRadius:'12px'}} itemStyle={{color:'#fff'}} />
                  <Line type="monotone" dataKey="Pace" stroke="#f1c40f" strokeWidth={2} dot={{r:3,fill:"#f1c40f"}} connectNulls={true} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Distance by Type */}
          <div className="glass-panel" style={{padding:"16px",marginBottom:"20px"}}>
            <h3 style={{fontSize:"15px",fontWeight:"600",marginBottom:"16px"}}>Distância por Tipo</h3>
            <div style={{height:`${Math.max(180,distanceByTypeData.length*50)}px`}}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distanceByTypeData} layout="vertical" margin={{top:0,right:60,left:0,bottom:0}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                  <XAxis type="number" stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v)=>`${v}km`} />
                  <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" fontSize={11} tickLine={false} axisLine={false} width={80} />
                  <RechartsTooltip formatter={(v:any)=>`${v} km`} contentStyle={{background:'#14141e',border:'1px solid var(--border-color)',borderRadius:'12px'}} itemStyle={{color:'#fff'}} />
                  <Bar dataKey="value" fill="var(--color-green)" radius={[0,4,4,0]}>
                    <LabelList dataKey="value" position="right" formatter={(v:any)=>`${v} km`} style={{fontSize:'10px',fill:'var(--text-secondary)'}} />
                    {distanceByTypeData.map((e,i)=>(<Cell key={i} fill={i===0?"var(--color-green)":"var(--color-green-light)"} />))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Runs by Type */}
          <div className="glass-panel" style={{padding:"16px"}}>
            <h3 style={{fontSize:"15px",fontWeight:"600",marginBottom:"16px"}}>Treinos por Tipo</h3>
            <div style={{height:"220px"}}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={runsByTypeData} margin={{top:20,right:20,left:0,bottom:0}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                  <RechartsTooltip formatter={(v:any)=>`${v} treino(s)`} contentStyle={{background:'#14141e',border:'1px solid var(--border-color)',borderRadius:'12px'}} itemStyle={{color:'#fff'}} />
                  <Bar dataKey="value" fill="var(--color-green-light)" radius={[4,4,0,0]}>
                    <LabelList dataKey="value" position="top" style={{fontSize:'11px',fill:'var(--text-secondary)'}} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
