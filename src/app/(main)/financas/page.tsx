"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LabelList,
  LineChart, Line, Cell
} from "recharts";
import { TrendingUp, TrendingDown, DollarSign, Activity, Calendar, ChevronDown } from "lucide-react";
import FilterSheet from "@/components/FilterSheet";

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);

const getGroupKey = (dateString: string, daysDiff: number) => {
  const d = new Date(dateString + "T12:00:00");
  if (daysDiff >= 730) return d.getFullYear().toString();
  if (daysDiff > 60) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  if (daysDiff >= 14) {
    const day = d.getDay();
    const sow = new Date(d); sow.setDate(d.getDate() - day);
    return `${sow.getFullYear()}-${String(sow.getMonth() + 1).padStart(2, '0')}-${String(sow.getDate()).padStart(2, '0')}`;
  }
  return dateString;
};

const formatChartLabel = (key: string, diff: number) => {
  if (!key) return "";
  if (key.length === 4) return key;
  if (key.length === 7) { const [y, m] = key.split("-"); return `${m}/${y}`; }
  const [y, m, d] = key.split("-");
  if (diff >= 14 && diff <= 60) return `${d}/${m}`;
  return `${d}/${m}`;
};

export default function FinancasPage() {
  const [loading, setLoading] = useState(true);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [incomes, setIncomes] = useState<any[]>([]);
  const [activeView, setActiveView] = useState<"resumo" | "analises">("resumo");

  // Filters
  const [periodType, setPeriodType] = useState("30");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  useEffect(() => {
    async function fetchData() {
      const [expRes, incRes] = await Promise.all([
        supabase.from("expenses").select("*").order("date", { ascending: true }),
        supabase.from("incomes").select("*").order("date", { ascending: true })
      ]);
      if (expRes.data) setExpenses(expRes.data);
      if (incRes.data) setIncomes(incRes.data);
      setLoading(false);
    }
    fetchData();
  }, []);

  const periodLabels: Record<string, string> = {
    today: "Hoje", yesterday: "Ontem", "7": "7 dias", "30": "30 dias", "90": "90 dias"
  };

  const { filteredExpenses, filteredIncomes, previousPeriodExpenses, daysDiff, currentStartDate, currentEndDate, historicalAccumulatedBalanceByGroup } = useMemo(() => {
    const today = new Date(); today.setHours(23, 59, 59, 999);
    let startDate = new Date(), endDate = new Date(today);

    if (periodType === "today") { startDate.setHours(0,0,0,0); }
    else if (periodType === "yesterday") { startDate.setDate(today.getDate()-1); startDate.setHours(0,0,0,0); endDate = new Date(startDate); endDate.setHours(23,59,59,999); }
    else if (periodType === "custom") {
      if (customStartDate) { const [sy,sm,sd] = customStartDate.split("-"); startDate = new Date(parseInt(sy),parseInt(sm)-1,parseInt(sd),0,0,0,0); }
      if (customEndDate) { const [ey,em,ed] = customEndDate.split("-"); endDate = new Date(parseInt(ey),parseInt(em)-1,parseInt(ed),23,59,59,999); }
      else { endDate = new Date(startDate); endDate.setHours(23,59,59,999); }
    } else {
      const p = parseInt(periodType);
      if (!isNaN(p)) { startDate.setDate(today.getDate()-p+1); startDate.setHours(0,0,0,0); }
    }

    const diffTime = Math.abs(endDate.getTime()-startDate.getTime());
    let calcDiff = Math.ceil(diffTime/(1000*60*60*24)); if (calcDiff<1) calcDiff=1;

    const prevEnd = new Date(startDate); prevEnd.setDate(prevEnd.getDate()-1); prevEnd.setHours(23,59,59,999);
    const prevStart = new Date(prevEnd); prevStart.setDate(prevStart.getDate()-calcDiff+1); prevStart.setHours(0,0,0,0);

    const filterCurrent = (item: any) => { const [y,m,d]=item.date.split("-"); const itemD=new Date(parseInt(y),parseInt(m)-1,parseInt(d),12,0,0); return itemD>=startDate&&itemD<=endDate; };
    const filterPrev = (item: any) => { const [y,m,d]=item.date.split("-"); const itemD=new Date(parseInt(y),parseInt(m)-1,parseInt(d),12,0,0); return itemD>=prevStart&&itemD<=prevEnd; };

    const fExp = expenses.filter(filterCurrent);
    const fInc = incomes.filter(filterCurrent);
    const prevExp = expenses.filter(filterPrev);

    // Historical balance
    const allByDate: Record<string, number> = {};
    incomes.forEach(i => { allByDate[i.date] = (allByDate[i.date] || 0) + i.amount; });
    expenses.forEach(e => { allByDate[e.date] = (allByDate[e.date] || 0) - e.amount; });
    const sortedDates = Object.keys(allByDate).sort((a,b) => new Date(a).getTime()-new Date(b).getTime());
    let running = 0; const bh: Record<string, number> = {};
    sortedDates.forEach(date => { running += allByDate[date]; bh[date] = running; });

    const accByDay = []; let lastBal = 0;
    for (const d of sortedDates) { const [y,m,day]=d.split("-"); const dt=new Date(parseInt(y),parseInt(m)-1,parseInt(day),0,0,0); if(dt<startDate){lastBal=bh[d];}else{break;} }
    for (let i=0; i<calcDiff; i++) { const d=new Date(startDate); d.setDate(d.getDate()+i); const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; if(bh[ds]!==undefined) lastBal=bh[ds]; accByDay.push({date:ds,Saldo:lastBal}); }

    const grouped: Record<string, number> = {};
    accByDay.forEach(e => { const k=getGroupKey(e.date,calcDiff); grouped[k]=e.Saldo; });
    const hist = Object.keys(grouped).sort((a,b)=>a.localeCompare(b)).map(k => ({date:k,Saldo:grouped[k]}));

    return { filteredExpenses:fExp, filteredIncomes:fInc, previousPeriodExpenses:prevExp, daysDiff:calcDiff, currentStartDate:startDate, currentEndDate:endDate, historicalAccumulatedBalanceByGroup:hist };
  }, [expenses, incomes, periodType, customStartDate, customEndDate]);

  const totalIncome = filteredIncomes.reduce((a,c)=>a+c.amount,0);
  const totalExpense = filteredExpenses.reduce((a,c)=>a+c.amount,0);
  const balance = totalIncome - totalExpense;
  const savingsRate = totalIncome>0 ? ((balance/totalIncome)*100).toFixed(1) : "0.0";

  const evolutionData = useMemo(() => {
    const totals: Record<string, {date:string;Gastos:number}> = {};
    if (currentStartDate && daysDiff) {
      for (let i=0;i<daysDiff;i++) { const d=new Date(currentStartDate); d.setDate(d.getDate()+i); const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; const k=getGroupKey(ds,daysDiff); if(!totals[k]) totals[k]={date:k,Gastos:0}; }
    }
    filteredExpenses.forEach(exp => { const k=getGroupKey(exp.date,daysDiff); if(!totals[k]) totals[k]={date:k,Gastos:0}; totals[k].Gastos+=exp.amount; });
    return Object.values(totals).sort((a,b)=>a.date.localeCompare(b.date));
  }, [filteredExpenses, daysDiff, currentStartDate]);

  const categoryData = useMemo(() => {
    const t: Record<string,number> = {};
    filteredExpenses.forEach(e => { t[e.category]=(t[e.category]||0)+e.amount; });
    return Object.entries(t).map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value);
  }, [filteredExpenses]);

  const comparisonData = useMemo(() => {
    const cur: Record<string,number> = {}, prev: Record<string,number> = {};
    filteredExpenses.forEach(e => { cur[e.category]=(cur[e.category]||0)+e.amount; });
    previousPeriodExpenses.forEach(e => { prev[e.category]=(prev[e.category]||0)+e.amount; });
    const all = new Set([...Object.keys(cur),...Object.keys(prev)]);
    return Array.from(all).map(cat => {
      const c=cur[cat]||0, p=prev[cat]||0;
      const pct = p===0?(c>0?100:0):((c-p)/p)*100;
      return {name:cat,value:Number(pct.toFixed(1)),currReal:c,prevReal:p};
    }).sort((a,b)=>b.value-a.value);
  }, [filteredExpenses, previousPeriodExpenses]);

  const formattedStart = currentStartDate?.toLocaleDateString('pt-BR') || "";
  const formattedEnd = currentEndDate?.toLocaleDateString('pt-BR') || "";
  const periodLabel = periodType==="custom" ? `${formattedStart} - ${formattedEnd}` : periodLabels[periodType] || "";

  if (loading) {
    return <div style={{display:"flex",height:"60vh",alignItems:"center",justifyContent:"center"}}><p className="text-secondary">Carregando finanças...</p></div>;
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div style={{marginBottom:"20px"}}>
        <h1 style={{fontSize:"22px",fontWeight:"700",marginBottom:"4px"}}>💰 Finanças</h1>
        <p className="text-secondary" style={{fontSize:"13px"}}>Seu resumo financeiro</p>
      </div>

      {/* Period Filter Button */}
      <button
        onClick={() => setIsFilterOpen(true)}
        style={{
          display:"flex",alignItems:"center",gap:"8px",padding:"10px 16px",
          background:"rgba(255,255,255,0.04)",border:"1px solid var(--border-color)",
          borderRadius:"12px",color:"white",cursor:"pointer",marginBottom:"20px",
          fontSize:"14px",fontWeight:"500",width:"100%",justifyContent:"space-between"
        }}
      >
        <span style={{display:"flex",alignItems:"center",gap:"8px"}}>
          <Calendar size={16} className="text-secondary" />
          {periodLabel}
        </span>
        <ChevronDown size={16} className="text-secondary" />
      </button>

      <FilterSheet
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        periodType={periodType}
        onPeriodChange={setPeriodType}
        periodLabels={periodLabels}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        onCustomDateChange={(s,e) => { setCustomStartDate(s); setCustomEndDate(e); setPeriodType("custom"); }}
      />

      {/* View Tabs */}
      <div className="view-tabs">
        <button className={`view-tab ${activeView==="resumo"?"active":""}`} onClick={()=>setActiveView("resumo")}>Resumo</button>
        <button className={`view-tab ${activeView==="analises"?"active":""}`} onClick={()=>setActiveView("analises")}>Análises</button>
      </div>

      {activeView === "resumo" ? (
        <>
          {/* Summary Cards */}
          <div className="card-grid" style={{marginBottom:"20px"}}>
            <div className="glass-panel" style={{padding:"16px"}}>
              <div className="flex-between" style={{marginBottom:"8px"}}>
                <span className="text-secondary" style={{fontSize:"12px",fontWeight:"500"}}>Saldo</span>
                <DollarSign size={16} color="var(--color-purple-light)" />
              </div>
              <h2 style={{fontSize:"20px",fontWeight:"700"}}>{formatCurrency(balance)}</h2>
            </div>
            <div className="glass-panel" style={{padding:"16px"}}>
              <div className="flex-between" style={{marginBottom:"8px"}}>
                <span className="text-secondary" style={{fontSize:"12px",fontWeight:"500"}}>Poupança</span>
                <Activity size={16} color="#3498db" />
              </div>
              <h2 style={{fontSize:"20px",fontWeight:"700"}}>{savingsRate}%</h2>
            </div>
            <div className="glass-panel" style={{padding:"16px"}}>
              <div className="flex-between" style={{marginBottom:"8px"}}>
                <span className="text-secondary" style={{fontSize:"12px",fontWeight:"500"}}>Receitas</span>
                <TrendingUp size={16} className="text-green" />
              </div>
              <h2 style={{fontSize:"18px",fontWeight:"700"}} className="text-green">+{formatCurrency(totalIncome)}</h2>
            </div>
            <div className="glass-panel" style={{padding:"16px"}}>
              <div className="flex-between" style={{marginBottom:"8px"}}>
                <span className="text-secondary" style={{fontSize:"12px",fontWeight:"500"}}>Despesas</span>
                <TrendingDown size={16} className="text-danger" />
              </div>
              <h2 style={{fontSize:"18px",fontWeight:"700"}} className="text-danger">-{formatCurrency(totalExpense)}</h2>
            </div>
          </div>

          {/* Balance Evolution */}
          <div className="glass-panel" style={{padding:"16px",marginBottom:"20px"}}>
            <h3 style={{fontSize:"15px",fontWeight:"600",marginBottom:"16px"}}>Evolução do Saldo</h3>
            <div style={{height:"200px"}}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historicalAccumulatedBalanceByGroup} margin={{top:10,right:10,left:-10,bottom:0}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="date" stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v)=>formatChartLabel(v,daysDiff)} />
                  <YAxis stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v)=>`R$${v}`} domain={['auto','auto']} />
                  <RechartsTooltip formatter={(v:any)=>formatCurrency(Number(v))} contentStyle={{background:'#14141e',border:'1px solid var(--border-color)',borderRadius:'12px'}} itemStyle={{color:'#fff'}} />
                  <Line type="natural" dataKey="Saldo" stroke="var(--color-purple)" strokeWidth={2} dot={{r:3,fill:"var(--color-purple)"}} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Categories */}
          <div className="glass-panel" style={{padding:"16px",marginBottom:"20px"}}>
            <h3 style={{fontSize:"15px",fontWeight:"600",marginBottom:"16px"}}>Top Gastos</h3>
            {categoryData.slice(0,5).map((cat,i) => (
              <div key={cat.name} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:i<Math.min(categoryData.length,5)-1?"1px solid rgba(255,255,255,0.05)":"none"}}>
                <div style={{display:"flex",alignItems:"center",gap:"10px"}}>
                  <span style={{fontSize:"12px",color:"var(--text-secondary)",width:"20px",textAlign:"center",fontWeight:"600"}}>{i+1}º</span>
                  <span style={{fontSize:"14px",fontWeight:"500"}}>{cat.name}</span>
                </div>
                <span style={{fontSize:"14px",fontWeight:"600",color:"var(--color-danger-light)"}}>{formatCurrency(cat.value)}</span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          {/* Expense Evolution */}
          <div className="glass-panel" style={{padding:"16px",marginBottom:"20px"}}>
            <h3 style={{fontSize:"15px",fontWeight:"600",marginBottom:"16px"}}>Evolução de Gastos</h3>
            <div style={{height:"220px"}}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={evolutionData} margin={{top:10,right:10,left:-10,bottom:0}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="date" stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v)=>formatChartLabel(v,daysDiff)} />
                  <YAxis stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v)=>`R$${v}`} />
                  <RechartsTooltip formatter={(v:any)=>formatCurrency(Number(v))} contentStyle={{background:'#14141e',border:'1px solid var(--border-color)',borderRadius:'12px'}} itemStyle={{color:'#fff'}} />
                  <Line type="natural" dataKey="Gastos" stroke="var(--color-danger)" strokeWidth={2} dot={{r:3,fill:"var(--color-danger)"}} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Ranking */}
          <div className="glass-panel" style={{padding:"16px",marginBottom:"20px"}}>
            <h3 style={{fontSize:"15px",fontWeight:"600",marginBottom:"16px"}}>Gastos por Categoria</h3>
            <div style={{height:`${Math.max(200,categoryData.length*45)}px`}}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical" margin={{top:0,right:60,left:0,bottom:0}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                  <XAxis type="number" stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v)=>`R$${v}`} />
                  <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" fontSize={11} tickLine={false} axisLine={false} width={80} />
                  <RechartsTooltip formatter={(v:any)=>formatCurrency(Number(v))} contentStyle={{background:'#14141e',border:'1px solid var(--border-color)',borderRadius:'12px'}} itemStyle={{color:'#fff'}} />
                  <Bar dataKey="value" fill="var(--color-purple)" radius={[0,4,4,0]}>
                    <LabelList dataKey="value" position="right" formatter={(v:any)=>formatCurrency(Number(v))} style={{fontSize:'10px',fill:'var(--text-secondary)'}} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Comparison vs Previous Period */}
          {comparisonData.length > 0 && (
            <div className="glass-panel" style={{padding:"16px",marginBottom:"20px"}}>
              <h3 style={{fontSize:"15px",fontWeight:"600",marginBottom:"16px"}}>Variação vs Período Anterior</h3>
              <div style={{height:`${Math.max(200,comparisonData.length*45)}px`}}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} layout="vertical" margin={{top:0,right:50,left:0,bottom:0}}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                    <XAxis type="number" stroke="var(--text-secondary)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v)=>`${v}%`} />
                    <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" fontSize={11} tickLine={false} axisLine={false} width={80} />
                    <RechartsTooltip formatter={(v:any,n:any,p:any)=>[`${v>0?'+':''}${v}%`,""]} contentStyle={{background:'#14141e',border:'1px solid var(--border-color)',borderRadius:'12px'}} itemStyle={{color:'#fff'}} />
                    <Bar dataKey="value" radius={[0,4,4,0]}>
                      {comparisonData.map((e,i) => (<Cell key={i} fill={e.value>0?"var(--color-danger)":"var(--color-green)"} />))}
                      <LabelList dataKey="value" position="right" formatter={(v:any)=>`${v>0?'+':''}${v}%`} style={{fontSize:'10px',fill:'white',fontWeight:'bold'}} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Transactions Table */}
          <div className="glass-panel" style={{padding:"16px"}}>
            <h3 style={{fontSize:"15px",fontWeight:"600",marginBottom:"16px"}}>Últimas Transações</h3>
            {filteredExpenses.concat(filteredIncomes.map(i=>({...i,_type:"Receita"}))).sort((a,b)=>new Date(b.date).getTime()-new Date(a.date).getTime()).slice(0,15).map((t,idx) => {
              const isIncome = '_type' in t;
              return (
                <div key={idx} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:idx<14?"1px solid rgba(255,255,255,0.04)":"none"}}>
                  <div>
                    <p style={{fontSize:"13px",fontWeight:"500"}}>{t.category}</p>
                    <p style={{fontSize:"11px",color:"var(--text-secondary)"}}>{new Date(t.date+"T12:00:00").toLocaleDateString('pt-BR')}</p>
                  </div>
                  <span style={{fontSize:"14px",fontWeight:"600",color:isIncome?"var(--color-green)":"var(--color-danger-light)"}}>
                    {isIncome?"+":"-"}{formatCurrency(t.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
