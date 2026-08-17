"use client";
import { useCallback, useEffect, useState } from "react";
import type { Identity } from "@/lib/types";

interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatar: string | null;
  createdAt: string;
  stats: {
    gamesPlayed: number;
    wins: number;
    losses: number;
    totalScore: number;
    civilWins: number;
    undercoverWins: number;
    playersEliminated: number;
  };
}

interface MeResponse {
  identity: Identity | null;
  user?: UserProfile;
}

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Une erreur est survenue.");
  return data;
}

export function useIdentity() {
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/me");
      const data: MeResponse = await res.json();
      setIdentity(data.identity);
      setUser(data.user ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch-on-mount: refresh() only resolves after an await, so the
    // resulting setState calls are deferred, not synchronous — this is the
    // standard "load current identity" pattern.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      await postJson("/api/auth/register", { username, email, password });
      await refresh();
    },
    [refresh]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      await postJson("/api/auth/login", { email, password });
      await refresh();
    },
    [refresh]
  );

  const playAsGuest = useCallback(
    async (name: string) => {
      await postJson("/api/auth/guest", { name });
      await refresh();
    },
    [refresh]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refresh();
  }, [refresh]);

  return { identity, user, loading, register, login, playAsGuest, logout, refresh };
}
