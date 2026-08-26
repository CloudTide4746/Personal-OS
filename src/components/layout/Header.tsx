import { memo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { formatDateCN } from "../../lib/utils";
import { useUIStore } from "../../stores/uiStore";
import { AppIcon } from "../ui/AppIcon";

const routeNames: Record<string, string> = {
  "/": "今日概览",
  "/profile": "个人面板",
  "/growth/cbt": "成长工作台 · 每日 CBT",
  "/growth/game-to-study": "成长工作台 · 游戏后切换",
  "/growth/hard-start": "成长工作台 · 难事启动",
  "/growth/focus-recovery": "成长工作台 · 专注恢复",
  "/rewards": "游戏奖励",
  "/rumination": "反刍拦截",
  "/execution": "执行防逃避",
  "/history": "历史记录",
  "/analytics": "数据看板",
};

export const Header = memo(function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const setMobileOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const pageName = routeNames[location.pathname] ?? "工作台";

  return (
    <header className="app-header">
      <div className="header-left">
        <button className="header-menu-button" onClick={() => setMobileOpen(true)} aria-label="打开菜单">
          <AppIcon name="menu" />
        </button>
        <button className="header-crumb" onClick={() => navigate("/")}>自我管理工作台</button>
        <AppIcon name="chevron" className="header-chevron" />
        <strong>{pageName}</strong>
      </div>
      <div className="header-actions">
        <button className="header-search" onClick={() => navigate("/history")}>
          <AppIcon name="search" />
          <span>搜索记录</span>
          <kbd>⌘ K</kbd>
        </button>
        <div className="header-date">
          <AppIcon name="calendar" />
          <span>{formatDateCN(new Date())}</span>
        </div>
      </div>
    </header>
  );
});
