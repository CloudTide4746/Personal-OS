import { create } from "zustand";
import type { AccentColor } from "../types";

interface UIState {
  currentTool: string | null;
  accent: AccentColor;
  setTool: (tool: string | null, accent?: AccentColor) => void;
  /* Sidebar */
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  toggleSidebar: () => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (v: boolean) => void;
  /* Toast */
  toastMessage: string;
  toastVisible: boolean;
  showToast: (message: string) => void;
  /* Data Import */
  importModalOpen: boolean;
  setImportModalOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  currentTool: null,
  accent: "green",
  setTool: (tool, accent = "green") => set({ currentTool: tool, accent }),

  sidebarCollapsed: false,
  setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  mobileSidebarOpen: false,
  setMobileSidebarOpen: (v) => set({ mobileSidebarOpen: v }),

  toastMessage: "",
  toastVisible: false,
  showToast: (message: string) => {
    set({ toastMessage: message, toastVisible: true });
    setTimeout(() => set({ toastVisible: false }), 2200);
  },

  importModalOpen: false,
  setImportModalOpen: (open) => set({ importModalOpen: open }),
}));
