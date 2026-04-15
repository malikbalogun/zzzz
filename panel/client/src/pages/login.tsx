import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading]   = useState(false);
    const [, setLocation]         = useLocation();
    const { toast }               = useToast();

    useEffect(() => {
        // If already have a valid token, skip to dashboard
        const token = localStorage.getItem("authToken");
        if (token) {
            fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
                .then(r => r.ok ? setLocation("/") : localStorage.removeItem("authToken"))
                .catch(() => localStorage.removeItem("authToken"));
        }
    }, [setLocation]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Invalid credentials");

            localStorage.setItem("authToken", data.token);
            localStorage.setItem("authUser", JSON.stringify(data.user));
            localStorage.setItem("authenticated", "true"); // legacy compat
            setLocation("/");
            toast({ title: "Access Granted", description: `Welcome, ${data.user.username}` });
        } catch (err: any) {
            toast({ title: "Access Denied", description: err.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
            {/* Grid background */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div style={{
                    position: "absolute", inset: 0,
                    backgroundImage: `linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)`,
                    backgroundSize: "40px 40px", opacity: 0.4,
                }}/>
                <div style={{
                    position: "absolute", inset: 0,
                    background: "radial-gradient(ellipse 80% 60% at 50% 40%, rgba(0,229,255,0.07) 0%, transparent 70%)",
                }}/>
            </div>

            <div className="relative z-10 w-full max-w-sm mx-4">
                {/* Logo */}
                <div className="flex flex-col items-center mb-8">
                    <div style={{
                        width: 56, height: 56, marginBottom: 16,
                        background: "linear-gradient(135deg, var(--cyan), #0080ff)",
                        clipPath: "polygon(50% 0%,95% 25%,95% 75%,50% 100%,5% 75%,5% 25%)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                        <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 22, color: "#000" }}>N</span>
                    </div>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 26, letterSpacing: "-0.5px", color: "var(--text)" }}>
                        N0va<span style={{ color: "var(--cyan)" }}>panel</span>
                    </div>
                    <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--text3)", marginTop: 4 }}>
                        Session Intelligence Platform
                    </div>
                </div>

                {/* Card */}
                <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, padding: "32px 28px" }}>
                    <div style={{ marginBottom: 20 }}>
                        <p style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 15, color: "var(--text)", marginBottom: 4 }}>
                            Operator Login
                        </p>
                        <p style={{ fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text3)" }}>
                            Authenticate to access the panel
                        </p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="username" style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text2)" }}>
                                Username
                            </Label>
                            <Input id="username" type="text" placeholder="operator_handle"
                                value={username} onChange={e => setUsername(e.target.value)}
                                autoComplete="off"
                                style={{ background: "var(--bg4)", borderColor: "var(--border2)", color: "var(--text)", fontFamily: "'JetBrains Mono',monospace", fontSize: 13 }}/>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="password" style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text2)" }}>
                                Password
                            </Label>
                            <Input id="password" type="password" placeholder="••••••••••••"
                                value={password} onChange={e => setPassword(e.target.value)}
                                autoComplete="off"
                                style={{ background: "var(--bg4)", borderColor: "var(--border2)", color: "var(--text)", fontFamily: "'JetBrains Mono',monospace", fontSize: 13 }}/>
                        </div>
                        <Button type="submit" disabled={loading} className="w-full font-bold tracking-widest uppercase text-xs"
                            style={{
                                background: loading ? "var(--bg4)" : "linear-gradient(90deg, var(--cyan), #0080ff)",
                                color: loading ? "var(--text3)" : "#000", border: "none", marginTop: 8, height: 40,
                            }}>
                            {loading ? "Authenticating..." : "Access Panel"}
                        </Button>
                    </form>

                    <div style={{ borderTop: "1px solid var(--border)", marginTop: 20, paddingTop: 16 }}>
                        <p style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text3)", textAlign: "center" }}>
                            Secure · Real-time · Encrypted
                        </p>
                    </div>
                </div>

                <p style={{ textAlign: "center", fontSize: 10, color: "var(--text3)", marginTop: 16, letterSpacing: "0.08em" }}>
                    N0vapanel · Session Intelligence Platform
                </p>
            </div>
        </div>
    );
}
