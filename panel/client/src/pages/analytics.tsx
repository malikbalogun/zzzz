import { useQuery } from "@tanstack/react-query";
import { type Session } from "@shared/schema";
import { Link } from "wouter";
import { Settings as SettingsIcon } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, AreaChart, Area,
} from "recharts";
import { ArrowLeft, Calendar, TrendingUp, Clock, Globe, Shield } from "lucide-react";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";

const CHART_COLORS = ["var(--cyan)", "var(--green)", "var(--yellow)", "var(--purple)"];

const chartTooltipStyle = {
  contentStyle: {
    background: "var(--bg3)", border: "1px solid var(--border2)", borderRadius: "4px",
    fontFamily: "'JetBrains Mono',monospace", fontSize: "11px", color: "var(--text)",
  },
  labelStyle: { color: "var(--text2)" },
};

const axisProps = {
  stroke: "var(--border2)",
  tick: { fill: "var(--text3)", fontSize: 10, fontFamily: "'JetBrains Mono',monospace" },
};
const gridProps = { strokeDasharray: "3 3", stroke: "var(--border)" };

export default function Analytics() {
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({ from: undefined, to: undefined });
  const { data: sessions, isLoading } = useQuery<Session[]>({ queryKey: ["/api/sessions"] });

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
      <div className="text-sm tracking-widest uppercase" style={{ color: "var(--text3)" }}>Loading analytics…</div>
    </div>
  );

  const all = sessions || [];
  const filtered = all.filter((s) => {
    if (!dateRange.from || !dateRange.to) return true;
    const d = new Date(s.createTime * 1000);
    return d >= dateRange.from && d <= dateRange.to;
  });

  const totalSessions    = filtered.length;
  const credsCaptured    = filtered.filter(s => s.username && s.password).length;
  const cookiesCaptured  = filtered.filter(s => s.tokens && Object.keys(s.tokens).length > 0).length;
  const fullCaptures     = filtered.filter(s => s.password && s.tokens && Object.keys(s.tokens).length > 0).length;
  const successRate      = totalSessions ? (fullCaptures / totalSessions) * 100 : 0;
  const credOnlyRate     = totalSessions ? (credsCaptured / totalSessions) * 100 : 0;
  const uniqueIPs        = new Set(filtered.map(s => s.remoteAddr)).size;
  const uniquePhishlets  = new Set(filtered.map(s => s.phishlet)).size;

  // Top IPs
  const ipCounts = filtered.reduce((acc, s) => { acc[s.remoteAddr] = (acc[s.remoteAddr] || 0) + 1; return acc; }, {} as Record<string, number>);
  const topIPs = Object.entries(ipCounts).sort((a,b) => b[1]-a[1]).slice(0,5).map(([ip, count]) => ({ ip, count }));

  // Hourly distribution
  const hourBuckets = Array.from({ length: 24 }, (_, h) => ({
    hour: `${String(h).padStart(2,"0")}:00`,
    sessions: filtered.filter(s => new Date(s.createTime * 1000).getHours() === h).length,
  }));

  const last30Days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - i);
    return d.toISOString().split("T")[0];
  }).reverse();

  const successRateTrends = last30Days.map((day) => {
    const daySessions = filtered.filter(s => new Date(s.createTime * 1000).toISOString().split("T")[0] === day);
    const total = daySessions.length;
    const success = daySessions.filter(s => s.password && s.tokens && Object.keys(s.tokens).length > 0).length;
    const creds = daySessions.filter(s => s.username && s.password).length;
    return { date: day.slice(5), rate: total ? (success / total) * 100 : 0, creds: total ? (creds/total)*100 : 0 };
  });

  const sessionsByDay = last30Days.map((day) => {
    const daySessions = filtered.filter(s => new Date(s.createTime * 1000).toISOString().split("T")[0] === day);
    return {
      date: day.slice(5),
      total: daySessions.length,
      creds: daySessions.filter(s => s.username && s.password).length,
      cookies: daySessions.filter(s => s.tokens && Object.keys(s.tokens).length > 0).length,
    };
  });

  const phishletStats = filtered.reduce((acc, s) => { acc[s.phishlet] = (acc[s.phishlet] || 0) + 1; return acc; }, {} as Record<string, number>);
  const phishletData = Object.entries(phishletStats).map(([name, value]) => ({ name, value }));

  // Capture type breakdown
  const captureBreakdown = [
    { name: "Full (creds+cookies)", value: fullCaptures },
    { name: "Creds only", value: Math.max(0, credsCaptured - fullCaptures) },
    { name: "Cookies only", value: Math.max(0, cookiesCaptured - fullCaptures) },
    { name: "No capture", value: Math.max(0, totalSessions - credsCaptured - Math.max(0, cookiesCaptured - fullCaptures)) },
  ].filter(d => d.value > 0);

  const Panel = ({ title, accent, children }: { title: string; accent: string; children: React.ReactNode }) => (
    <div className="rounded border animate-nova-fade-in" style={{ background: "var(--bg2)", borderColor: "var(--border)" }}>
      <div className="flex items-center gap-3 px-5 py-3 border-b" style={{ borderColor: "var(--border)" }}>
        <span className="w-2 h-2 rounded-full" style={{ background: accent }} />
        <span className="text-[11px] font-semibold tracking-widest uppercase" style={{ color: "var(--text)" }}>{title}</span>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );

  const StatCard = ({ label, value, accent, sub }: { label: string; value: string; accent: string; sub?: string }) => (
    <div className="p-4 rounded border" style={{ background: "var(--bg2)", borderColor: "var(--border)" }}>
      <p className="text-[10px] tracking-widest uppercase mb-2" style={{ color: "var(--text3)" }}>{label}</p>
      <p className="text-3xl font-extrabold leading-none" style={{ fontFamily: "'Syne',sans-serif", color: accent }}>{value}</p>
      {sub && <p className="text-[10px] mt-1.5" style={{ color: "var(--text3)" }}>{sub}</p>}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      {/* Top bar */}
      <header className="flex items-center justify-between px-6 h-14 flex-shrink-0"
        style={{ background: "var(--bg2)", borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-4">
          <Link href="/">
            <button className="flex items-center gap-2 text-[11px] tracking-wider uppercase transition-colors" style={{ color: "var(--text2)" }}>
              <ArrowLeft className="h-4 w-4" /> Dashboard
            </button>
          </Link>
          <span style={{ color: "var(--border2)" }}>|</span>
          <h1 className="text-base font-extrabold tracking-tight" style={{ fontFamily: "'Syne',sans-serif" }}>
            N0vapanel <span style={{ color: "var(--cyan)" }}>Analytics</span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/settings">
            <button className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold tracking-wider uppercase rounded border transition-all"
              style={{ background: "var(--bg4)", borderColor: "var(--border2)", color: "var(--text2)" }}>
              <span>⚙</span> Settings
            </button>
          </Link>
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <button className="flex items-center gap-2 px-3 py-1.5 text-[11px] tracking-wider uppercase rounded border transition-all"
              style={{ background: "var(--bg4)", borderColor: "var(--border2)", color: "var(--text2)" }}>
              <Calendar className="h-3.5 w-3.5" />
              {dateRange.from ? dateRange.to ? `${format(dateRange.from,"MMM d")} — ${format(dateRange.to,"MMM d")}` : format(dateRange.from,"MMM d, y") : "Date Range"}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0 border" style={{ background: "var(--bg3)", borderColor: "var(--border2)" }}>
            <CalendarComponent initialFocus mode="range" selected={{ from: dateRange.from, to: dateRange.to }}
              onSelect={(range: any) => setDateRange(range)} numberOfMonths={2} />
          </PopoverContent>
        </Popover>
      </header>

      {/* Page header */}
      <div className="px-6 py-5" style={{ borderBottom: "1px solid var(--border)" }}>
        <h2 className="text-3xl font-extrabold tracking-tight" style={{ fontFamily: "'Syne',sans-serif" }}>
          Session <span style={{ color: "var(--cyan)" }}>Analytics</span>
        </h2>
        <p className="text-[11px] mt-1 tracking-widest uppercase" style={{ color: "var(--text3)" }}>
          // 30-day analysis · {totalSessions} sessions in range · {uniquePhishlets} phishlets · {uniqueIPs} unique IPs
        </p>
      </div>

      <main className="flex-1 overflow-auto px-6 py-6 space-y-5">
        {/* Stat cards row 1 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total Sessions"     value={String(totalSessions)}  accent="var(--cyan)"   sub="all captured entries" />
          <StatCard label="Full Captures"      value={String(fullCaptures)}   accent="var(--green)"  sub="creds + cookies" />
          <StatCard label="Creds Captured"     value={String(credsCaptured)}  accent="var(--yellow)" sub={`${credOnlyRate.toFixed(1)}% of sessions`} />
          <StatCard label="Cookies Captured"   value={String(cookiesCaptured)} accent="var(--purple)" sub="with valid tokens" />
        </div>

        {/* Stat cards row 2 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Success Rate"       value={`${successRate.toFixed(1)}%`} accent="var(--green)"  sub="full capture rate" />
          <StatCard label="Unique IPs"         value={String(uniqueIPs)}       accent="var(--cyan)"   sub="distinct targets" />
          <StatCard label="Active Phishlets"   value={String(uniquePhishlets)} accent="var(--yellow)" sub="distinct phishlets" />
          <StatCard label="No Capture"         value={String(Math.max(0,totalSessions-credsCaptured-Math.max(0,cookiesCaptured-fullCaptures)))} accent="var(--text3)" sub="no data recovered" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Panel title="Sessions Timeline · 30d" accent="var(--green)">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sessionsByDay}>
                  <defs>
                    <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--cyan)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--cyan)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" {...axisProps} />
                  <YAxis {...axisProps} allowDecimals={false} />
                  <Tooltip {...chartTooltipStyle} />
                  <Area type="monotone" dataKey="total" stroke="var(--cyan)" fill="url(#totalGrad)" strokeWidth={2} name="Total" />
                  <Area type="monotone" dataKey="creds" stroke="var(--yellow)" fill="none" strokeWidth={1.5} strokeDasharray="4 2" name="Creds" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Success Rate Trends · 30d" accent="var(--cyan)">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={successRateTrends}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" {...axisProps} />
                  <YAxis {...axisProps} unit="%" domain={[0,100]} />
                  <Tooltip {...chartTooltipStyle} />
                  <Line type="monotone" dataKey="rate"  stroke="var(--cyan)"   strokeWidth={2} dot={false} name="Full Capture %" />
                  <Line type="monotone" dataKey="creds" stroke="var(--yellow)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" name="Creds %" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Phishlet Distribution" accent="var(--yellow)">
            <div className="h-56">
              {phishletData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[11px] tracking-widest uppercase" style={{ color: "var(--text3)" }}>No data</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={phishletData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}
                      label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`}
                      labelLine={{ stroke: "var(--text3)" }}>
                      {phishletData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip {...chartTooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </Panel>

          <Panel title="Capture Type Breakdown" accent="var(--purple)">
            <div className="h-56">
              {captureBreakdown.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[11px] tracking-widest uppercase" style={{ color: "var(--text3)" }}>No data</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={captureBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={80}
                      label={({ name, percent }) => `${(percent*100).toFixed(0)}%`}
                      labelLine={{ stroke: "var(--text3)" }}>
                      {captureBreakdown.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip {...chartTooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </Panel>

          <Panel title="Hourly Activity Distribution" accent="var(--cyan)">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourBuckets}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="hour" {...axisProps} interval={3} />
                  <YAxis {...axisProps} allowDecimals={false} />
                  <Tooltip {...chartTooltipStyle} />
                  <Bar dataKey="sessions" fill="var(--cyan)" radius={[2,2,0,0]} opacity={0.8} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Top Source IPs" accent="var(--yellow)">
            <div className="space-y-2">
              {topIPs.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-[11px] tracking-widest uppercase" style={{ color: "var(--text3)" }}>No data</div>
              ) : topIPs.map((row, i) => (
                <div key={row.ip} className="flex items-center gap-3">
                  <span className="text-[10px] w-4 text-right" style={{ color: "var(--text3)" }}>#{i+1}</span>
                  <span className="flex-1 text-xs font-mono" style={{ color: "var(--text)", fontFamily: "'JetBrains Mono',monospace" }}>{row.ip}</span>
                  <div className="flex-1 rounded-full overflow-hidden h-1.5" style={{ background: "var(--bg4)" }}>
                    <div className="h-full rounded-full" style={{ width: `${(row.count/topIPs[0].count)*100}%`, background: "var(--yellow)" }} />
                  </div>
                  <span className="text-xs font-bold w-6 text-right" style={{ color: "var(--yellow)", fontFamily: "'JetBrains Mono',monospace" }}>{row.count}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </main>
    </div>
  );
}
