import { NavLink, Outlet } from "react-router-dom";
import { AppIcon, type AppIconName } from "../components/ui/AppIcon";

const growthTools: { path: string; label: string; description: string; icon: AppIconName }[] = [
  { path: "/growth/cbt", label: "每日 CBT", description: "整理想法与情绪", icon: "leaf" },
  { path: "/growth/game-to-study", label: "游戏后切换", description: "平稳回到学习", icon: "switch" },
  { path: "/growth/hard-start", label: "难事启动", description: "把阻力变成小实验", icon: "blocks" },
  { path: "/growth/focus-recovery", label: "专注恢复", description: "释放认知负荷", icon: "focus" },
];

export default function GrowthWorkbench() {
  return (
    <div className="growth-workbench animate-fade-in">
      <div className="workspace-titlebar growth-titlebar">
        <div>
          <p className="workspace-eyebrow">GROWTH WORKBENCH</p>
          <h1>成长工作台</h1>
          <p>先判断当前卡点，再进入一条最合适的短流程。</p>
        </div>
      </div>

      <nav className="growth-tool-tabs" aria-label="成长工具">
        {growthTools.map((tool) => (
          <NavLink key={tool.path} to={tool.path} className={({ isActive }) => isActive ? "active" : ""}>
            <span className="growth-tab-icon"><AppIcon name={tool.icon} /></span>
            <span><strong>{tool.label}</strong><small>{tool.description}</small></span>
          </NavLink>
        ))}
      </nav>

      <div className="growth-tool-content">
        <Outlet />
      </div>
    </div>
  );
}
