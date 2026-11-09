import { memo, useEffect, useState } from "react";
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
  "/effort": "有效投入测评",
  "/history": "历史记录",
  "/analytics": "数据看板",
};

export const Header = memo(function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const setMobileOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const pageName = routeNames[location.pathname] ?? "工作台";
  const [isMaximized, setIsMaximized] = useState(false);
  const [widgetEnabled, setWidgetEnabled] = useState(false);

  useEffect(() => {
    window.personalOS?.window.isMaximized().then(setIsMaximized);
    window.personalOS?.widget.getEnabled().then(setWidgetEnabled);
    return window.personalOS?.widget.onVisibility(setWidgetEnabled);
  }, []);

  useEffect(() => window.personalOS?.app.onNavigate((route) => navigate(route)), [navigate]);

  const handleToggleMaximize = async () => {
    const value = await window.personalOS?.window.toggleMaximize();
    if (typeof value === "boolean") setIsMaximized(value);
  };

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
        {window.personalOS && (
          <button
            type="button"
            className={`desktop-widget-switch${widgetEnabled ? " is-enabled" : ""}`}
            role="switch"
            aria-checked={widgetEnabled}
            aria-label="桌面悬浮球"
            title="显示或隐藏桌面悬浮球；右键悬浮球打开计时快捷菜单"
            onClick={() => { void window.personalOS?.widget.setEnabled(!widgetEnabled).then(setWidgetEnabled); }}
          >
            <AppIcon name="clock" />
            <span>桌面悬浮球</span>
            <i aria-hidden="true" />
          </button>
        )}
        <button className="header-search" onClick={() => navigate("/history")}>
          <AppIcon name="search" />
          <span>搜索记录</span>
          <kbd>⌘ K</kbd>
        </button>
        <div className="header-date">
          <AppIcon name="calendar" />
          <span>{formatDateCN(new Date())}</span>
        </div>
        <div className="window-controls" aria-label="窗口控制">
          <button type="button" className="window-control" onClick={() => window.personalOS?.window.minimize()} aria-label="最小化" title="最小化"><span className="window-minimize-icon" /></button>
          <button type="button" className="window-control" onClick={handleToggleMaximize} aria-label={isMaximized ? "还原" : "最大化"} title={isMaximized ? "还原" : "最大化"}><span className={isMaximized ? "window-restore-icon" : "window-maximize-icon"} /></button>
          <button type="button" className="window-control window-close-control" onClick={() => window.personalOS?.window.close()} aria-label="关闭" title="关闭"><span className="window-close-icon" /></button>
        </div>
      </div>
    </header>
  );
});
