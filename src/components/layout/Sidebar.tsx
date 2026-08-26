import { memo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { db } from "../../lib/db";
import { useUIStore } from "../../stores/uiStore";
import { AppIcon, type AppIconName } from "../ui/AppIcon";
import { lifeModuleGroups, lifeModules } from "../../config/life-modules";

interface ToolNavItem {
  path: string;
  icon: AppIconName;
  label: string;
  description: string;
  tool?: "cbt" | "game-to-study" | "hard-start" | "focus-recovery" | "rumination";
}

const moduleItems: ToolNavItem[] = [
  { path: "/growth/cbt", icon: "blocks", label: "成长工作台", description: "CBT、切换、启动与恢复" },
  { path: "/rewards", icon: "switch", label: "游戏奖励", description: "现实产出兑换娱乐" },
  { path: "/rumination", icon: "spark", label: "反刍拦截", description: "快速切断并转向行动", tool: "rumination" },
  { path: "/execution", icon: "focus", label: "执行防逃避", description: "约束优化与研究冲动" },
  { path: "/effort", icon: "clock", label: "有效投入测评", description: "严格计时与产出验证" },
];

const recordItems: ToolNavItem[] = [
  { path: "/history", icon: "history", label: "全部记录", description: "所有已完成流程" },
  { path: "/history?type=cbt", icon: "leaf", label: "CBT 记录", description: "认知梳理历史" },
  { path: "/history?type=game", icon: "switch", label: "切换记录", description: "游戏切换历史" },
  { path: "/history?type=hard", icon: "blocks", label: "启动记录", description: "难事实验历史" },
  { path: "/history?type=recovery", icon: "focus", label: "恢复记录", description: "专注恢复历史" },
  { path: "/history?type=rumination", icon: "spark", label: "反刍拦截记录", description: "现实建设税历史" },
];

function WorkspaceNav({
  onNavigate,
  isActive,
}: {
  onNavigate: (item: ToolNavItem) => void;
  isActive: (path: string) => boolean;
}) {
  return (
    <div className="workspace-sidebar">
      <div className="workspace-brand">
        <div className="workspace-brand-mark"><AppIcon name="spark" className="h-5 w-5" /></div>
        <div>
          <strong>自我管理工作台</strong>
          <span>Personal OS</span>
        </div>
      </div>

      <nav className="workspace-nav" aria-label="工作台导航">
        <div className="workspace-nav-section">
          <p>工作台</p>
          <button className={isActive("/") ? "active" : ""} onClick={() => onNavigate({ path: "/", icon: "home", label: "今日概览", description: "" })}>
            <AppIcon name="home" />
            <span>今日概览</span>
          </button>
          <button className={isActive("/profile") ? "active" : ""} onClick={() => onNavigate({ path: "/profile", icon: "user", label: "个人面板", description: "" })}>
            <AppIcon name="user" />
            <span>个人面板</span>
          </button>
          <button className={isActive("/analytics") ? "active" : ""} onClick={() => onNavigate({ path: "/analytics", icon: "clock", label: "数据看板", description: "" })}>
            <AppIcon name="clock" />
            <span>数据看板</span>
          </button>
          <button className={isActive("/history") ? "active" : ""} onClick={() => onNavigate(recordItems[0])}>
            <AppIcon name="history" />
            <span>历史记录</span>
          </button>
        </div>

        <div className="workspace-nav-section">
          <p>功能模块</p>
          {moduleItems.map((item) => (
            <button key={item.path} className={isActive(item.path) ? "active" : ""} onClick={() => onNavigate(item)}>
              <AppIcon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="workspace-nav-divider"><span>生活操作系统</span></div>
        {lifeModuleGroups.map((group) => (
          <div className="workspace-nav-section life-nav-section" key={group}>
            <p>{group}</p>
            {lifeModules.filter((module) => module.group === group).map((module) => (
              <button key={module.id} className={isActive(module.path) ? "active" : ""} onClick={() => onNavigate({ path: module.path, icon: "blocks", label: module.title, description: module.description })}>
                <span className="life-nav-glyph" style={{ color: module.accent }}>{module.icon}</span>
                <span>{module.title}</span>
              </button>
            ))}
          </div>
        ))}

        <div className="workspace-nav-section history-links">
          <p>最近使用</p>
          {recordItems.slice(1).map((item) => (
            <button key={item.path} className={isActive(item.path) ? "active" : ""} onClick={() => onNavigate(item)}>
              <span className="nav-dot" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <div className="workspace-storage">
        <div className="storage-icon"><AppIcon name="inbox" className="h-4 w-4" /></div>
        <div>
          <strong>本地数据空间</strong>
          <span>数据仅保存在此浏览器</span>
        </div>
      </div>
    </div>
  );
}

export const Sidebar = memo(function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const mobileOpen = useUIStore((s) => s.mobileSidebarOpen);
  const setMobileOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const setImportModalOpen = useUIStore((s) => s.setImportModalOpen);

  const currentPath = `${location.pathname}${location.search}`;
  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    if (path === "/history") return location.pathname === "/history" && !location.search;
    return currentPath === path || (path !== "/history" && !path.includes("?") && location.pathname.startsWith(path));
  };

  const handleNav = async (item: ToolNavItem) => {
    if (item.tool && !isActive(item.path)) {
      await db.activityLog.add({ tool: item.tool, event: "open", createdAt: new Date() });
    }
    navigate(item.path);
    setMobileOpen(false);
  };

  return (
    <>
      <div className="desktop-navigation">
        <aside className="app-rail" aria-label="应用导航">
          <button className="rail-logo" onClick={() => navigate("/")} aria-label="返回首页">M</button>
          <div className="rail-main">
            <button className={location.pathname === "/" ? "active" : ""} onClick={() => navigate("/")} title="工作台">
              <AppIcon name="home" />
              <span>工作台</span>
            </button>
            <button className={location.pathname === "/profile" ? "active" : ""} onClick={() => navigate("/profile")} title="个人面板">
              <AppIcon name="user" />
              <span>我的</span>
            </button>
            <button className={location.pathname === "/history" ? "active" : ""} onClick={() => navigate("/history")} title="记录">
              <AppIcon name="history" />
              <span>记录</span>
            </button>
            <button className={location.pathname === "/analytics" ? "active" : ""} onClick={() => navigate("/analytics")} title="数据看板">
              <AppIcon name="clock" />
              <span>看板</span>
            </button>
          </div>
          <div className="rail-bottom">
            <button onClick={() => setImportModalOpen(true)} title="导入数据">
              <AppIcon name="import" />
            </button>
            <div className="rail-avatar">我</div>
          </div>
        </aside>
        <WorkspaceNav onNavigate={handleNav} isActive={isActive} />
      </div>

      {mobileOpen && (
        <div className="mobile-sidebar-layer">
          <button className="mobile-sidebar-backdrop" aria-label="关闭菜单" onClick={() => setMobileOpen(false)} />
          <div className="mobile-sidebar-panel">
            <WorkspaceNav onNavigate={handleNav} isActive={isActive} />
          </div>
        </div>
      )}

      <nav className="mobile-bottom-nav" aria-label="移动端导航">
        <button className={location.pathname === "/" ? "active" : ""} onClick={() => navigate("/")}>
          <AppIcon name="home" /><span>概览</span>
        </button>
        <button className={location.pathname === "/profile" ? "active" : ""} onClick={() => navigate("/profile")}>
          <AppIcon name="user" /><span>我的</span>
        </button>
        <button className={location.pathname.startsWith("/growth") ? "active" : ""} onClick={() => handleNav(moduleItems[0])}>
          <AppIcon name="blocks" /><span>成长</span>
        </button>
        <button className={location.pathname === "/rewards" ? "active" : ""} onClick={() => handleNav(moduleItems[1])}>
          <AppIcon name="switch" /><span>奖励</span>
        </button>
        <button onClick={() => setMobileOpen(true)}>
          <AppIcon name="menu" /><span>更多</span>
        </button>
      </nav>
    </>
  );
});
