import { create } from "zustand";
import { persist } from "zustand/middleware";
import Cookies from "js-cookie";
import type { User } from "@/types";

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  setUser: (user: User) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      setAuth: (user, token) => {
        Cookies.set("token", token, { expires: 7, sameSite: "strict" });
        set({ user, token });
      },

      setUser: (user) => set({ user }),

      logout: () => {
        Cookies.remove("token");
        set({ user: null, token: null });
      },

      isAuthenticated: () => !!get().token,
    }),
    {
      name: "auth-storage",
      // Only persist user info — token is also in cookie for middleware
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
);
