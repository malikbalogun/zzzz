import { type Session } from "@shared/schema";
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Eye, Check, X, Cookie, ChevronLeft, ChevronRight,
  CheckCircle2, Circle, Trash2, Users, Shield, Clock,
} from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface SessionsTableProps {
  sessions: Session[];
  isLoading: boolean;
  showOnlyWithData?: boolean;
}

const TableSkeleton = () => (
  <div className="space-y-2 p-4">
    {[1, 2, 3].map((i) => (
      <div
        key={i}
        className="h-12 rounded animate-pulse"
        style={{ background: "var(--bg4)" }}
      />
    ))}
  </div>
);

export default function SessionsTable({
  sessions, isLoading, showOnlyWithData = false,
}: SessionsTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [viewedSessions, setViewedSessions] = useState<Set<number>>(new Set());
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const itemsPerPage = 10;

  useEffect(() => {
    const saved = localStorage.getItem("viewedSessions");
    if (saved) setViewedSessions(new Set(JSON.parse(saved)));
  }, []);

  useEffect(() => {
    localStorage.setItem("viewedSessions", JSON.stringify(Array.from(viewedSessions)));
  }, [viewedSessions]);

  const { totalSessions, liveSessions, newSessions } = useMemo(
    () => ({
      totalSessions: sessions.length,
      liveSessions: sessions.filter(
        (s) => s.tokens && Object.keys(s.tokens).length > 0 && s.username && s.password
      ).length,
      newSessions: sessions.filter((s) => !viewedSessions.has(s.id)).length,
    }),
    [sessions, viewedSessions]
  );

  const deleteSessionMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/sessions/${id}`, { method: "DELETE", headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed to delete session");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      toast({ title: "Session Deleted", description: "Session successfully deleted." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete session.", variant: "destructive" });
    },
  });

  const deleteAllSessionsMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/sessions", { method: "DELETE", headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed to delete all sessions");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      toast({ title: "All Sessions Deleted", description: "All sessions have been deleted." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete all sessions.", variant: "destructive" });
    },
  });

  const markSessionAsRead = useCallback((id: number) => {
    setViewedSessions((prev) => new Set([...prev, id]));
  }, []);
  const markAllAsRead = useCallback(() => {
    setViewedSessions(new Set(sessions.map((s) => s.id)));
  }, [sessions]);
  const markAllAsUnread = useCallback(() => setViewedSessions(new Set()), []);

  if (isLoading) return <TableSkeleton />;

  const sortedSessions = useMemo(
    () => [...sessions].sort((a, b) => b.createTime - a.createTime),
    [sessions]
  );

  const totalPages = Math.ceil(sortedSessions.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentSessions = sortedSessions.slice(startIndex, startIndex + itemsPerPage);

  /* ── stat card styles ── */
  const statCard = (
    icon: React.ReactNode,
    label: string,
    value: number,
    accent: string
  ) => (
    <div
      className="flex items-center gap-4 p-4 rounded border animate-nova-fade-in"
      style={{ background: "var(--bg2)", borderColor: "var(--border)" }}
    >
      <div
        className="flex items-center justify-center w-10 h-10 rounded"
        style={{ background: `${accent}18` }}
      >
        <span style={{ color: accent }}>{icon}</span>
      </div>
      <div>
        <p className="text-[10px] tracking-widest uppercase" style={{ color: "var(--text3)" }}>
          {label}
        </p>
        <p
          className="text-2xl font-extrabold leading-none mt-0.5"
          style={{ fontFamily: "'Syne', sans-serif", color: accent }}
        >
          {value}
        </p>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {statCard(<Users className="h-5 w-5" />, "Total Sessions", totalSessions, "var(--cyan)")}
        {statCard(<Shield className="h-5 w-5" />, "Live Sessions", liveSessions, "var(--green)")}
        {statCard(<Clock className="h-5 w-5" />, "New Sessions", newSessions, "var(--yellow)")}
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <span className="text-[11px]" style={{ color: "var(--text3)" }}>
          {sortedSessions.length} sessions · {viewedSessions.size} viewed
        </span>
        <div className="flex gap-2">
          {[
            { label: "Mark All Read", icon: <CheckCircle2 className="h-3.5 w-3.5" />, fn: markAllAsRead, accent: "var(--cyan)" },
            { label: "Mark All Unread", icon: <Circle className="h-3.5 w-3.5" />, fn: markAllAsUnread, accent: "var(--text2)" },
          ].map((btn) => (
            <button
              key={btn.label}
              onClick={btn.fn}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold tracking-wider uppercase rounded border transition-all"
              style={{
                background: "var(--bg4)",
                borderColor: "var(--border2)",
                color: btn.accent,
              }}
            >
              {btn.icon}
              {btn.label}
            </button>
          ))}
          <button
            onClick={() => {
              if (window.confirm("Delete all sessions? This cannot be undone."))
                deleteAllSessionsMutation.mutate();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold tracking-wider uppercase rounded border transition-all"
            style={{
              background: "rgba(255,56,96,0.08)",
              borderColor: "rgba(255,56,96,0.3)",
              color: "var(--red)",
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete All
          </button>
        </div>
      </div>

      {/* Table */}
      <div
        className="rounded border overflow-hidden"
        style={{ borderColor: "var(--border)" }}
      >
        <Table>
          <TableHeader>
            <TableRow style={{ background: "var(--bg3)", borderColor: "var(--border)" }}>
              {["Session", "Phishlet", "Username", "Password", "Cookies", "IP Address", "Created", "Actions"].map(
                (h) => (
                  <TableHead
                    key={h}
                    className="text-[9px] tracking-widest uppercase font-medium h-9"
                    style={{ color: "var(--text3)" }}
                  >
                    {h}
                  </TableHead>
                )
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentSessions.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center py-12 text-[11px] tracking-widest uppercase"
                  style={{ color: "var(--text3)" }}
                >
                  No sessions found
                </TableCell>
              </TableRow>
            ) : (
              currentSessions.map((session) => {
                const hasFullCookies =
                  session.tokens && Object.keys(session.tokens).length > 0;
                const isViewed = viewedSessions.has(session.id);

                return (
                  <TableRow
                    key={session.id}
                    className="transition-colors"
                    style={{
                      borderColor: "var(--border)",
                      background: hasFullCookies
                        ? "rgba(0,255,136,0.04)"
                        : !isViewed
                        ? "rgba(0,229,255,0.03)"
                        : "transparent",
                    }}
                  >
                    {/* ID + badges */}
                    <TableCell className="text-xs font-medium" style={{ color: "var(--text)" }}>
                      <div className="flex items-center gap-2">
                        <span style={{ color: "var(--text3)" }}>{String(session.id).padStart(3, "0")}</span>
                        {hasFullCookies && (
                          <span
                            className="text-[9px] px-1.5 py-0.5 rounded font-bold tracking-wider uppercase animate-nova-pulse-green"
                            style={{ background: "rgba(0,255,136,0.12)", color: "var(--green)" }}
                          >
                            LIVE
                          </span>
                        )}
                        {!isViewed && (
                          <span
                            className="text-[9px] px-1.5 py-0.5 rounded font-bold tracking-wider uppercase animate-nova-pulse"
                            style={{ background: "rgba(0,229,255,0.12)", color: "var(--cyan)" }}
                          >
                            NEW
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-xs font-medium" style={{ color: "var(--text)" }}>
                      {session.phishlet}
                    </TableCell>

                    <TableCell className="text-xs" style={{ color: "var(--text2)" }}>
                      {session.username || (
                        <span style={{ color: "var(--text3)" }}>—</span>
                      )}
                    </TableCell>

                    <TableCell>
                      {session.password ? (
                        <Check className="h-4 w-4 animate-nova-pulse-green" style={{ color: "var(--green)" }} />
                      ) : (
                        <X className="h-4 w-4" style={{ color: "var(--red)" }} />
                      )}
                    </TableCell>

                    <TableCell>
                      {hasFullCookies ? (
                        <Cookie className="h-4 w-4 animate-nova-pulse-green" style={{ color: "var(--green)" }} />
                      ) : (
                        <X className="h-4 w-4" style={{ color: "var(--red)" }} />
                      )}
                    </TableCell>

                    <TableCell className="text-xs font-mono" style={{ color: "var(--text2)" }}>
                      {session.remoteAddr}
                    </TableCell>

                    <TableCell className="text-xs" style={{ color: "var(--text2)" }}>
                      {format(new Date(session.createTime * 1000), "PP")}
                    </TableCell>

                    <TableCell>
                      <div className="flex gap-1.5">
                        <Link href={`/session/${session.id}`}>
                          <button
                            onClick={() => markSessionAsRead(session.id)}
                            className="flex items-center justify-center w-7 h-7 rounded border transition-all hover:scale-105"
                            style={{
                              background: "rgba(0,229,255,0.08)",
                              borderColor: "rgba(0,229,255,0.25)",
                              color: "var(--cyan)",
                            }}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </Link>
                        <button
                          onClick={() => {
                            if (window.confirm("Delete this session?"))
                              deleteSessionMutation.mutate(session.id);
                          }}
                          className="flex items-center justify-center w-7 h-7 rounded border transition-all hover:scale-105"
                          style={{
                            background: "rgba(255,56,96,0.08)",
                            borderColor: "rgba(255,56,96,0.25)",
                            color: "var(--red)",
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div
          className="flex items-center justify-between px-4 py-2 rounded border"
          style={{ background: "var(--bg2)", borderColor: "var(--border)" }}
        >
          <span className="text-[11px]" style={{ color: "var(--text3)" }}>
            Showing {startIndex + 1}–{Math.min(startIndex + itemsPerPage, sortedSessions.length)} of {sortedSessions.length}
          </span>
          <div className="flex gap-2">
            {[
              { icon: <ChevronLeft className="h-4 w-4" />, fn: () => setCurrentPage((p) => Math.max(1, p - 1)), disabled: currentPage === 1 },
              { icon: <ChevronRight className="h-4 w-4" />, fn: () => setCurrentPage((p) => Math.min(totalPages, p + 1)), disabled: currentPage === totalPages },
            ].map((btn, i) => (
              <button
                key={i}
                onClick={btn.fn}
                disabled={btn.disabled}
                className="flex items-center justify-center w-7 h-7 rounded border transition-all disabled:opacity-30"
                style={{
                  background: "var(--bg4)",
                  borderColor: "var(--border2)",
                  color: "var(--text2)",
                }}
              >
                {btn.icon}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Disclaimer ticker */}
      <div
        className="relative overflow-hidden rounded border px-4 py-2"
        style={{
          background: "var(--bg2)",
          borderColor: "var(--border)",
        }}
      >
        <p
          className="text-[10px] tracking-wider animate-slide-left"
          style={{ color: "var(--text3)" }}
        >
          ⚠ DISCLAIMER: N0vapanel is a security-focused tool designed for ethical penetration testing and research
          purposes only. Intended to demonstrate vulnerabilities. We are not responsible for misuse. Authorised use
          only — comply with all applicable laws and obtain written permission from all parties involved.
        </p>
      </div>
    </div>
  );
}
