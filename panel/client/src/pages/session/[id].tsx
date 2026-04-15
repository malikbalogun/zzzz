import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { type Session } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Globe, User, Clock, Shield, Key, Cookie, Wifi, Monitor } from "lucide-react";
import { format } from "date-fns";
import CookieExport from "@/components/dashboard/CookieExport";

export default function SessionDetail() {
  const [, params] = useRoute("/session/:id");
  const id = params?.id;

  const { data: session, isLoading } = useQuery<Session>({
    queryKey: [`/api/sessions/${id}`],
    enabled: !!id,
  });

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
      <div className="text-sm tracking-widest uppercase" style={{ color: "var(--text3)" }}>Loading session…</div>
    </div>
  );

  if (!session) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
      <div className="text-center">
        <p className="text-sm tracking-widest uppercase mb-4" style={{ color: "var(--text3)" }}>Session not found</p>
        <Link href="/"><Button style={{ background: "var(--cyan)", color: "#000" }}>← Back to Dashboard</Button></Link>
      </div>
    </div>
  );

  const hasCookies = session.tokens && Object.keys(session.tokens).length > 0;
  const hasFullCapture = session.username && session.password && hasCookies;

  const Row = ({ icon, label, value, mono = false }: { icon: React.ReactNode; label: string; value: string; mono?: boolean }) => (
    <div className="flex items-start gap-3 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
      <span style={{ color: "var(--text3)", marginTop: 1 }}>{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] tracking-widest uppercase mb-1" style={{ color: "var(--text3)" }}>{label}</p>
        <p className="text-sm break-all" style={{ color: "var(--text)", fontFamily: mono ? "'JetBrains Mono',monospace" : undefined }}>{value}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      {/* Top bar */}
      <header className="flex items-center justify-between px-6 h-14 flex-shrink-0"
        style={{ background: "var(--bg2)", borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-4">
          <Link href="/">
            <button className="flex items-center gap-2 text-[11px] tracking-wider uppercase" style={{ color: "var(--text2)" }}>
              <ArrowLeft className="h-4 w-4" /> Dashboard
            </button>
          </Link>
          <span style={{ color: "var(--border2)" }}>|</span>
          <div className="text-sm font-extrabold tracking-tight" style={{ fontFamily: "'Syne',sans-serif" }}>
            N0va<span style={{ color: "var(--cyan)" }}>panel</span>
          </div>
        </div>
        <div className="text-[11px] tracking-widest uppercase" style={{ color: "var(--text3)" }}>
          PANEL <span style={{ color: "var(--border2)" }}>/</span>{" "}
          <span style={{ color: "var(--cyan)", fontWeight: 600 }}>SESSION #{session.id}</span>
        </div>
        <div style={{ width: 120 }} />
      </header>

      <main className="flex-1 overflow-auto px-6 py-6 max-w-4xl mx-auto w-full">
        {/* Status badge */}
        <div className="flex items-center gap-3 mb-6">
          <h1 className="text-2xl font-extrabold" style={{ fontFamily: "'Syne',sans-serif" }}>
            Session <span style={{ color: "var(--cyan)" }}>#{session.id}</span>
          </h1>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase"
            style={{
              background: hasFullCapture ? "rgba(0,229,100,0.12)" : session.username ? "rgba(255,214,0,0.12)" : "rgba(0,229,255,0.08)",
              color: hasFullCapture ? "var(--green)" : session.username ? "var(--yellow)" : "var(--cyan)",
              border: `1px solid ${hasFullCapture ? "rgba(0,229,100,0.25)" : session.username ? "rgba(255,214,0,0.25)" : "rgba(0,229,255,0.2)"}`,
            }}>
            {hasFullCapture ? "Full Capture" : session.username ? "Creds Only" : "Partial"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Session info */}
          <div className="rounded border p-5" style={{ background: "var(--bg2)", borderColor: "var(--border)" }}>
            <p className="text-[11px] font-semibold tracking-widest uppercase mb-4" style={{ color: "var(--text)" }}>Session Info</p>
            <Row icon={<Shield className="h-4 w-4" />} label="Phishlet" value={session.phishlet} />
            <Row icon={<Globe className="h-4 w-4" />}  label="Landing URL" value={session.landingUrl || "—"} mono />
            <Row icon={<Wifi className="h-4 w-4" />}   label="Remote IP" value={session.remoteAddr} mono />
            <Row icon={<Clock className="h-4 w-4" />}  label="Created" value={format(new Date(session.createTime * 1000), "PPpp")} />
            {session.updateTime && (
              <Row icon={<Clock className="h-4 w-4" />} label="Last Updated" value={format(new Date(session.updateTime * 1000), "PPpp")} />
            )}
            {session.userAgent && (
              <Row icon={<Monitor className="h-4 w-4" />} label="User Agent" value={session.userAgent} mono />
            )}
          </div>

          {/* Captured data */}
          <div className="rounded border p-5" style={{ background: "var(--bg2)", borderColor: "var(--border)" }}>
            <p className="text-[11px] font-semibold tracking-widest uppercase mb-4" style={{ color: "var(--text)" }}>Captured Data</p>
            <Row icon={<User className="h-4 w-4" />} label="Username" value={session.username || "Not captured"} mono />
            <Row icon={<Key className="h-4 w-4" />}  label="Password" value={session.password || "Not captured"} mono />
            <div className="flex items-center gap-3 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
              <Cookie className="h-4 w-4" style={{ color: "var(--text3)" }} />
              <div className="flex-1">
                <p className="text-[10px] tracking-widest uppercase mb-1" style={{ color: "var(--text3)" }}>Cookies / Tokens</p>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase`}
                  style={{
                    background: hasCookies ? "rgba(0,229,100,0.12)" : "rgba(255,80,80,0.1)",
                    color: hasCookies ? "var(--green)" : "#ff5050",
                    border: `1px solid ${hasCookies ? "rgba(0,229,100,0.25)" : "rgba(255,80,80,0.2)"}`,
                  }}>
                  {hasCookies ? `✓ ${Object.keys(session.tokens).length} domains captured` : "✗ Not captured"}
                </span>
              </div>
            </div>
            {session.sessionId && (
              <Row icon={<Shield className="h-4 w-4" />} label="Session ID" value={session.sessionId} mono />
            )}
          </div>
        </div>

        {/* Cookie export */}
        {hasCookies && (
          <div className="mt-5">
            <CookieExport domainTokens={session.tokens} />
          </div>
        )}
      </main>
    </div>
  );
}
