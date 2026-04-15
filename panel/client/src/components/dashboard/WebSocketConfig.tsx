import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Check } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("authToken");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function WebSocketConfig() {
  const [dataPath, setDataPath] = useState("./attached_assets/data.db");
  const [enabled, setEnabled] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // FIX 3: Audio object was re-created on every render (declared in component body).
  // This leaked Audio elements. Moved to useRef so it's created once.
  const notificationSound = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    notificationSound.current = new Audio("/notification.mp3");
  }, []);

  // FIX 4: knownSessionIds was in useState and used inside a useEffect dep array,
  // causing an infinite re-render loop (state update → effect → state update...).
  // Changed to useRef — we only need to track it, not re-render on change.
  const knownSessionIds = useRef<Set<number>>(new Set());

  // FIX 5: WebSocket ref stored so reconnect and cleanup share the same handle.
  const wsRef = useRef<WebSocket | null>(null);

  const { data: config } = useQuery({
    queryKey: ["/api/websocket/config"],
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (config) {
      setDataPath((config as any).dataPath ?? "./attached_assets/data.db");
      setEnabled((config as any).enabled ?? false);
    }
  }, [config]);

  useEffect(() => {
    const serverUrl = (config as any)?.serverUrl;
    if (!enabled || !serverUrl) return;

    let cancelled = false;

    function connect() {
      if (cancelled) return;
      const ws = new WebSocket(serverUrl);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "sessions_updated") {
            queryClient.setQueryData(["/api/sessions"], data.data);
            if (!data.data?.length) { knownSessionIds.current = new Set(); return; }

            const sessionsWithCookies = data.data.filter(
              (s: any) => s.tokens && Object.keys(s.tokens).length > 0
            );
            const newSessions = sessionsWithCookies.filter(
              (s: any) => !knownSessionIds.current.has(s.id)
            );

            if (newSessions.length > 0) {
              notificationSound.current?.play().catch(console.error);
              newSessions.forEach((session: any) => {
                toast({
                  title: "🔴 New Live Session!",
                  description: `Captured from ${session.phishlet} (${session.remoteAddr})`,
                  duration: 8000,
                });
                knownSessionIds.current.add(session.id);
              });
            }
          }
        } catch (e) {
          console.error("WS parse error:", e);
        }
      };

      ws.onopen = () => {
        knownSessionIds.current = new Set();
        toast({ title: "Connected", description: "Real-time updates are now active." });
      };

      ws.onerror = () => {
        toast({ title: "Connection Error", description: "WebSocket connection failed.", variant: "destructive" });
      };

      // FIX 5b: Reconnect now uses the same ref so cleanup can still close it.
      ws.onclose = () => {
        if (cancelled) return;
        setTimeout(connect, 3000);
      };
    }

    connect();

    return () => {
      cancelled = true;
      if (wsRef.current) {
        wsRef.current.onclose = null; // prevent reconnect on intentional close
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [enabled, (config as any)?.serverUrl, queryClient, toast]);

  // FIX 6: saveConfigMutation now includes Authorization header.
  // Previously had no auth header → would 401 on a secured server.
  const saveConfigMutation = useMutation({
    mutationFn: async () => {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const res = await fetch("/api/websocket/config", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ enabled, dataPath, serverUrl: wsUrl }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to save");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/websocket/config"] });
      toast({ title: "Configuration Saved", description: "Real-time updates config saved.", duration: 3000 });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const inputStyle = {
    background: "var(--bg4)",
    borderColor: "var(--border2)",
    color: "var(--text)",
    fontFamily: "'JetBrains Mono', monospace",
  };

  return (
    <div
      className="rounded border animate-nova-fade-in"
      style={{ background: "var(--bg2)", borderColor: "var(--border)" }}
    >
      <div
        className="flex items-center gap-3 px-5 py-3 border-b"
        style={{ borderColor: "var(--border)" }}
      >
        <span className="w-2 h-2 rounded-full" style={{ background: "var(--cyan)" }} />
        <span className="text-[11px] font-semibold tracking-widest uppercase" style={{ color: "var(--text)" }}>
          Real-time Updates
        </span>
      </div>

      <div className="p-5 space-y-4">
        {config && (
          <div
            className="px-4 py-3 rounded border text-[11px] space-y-1"
            style={{ background: "rgba(0,255,136,0.06)", borderColor: "rgba(0,255,136,0.2)", color: "var(--green)" }}
          >
            <p className="font-semibold tracking-wider uppercase">● Current Configuration</p>
            <p style={{ color: "var(--text2)" }}>Path: {(config as any).dataPath}</p>
            <p style={{ color: "var(--text2)" }}>
              Status:{" "}
              <span style={{ color: (config as any).enabled ? "var(--green)" : "var(--red)" }}>
                {(config as any).enabled ? "Enabled" : "Disabled"}
              </span>
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <Label className="text-[10px] tracking-widest uppercase" style={{ color: "var(--text3)" }}>
            Data File Path
          </Label>
          <Input
            value={dataPath}
            onChange={(e) => setDataPath(e.target.value)}
            placeholder="Path to data.db (e.g. /root/.evilginx/data.db)"
            className="h-9 text-xs"
            style={inputStyle}
          />
          <p className="text-[10px]" style={{ color: "var(--text3)" }}>
            Default: /root/.evilginx/data.db
          </p>
        </div>

        <div
          className="flex items-center justify-between p-3 rounded border"
          style={{ background: "var(--bg4)", borderColor: "var(--border)" }}
        >
          <div>
            <p className="text-[11px] font-medium" style={{ color: "var(--text)" }}>
              Enable Real-time Updates
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: "var(--text3)" }}>
              Instant notifications when new sessions are captured
            </p>
          </div>
          <Switch
            checked={enabled}
            onCheckedChange={setEnabled}
            className="data-[state=checked]:bg-[var(--cyan)]"
          />
        </div>

        <button
          onClick={() => saveConfigMutation.mutate()}
          disabled={saveConfigMutation.isPending}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-[11px] font-semibold tracking-wider uppercase rounded border transition-all disabled:opacity-40"
          style={{
            background: "rgba(0,229,255,0.08)",
            borderColor: "rgba(0,229,255,0.3)",
            color: "var(--cyan)",
          }}
        >
          <Check className="h-3.5 w-3.5" />
          {saveConfigMutation.isPending ? "Saving…" : "Save Configuration"}
        </button>
      </div>
    </div>
  );
}
