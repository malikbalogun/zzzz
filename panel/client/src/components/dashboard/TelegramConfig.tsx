import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Check, AlertCircle, Trash2, SendHorizonal } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

// FIX 1: Removed direct import of botconfig.json
// Previously: import telegram_settings from "../../../../botconfig.json"
// This bundled the bot token directly into the client-side JS bundle,
// making it readable by anyone who opens browser devtools. Removed entirely.

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("authToken");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function TelegramConfig() {
  const [botToken, setBotToken] = useState("");
  const [chatId, setChatId] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [isLiveNotification, setLiveNotification] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: config } = useQuery({
    queryKey: ["/api/telegram/config"],
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (config) {
      setBotToken((config as any).botToken ?? "");
      setChatId((config as any).chatId ?? "");
    }
    // FIX 1b: No longer falls back to botconfig.json values
  }, [config]);

  // FIX 2: All mutations now include Authorization header.
  // Previously all fetch calls here had no auth header, so they would all
  // return 401 on a properly secured server.
  const saveConfigMutation = useMutation({
    mutationFn: async () => {
      if (!botToken || !chatId) throw new Error("Bot token and chat ID are required");
      const res = await fetch("/api/telegram/config", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ botToken, chatId }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to save");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/telegram/config"] });
      toast({ title: "Configuration Saved", description: "Telegram config updated.", duration: 3000 });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteConfigMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/telegram/config", {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error("Failed to delete");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/telegram/config"] });
      setBotToken(""); setChatId("");
      toast({ title: "Configuration Deleted", description: "Telegram config removed.", duration: 3000 });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const handleTest = async () => {
    try {
      setIsTesting(true);
      const res = await fetch("/api/test-telegram", {
        method: "POST",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        toast({ title: "Test Successful", description: "Telegram bot is working!", duration: 3000 });
      } else {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Test failed");
      }
    } catch (e: any) {
      toast({ title: "Test Failed", description: e.message || "Could not reach Telegram bot.", variant: "destructive" });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSendLive = async () => {
    try {
      setLiveNotification(true);
      const res = await fetch("/api/live/sessions/send", {
        method: "POST",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const { totalSessions, successfullySent } = await res.json();
        toast({ title: "Sent", description: `${successfullySent}/${totalSessions} sessions sent.`, duration: 3000 });
      } else {
        throw new Error("Could not send live sessions");
      }
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally {
      setLiveNotification(false);
    }
  };

  const inputStyle = {
    background: "var(--bg4)",
    borderColor: "var(--border2)",
    color: "var(--text)",
    fontFamily: "'JetBrains Mono', monospace",
  };

  const ActionBtn = ({
    onClick, disabled, accent, icon, label,
  }: {
    onClick: () => void; disabled?: boolean; accent: string;
    icon: React.ReactNode; label: string;
  }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center justify-center gap-2 px-4 py-2 text-[11px] font-semibold tracking-wider uppercase rounded border transition-all disabled:opacity-40 flex-1"
      style={{
        background: `${accent}14`,
        borderColor: `${accent}40`,
        color: accent,
      }}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div
      className="rounded border animate-nova-fade-in"
      style={{ background: "var(--bg2)", borderColor: "var(--border)" }}
    >
      <div
        className="flex items-center gap-3 px-5 py-3 border-b"
        style={{ borderColor: "var(--border)" }}
      >
        <span className="w-2 h-2 rounded-full" style={{ background: "var(--yellow)" }} />
        <span className="text-[11px] font-semibold tracking-widest uppercase" style={{ color: "var(--text)" }}>
          Telegram Configuration
        </span>
      </div>

      <div className="p-5 space-y-4">
        {config && (
          <div
            className="px-4 py-3 rounded border text-[11px] space-y-1"
            style={{ background: "rgba(0,255,136,0.06)", borderColor: "rgba(0,255,136,0.2)", color: "var(--green)" }}
          >
            <p className="font-semibold tracking-wider uppercase">● Active Configuration</p>
            <p style={{ color: "var(--text2)" }}>
              Token: {(config as any).botToken?.substring(0, 10)}···
            </p>
            <p style={{ color: "var(--text2)" }}>Chat ID: {(config as any).chatId}</p>
          </div>
        )}

        <div className="space-y-1.5">
          <Label className="text-[10px] tracking-widest uppercase" style={{ color: "var(--text3)" }}>
            Bot Token
          </Label>
          <Input
            type="password"
            value={botToken}
            onChange={(e) => setBotToken(e.target.value)}
            placeholder="Enter your Telegram bot token"
            className="h-9 text-xs"
            style={inputStyle}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[10px] tracking-widest uppercase" style={{ color: "var(--text3)" }}>
            Chat ID
          </Label>
          <Input
            value={chatId}
            onChange={(e) => setChatId(e.target.value)}
            placeholder="Enter your Telegram chat ID"
            className="h-9 text-xs"
            style={inputStyle}
          />
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <ActionBtn
            onClick={() => saveConfigMutation.mutate()}
            disabled={saveConfigMutation.isPending || !botToken || !chatId}
            accent="var(--green)"
            icon={<Check className="h-3.5 w-3.5" />}
            label={saveConfigMutation.isPending ? "Saving…" : "Save Config"}
          />
          <ActionBtn
            onClick={handleSendLive}
            disabled={isLiveNotification}
            accent="var(--cyan)"
            icon={<SendHorizonal className="h-3.5 w-3.5" />}
            label={isLiveNotification ? "Sending…" : "Send Live"}
          />
          <ActionBtn
            onClick={handleTest}
            disabled={isTesting}
            accent="var(--yellow)"
            icon={<AlertCircle className="h-3.5 w-3.5" />}
            label={isTesting ? "Testing…" : "Test Connection"}
          />
          {config && (
            <ActionBtn
              onClick={() => deleteConfigMutation.mutate()}
              disabled={deleteConfigMutation.isPending}
              accent="var(--red)"
              icon={<Trash2 className="h-3.5 w-3.5" />}
              label="Delete"
            />
          )}
        </div>
      </div>
    </div>
  );
}
