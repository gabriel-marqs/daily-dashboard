"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Smartphone } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push("/");
    }
  };

  return (
    <div style={{
      minHeight: "100dvh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
    }}>
      <div className="glass-panel animate-fade-in" style={{ width: "100%", maxWidth: "400px", padding: "36px 24px" }}>
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{
            display: "inline-flex",
            background: "linear-gradient(135deg, rgba(155, 81, 224, 0.15), rgba(46, 204, 113, 0.15))",
            padding: "18px",
            borderRadius: "24px",
            marginBottom: "20px",
          }}>
            <Smartphone size={36} color="var(--color-purple-light)" />
          </div>
          <h1 style={{ fontSize: "26px", fontWeight: "700", marginBottom: "8px" }}>
            Gabs <span className="text-gradient">Dashboard</span>
          </h1>
          <p className="text-secondary" style={{ fontSize: "14px" }}>Finanças & Treinos no seu bolso</p>
        </div>

        {error && (
          <div style={{
            background: "rgba(231, 76, 60, 0.1)",
            color: "var(--color-danger-light)",
            padding: "12px",
            borderRadius: "10px",
            marginBottom: "20px",
            fontSize: "14px",
            border: "1px solid rgba(231, 76, 60, 0.2)",
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div>
            <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", color: "var(--text-secondary)", fontWeight: "500" }}>
              E-mail
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              style={{
                width: "100%",
                padding: "14px 16px",
                borderRadius: "12px",
                border: "1px solid var(--border-color)",
                background: "rgba(0,0,0,0.25)",
                color: "white",
                outline: "none",
                fontSize: "16px",
                transition: "all 0.3s ease",
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = "var(--color-purple)"}
              onBlur={(e) => e.currentTarget.style.borderColor = "var(--border-color)"}
              placeholder="seu@email.com"
            />
          </div>

          <div>
            <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", color: "var(--text-secondary)", fontWeight: "500" }}>
              Senha
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              style={{
                width: "100%",
                padding: "14px 16px",
                borderRadius: "12px",
                border: "1px solid var(--border-color)",
                background: "rgba(0,0,0,0.25)",
                color: "white",
                outline: "none",
                fontSize: "16px",
                transition: "all 0.3s ease",
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = "var(--color-purple)"}
              onBlur={(e) => e.currentTarget.style.borderColor = "var(--border-color)"}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading} style={{ width: "100%", marginTop: "8px" }}>
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
