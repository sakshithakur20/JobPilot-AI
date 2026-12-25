import { create } from "zustand";
export const useAppStore = create((set) => ({
  sidebarOpen: false,
  user: JSON.parse(localStorage.getItem("jobpilot_user") || "null"),
  token: localStorage.getItem("jobpilot_token"),
  toast: null,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  closeSidebar: () => set({ sidebarOpen: false }),
  setSession: ({ token, user }) => {
    localStorage.setItem("jobpilot_token", token);
    localStorage.setItem("jobpilot_user", JSON.stringify(user));
    set({ token, user });
  },
  logout: () => {
    localStorage.removeItem("jobpilot_token");
    localStorage.removeItem("jobpilot_user");
    set({ token: null, user: null });
  },
  notify: (message, tone = "success") => {
    set({ toast: { message, tone } });
    window.setTimeout(() => set({ toast: null }), 3500);
  },
}));
