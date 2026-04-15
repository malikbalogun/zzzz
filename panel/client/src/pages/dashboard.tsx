import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { type Session } from "@shared/schema";
import SessionsTable from "@/components/dashboard/SessionsTable";
import { useWebSocket } from "@/hooks/use-websocket";
import { Input } from "@/components/ui/input";
import { Search, BarChart2, LogOut, Activity, Users, Key, Cookie, Terminal, Settings as SettingsIcon } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { LogoutAnimation } from "@/components/ui/logout-animation";
import TelegramConfig from "@/components/dashboard/TelegramConfig";
import CaptchaConfig from "@/components/dashboard/CaptchaConfig";
import WebSocketConfig from "@/components/dashboard/WebSocketConfig";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [showLogoutAnimation, setShowLogoutAnimation] = useState(false);
  const [activeTab, setActiveTab] = useState<"sessions" | "live" | "config">("sessions");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: sessions = [], isLoading } = useQuery<Session[]>({
    queryKey: ["/api/sessions"],
    // FIX: custom queryFn now includes Authorization header
    queryFn: async () => {
      const token = localStorage.getItem("authToken");
      const response = await fetch("/api/sessions", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error("Failed to fetch sessions");
      return response.json();
    },
  });

  useWebSocket();

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("authToken");
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch (_) {}
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    localStorage.removeItem("authenticated");
    setShowLogoutAnimation(true);
  };

  const filteredSessions = sessions.filter((session) => {
    if (activeTab === "live") {
      return (
        session.tokens &&
        Object.keys(session.tokens).length > 0 &&
        session.username &&
        session.password
      );
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        session.phishlet.toLowerCase().includes(query) ||
        session.username?.toLowerCase().includes(query) ||
        session.password?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  // Stats derived from sessions
  const totalSessions    = sessions.length;
  const liveSessions     = sessions.filter(s => s.tokens && Object.keys(s.tokens).length > 0 && s.username && s.password).length;
  const credsCaptured    = sessions.filter(s => s.username && s.password).length;
  const cookiesCaptured  = sessions.filter(s => s.tokens && Object.keys(s.tokens).length > 0).length;
  const uniquePhishlets  = new Set(sessions.map(s => s.phishlet)).size;
  const successRate      = totalSessions ? ((credsCaptured / totalSessions) * 100).toFixed(1) : "0.0";

  const statCards = [
    { label: "Total Sessions",     value: String(totalSessions),   accent: "var(--cyan)",   icon: <Users   className="h-4 w-4" /> },
    { label: "Live (Full Capture)", value: String(liveSessions),    accent: "var(--green)",  icon: <Activity className="h-4 w-4" /> },
    { label: "Creds Captured",      value: String(credsCaptured),   accent: "var(--yellow)", icon: <Key     className="h-4 w-4" /> },
    { label: "Cookies Captured",    value: String(cookiesCaptured), accent: "var(--purple)", icon: <Cookie  className="h-4 w-4" /> },
    { label: "Active Phishlets",    value: String(uniquePhishlets), accent: "var(--cyan)",   icon: <BarChart2 className="h-4 w-4" /> },
    { label: "Success Rate",        value: `${successRate}%`,       accent: "var(--green)",  icon: <Activity className="h-4 w-4" /> },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
        <div className="text-sm tracking-widest uppercase" style={{ color: "var(--text3)" }}>
          Loading sessions...
        </div>
      </div>
    );
  }

  const tabs: { id: "sessions" | "live" | "config"; label: string }[] = [
    { id: "sessions", label: "Sessions" },
    { id: "live", label: "Live" },
    { id: "config", label: "Config" },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      {showLogoutAnimation && (
        <LogoutAnimation onComplete={() => { setShowLogoutAnimation(false); setLocation("/login"); }} />
      )}

      {/* ── TOP BAR ──────────────────────────────────────── */}
      <header
        className="flex items-center justify-between px-6 h-14 flex-shrink-0"
        style={{ background: "var(--bg2)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-3">
          <div style={{
            width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center",
            background: "linear-gradient(135deg, var(--cyan), #0080ff)",
            clipPath: "polygon(50% 0%,95% 25%,95% 75%,50% 100%,5% 75%,5% 25%)",
          }}>
            <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 13, color: "#000" }}>N</span>
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-tight leading-none" style={{ fontFamily: "'Syne',sans-serif" }}>
              N0va<span style={{ color: "var(--cyan)" }}>panel</span>
            </div>
            <div className="text-[9px] tracking-widest uppercase" style={{ color: "var(--text3)" }}>
              Session Intelligence
            </div>
          </div>
        </div>

        <div className="text-[11px] tracking-widest uppercase" style={{ color: "var(--text3)" }}>
          PANEL <span style={{ color: "var(--border2)" }}>/</span>{" "}
          <span style={{ color: "var(--cyan)", fontWeight: 600 }}>{activeTab.toUpperCase()}</span>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/analytics">
            <Button variant="ghost" size="sm" className="text-xs tracking-wider uppercase gap-2" style={{ color: "var(--text2)" }}>
              <BarChart2 className="h-4 w-4" /> Analytics
            </Button>
          </Link>
          {/* FIX: Settings and Terminal pages existed but were unreachable from the UI */}
          <Link href="/terminal">
            <Button variant="ghost" size="sm" className="text-xs tracking-wider uppercase gap-2" style={{ color: "var(--text2)" }}>
              <Terminal className="h-4 w-4" /> Terminal
            </Button>
          </Link>
          <Link href="/settings">
            <Button variant="ghost" size="sm" className="text-xs tracking-wider uppercase gap-2" style={{ color: "var(--text2)" }}>
              <SettingsIcon className="h-4 w-4" /> Settings
            </Button>
          </Link>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-xs tracking-wider uppercase gap-2" style={{ color: "var(--text2)" }}>
            <LogOut className="h-4 w-4" /> Logout
          </Button>
        </div>
      </header>

      {/* ── STAT CARDS ───────────────────────────────────── */}
      <div className="px-6 pt-5 pb-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 flex-shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}>
        {statCards.map(card => (
          <div key={card.label}
            className="rounded border p-3 flex flex-col gap-1"
            style={{ background: "var(--bg2)", borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between">
              <span className="text-[9px] tracking-widest uppercase" style={{ color: "var(--text3)" }}>{card.label}</span>
              <span style={{ color: card.accent }}>{card.icon}</span>
            </div>
            <span className="text-2xl font-extrabold leading-none" style={{ fontFamily: "'Syne',sans-serif", color: card.accent }}>
              {card.value}
            </span>
          </div>
        ))}
      </div>

      {/* ── PAGE HEADER ──────────────────────────────────── */}
      <div className="px-6 py-4 flex items-end justify-between flex-shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}>
        <div>
          <h1 className="text-2xl font-extrabold leading-none tracking-tight" style={{ fontFamily: "'Syne',sans-serif" }}>
            Session <span style={{ color: "var(--cyan)" }}>Fleet</span>
          </h1>
          <p className="text-[11px] mt-1.5 tracking-widest uppercase" style={{ color: "var(--text3)" }}>
            // {sessions.length} total
            <span className="mx-2" style={{ color: "var(--border2)" }}>·</span>
            {liveSessions} live
            <span className="mx-2" style={{ color: "var(--border2)" }}>·</span>
            {credsCaptured} creds
          </p>
        </div>
        <nav className="flex gap-1">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className="px-4 py-2 text-[11px] font-semibold tracking-widest uppercase rounded transition-all border"
              style={activeTab === tab.id
                ? { background: "rgba(0,229,255,0.08)", color: "var(--cyan)", borderColor: "rgba(0,229,255,0.25)" }
                : { background: "transparent", color: "var(--text3)", borderColor: "var(--border)" }}>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* ── MAIN CONTENT ─────────────────────────────────── */}
      <main className="flex-1 overflow-auto px-6 py-6">
        {activeTab === "config" ? (
          <div className="space-y-5 max-w-3xl">
            <CaptchaConfig />
            <TelegramConfig />
            <WebSocketConfig />
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5 pb-4" style={{ borderBottom: "1px solid var(--border)" }}>
              <div className="flex items-center gap-2 text-[11px] tracking-wider uppercase" style={{ color: "var(--text3)" }}>
                <span className="w-2 h-2 rounded-full inline-block animate-nova-pulse" style={{ background: "var(--cyan)" }} />
                {activeTab === "live" ? "Live Sessions" : "All Sessions"}
              </div>
              <div className="relative w-56">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: "var(--text3)" }} />
                <Input type="text" placeholder="Filter sessions..." value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 text-xs h-8 border"
                  style={{ background: "var(--bg4)", borderColor: "var(--border2)", color: "var(--text)", fontFamily: "'JetBrains Mono',monospace" }} />
              </div>
            </div>
            <SessionsTable sessions={filteredSessions} isLoading={isLoading} showOnlyWithData={activeTab === "live"} />
          </>
        )}
      </main>

      {/* ── FOOTER ───────────────────────────────────────── */}
      <footer className="px-6 py-3 flex items-center justify-between text-[10px] tracking-wider uppercase flex-shrink-0"
        style={{ borderTop: "1px solid var(--border)", background: "var(--bg2)", color: "var(--text3)" }}>
        <span>© 2025 N0vapanel. All rights reserved.</span>
        <span style={{ color: "var(--cyan)" }}>N0vapanel · Session Intelligence Platform</span>
      </footer>
    </div>
  );
}
