import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Shield, Save, Trash2, RefreshCw, Eye, EyeOff } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("authToken");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

type CaptchaType = "turnstile" | "recaptcha" | "none";

interface CaptchaConfigData {
  type: CaptchaType;
  turnstileSiteKey: string;
  turnstileSecretKey: string;
  googleSiteKey: string;
  googleSecretKey: string;
}

export default function CaptchaConfig() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [type, setType]                           = useState<CaptchaType>("turnstile");
  const [turnstileSiteKey, setTurnstileSiteKey]   = useState("");
  const [turnstileSecretKey, setTurnstileSecret]  = useState("");
  const [googleSiteKey, setGoogleSite]            = useState("");
  const [googleSecretKey, setGoogleSecret]        = useState("");
  const [showSecrets, setShowSecrets]             = useState(false);

  const { data: config, isLoading } = useQuery<CaptchaConfigData>({
    queryKey: ["/api/captcha/config"],
    queryFn: async () => {
      const r = await fetch("/api/captcha/config", { headers: getAuthHeaders() });
      if (!r.ok) throw new Error("Failed to load captcha config");
      return r.json();
    },
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (config) {
      setType(config.type || "turnstile");
      setTurnstileSiteKey(config.turnstileSiteKey || "");
      setTurnstileSecret(config.turnstileSecretKey || "");
      setGoogleSite(config.googleSiteKey || "");
      setGoogleSecret(config.googleSecretKey || "");
    }
  }, [config]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/captcha/config", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          type,
          turnstileSiteKey,
          turnstileSecretKey,
          googleSiteKey,
          googleSecretKey,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to save");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/captcha/config"] });
      toast({
        title: "Captcha config saved",
        description: "Keys injected into redirector HTML files automatically.",
      });
    },
    onError: (e: any) => {
      toast({ title: "Save failed", description: e.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/captcha/config", {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error("Failed to delete");
      return res.json();
    },
    onSuccess: () => {
      setType("none");
      setTurnstileSiteKey(""); setTurnstileSecret("");
      setGoogleSite(""); setGoogleSecret("");
      queryClient.invalidateQueries({ queryKey: ["/api/captcha/config"] });
      toast({ title: "Captcha config cleared" });
    },
    onError: (e: any) => {
      toast({ title: "Delete failed", description: e.message, variant: "destructive" });
    },
  });

  const cardStyle = {
    background: "var(--bg2)",
    border: "1px solid var(--border)",
    borderRadius: 10,
    padding: 20,
  };
  const inputStyle = {
    background: "var(--bg4)",
    borderColor: "var(--border2)",
    color: "var(--text)",
    fontFamily: "'JetBrains Mono',monospace",
    fontSize: 12,
  };
  const labelStyle = {
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
    color: "var(--text3)",
  };
  const sectionStyle = {
    background: "var(--bg3)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    padding: 14,
    marginTop: 12,
  };

  return (
    <div style={cardStyle}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Shield className="h-4 w-4" style={{ color: "var(--cyan)" }} />
          <span style={{ fontWeight: 700, fontSize: 13, color: "var(--text)", fontFamily: "'Syne',sans-serif" }}>
            Captcha Config
          </span>
          {isLoading && <RefreshCw className="h-3 w-3 animate-spin" style={{ color: "var(--text3)" }} />}
        </div>
        <button
          onClick={() => setShowSecrets(v => !v)}
          style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)", background: "none", border: "none", cursor: "pointer", letterSpacing: "0.08em", textTransform: "uppercase" }}>
          {showSecrets ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          {showSecrets ? "Hide keys" : "Show keys"}
        </button>
      </div>

      {/* Type selector */}
      <div style={{ marginBottom: 14 }}>
        <Label style={labelStyle}>Active Captcha Type</Label>
        <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
          {(["turnstile", "recaptcha", "none"] as CaptchaType[]).map(t => (
            <button key={t} onClick={() => setType(t)}
              style={{
                padding: "5px 14px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.07em",
                textTransform: "uppercase",
                cursor: "pointer",
                border: "1px solid",
                transition: "all 0.15s",
                background: type === t ? "rgba(0,229,255,0.12)" : "var(--bg4)",
                borderColor: type === t ? "rgba(0,229,255,0.35)" : "var(--border2)",
                color: type === t ? "var(--cyan)" : "var(--text3)",
              }}>
              {t === "turnstile" ? "☁ Turnstile" : t === "recaptcha" ? "🔵 reCAPTCHA" : "✕ None"}
            </button>
          ))}
        </div>
      </div>

      {/* Cloudflare Turnstile */}
      <div style={sectionStyle}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: type === "turnstile" ? "var(--cyan)" : "var(--text3)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            ☁ Cloudflare Turnstile
          </span>
          {type === "turnstile" && (
            <span style={{ fontSize: 9, background: "rgba(0,229,255,0.12)", color: "var(--cyan)", border: "1px solid rgba(0,229,255,0.25)", borderRadius: 4, padding: "1px 6px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase" }}>
              ACTIVE
            </span>
          )}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div>
            <Label style={labelStyle}>Site Key</Label>
            <Input
              value={turnstileSiteKey}
              onChange={e => setTurnstileSiteKey(e.target.value)}
              placeholder="0x4AAAAAAA..."
              type={showSecrets ? "text" : "password"}
              style={inputStyle}
              className="mt-1 h-8 text-xs"
            />
          </div>
          <div>
            <Label style={labelStyle}>Secret Key</Label>
            <Input
              value={turnstileSecretKey}
              onChange={e => setTurnstileSecret(e.target.value)}
              placeholder="0x4AAAAAAA..."
              type={showSecrets ? "text" : "password"}
              style={inputStyle}
              className="mt-1 h-8 text-xs"
            />
          </div>
        </div>
        <p style={{ fontSize: 10, color: "var(--text3)", marginTop: 8 }}>
          Get keys at <a href="https://dash.cloudflare.com" target="_blank" rel="noreferrer" style={{ color: "var(--cyan)" }}>dash.cloudflare.com</a> → Turnstile. Site key goes in the page widget, secret key is used server-side for verification.
        </p>
      </div>

      {/* Google reCAPTCHA */}
      <div style={{ ...sectionStyle, marginTop: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: type === "recaptcha" ? "#4285f4" : "var(--text3)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            🔵 Google reCAPTCHA v2/v3
          </span>
          {type === "recaptcha" && (
            <span style={{ fontSize: 9, background: "rgba(66,133,244,0.15)", color: "#4285f4", border: "1px solid rgba(66,133,244,0.3)", borderRadius: 4, padding: "1px 6px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase" }}>
              ACTIVE
            </span>
          )}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div>
            <Label style={labelStyle}>Site Key</Label>
            <Input
              value={googleSiteKey}
              onChange={e => setGoogleSite(e.target.value)}
              placeholder="6Lc..."
              type={showSecrets ? "text" : "password"}
              style={inputStyle}
              className="mt-1 h-8 text-xs"
            />
          </div>
          <div>
            <Label style={labelStyle}>Secret Key</Label>
            <Input
              value={googleSecretKey}
              onChange={e => setGoogleSecret(e.target.value)}
              placeholder="6Lc..."
              type={showSecrets ? "text" : "password"}
              style={inputStyle}
              className="mt-1 h-8 text-xs"
            />
          </div>
        </div>
        <p style={{ fontSize: 10, color: "var(--text3)", marginTop: 8 }}>
          Get keys at <a href="https://www.google.com/recaptcha/admin" target="_blank" rel="noreferrer" style={{ color: "#4285f4" }}>google.com/recaptcha/admin</a>. Site key is embedded in the HTML widget, secret key validates responses server-side.
        </p>
      </div>

      {/* Note about injection */}
      <p style={{ fontSize: 10, color: "var(--text3)", marginTop: 10, padding: "8px 10px", background: "var(--bg4)", borderRadius: 6, border: "1px solid var(--border)" }}>
        💉 On save, keys are automatically injected into all <code style={{ fontFamily: "'JetBrains Mono',monospace", color: "var(--cyan)" }}>index.html</code> files found in the <code style={{ fontFamily: "'JetBrains Mono',monospace", color: "var(--cyan)" }}>redirectors/</code> directory.
      </p>

      {/* Actions */}
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          style={{
            flex: 1,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            padding: "8px 16px",
            background: "linear-gradient(90deg, var(--cyan), #0080ff)",
            color: "#000",
            border: "none",
            borderRadius: 7,
            fontWeight: 700,
            fontSize: 11,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            cursor: saveMutation.isPending ? "wait" : "pointer",
            opacity: saveMutation.isPending ? 0.7 : 1,
          }}>
          <Save className="h-3.5 w-3.5" />
          {saveMutation.isPending ? "Saving & Injecting..." : "Save & Inject Keys"}
        </button>
        <button
          onClick={() => deleteMutation.mutate()}
          disabled={deleteMutation.isPending}
          style={{
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            padding: "8px 14px",
            background: "rgba(255,80,80,0.08)",
            color: "#ff5050",
            border: "1px solid rgba(255,80,80,0.25)",
            borderRadius: 7,
            fontWeight: 700,
            fontSize: 11,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}>
          <Trash2 className="h-3.5 w-3.5" />
          Clear
        </button>
      </div>
    </div>
  );
}
