import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import Dashboard from "./pages/Dashboard";
import CbtDaily from "./pages/CbtDaily";
import GameToStudy from "./pages/GameToStudy";
import HardStart from "./pages/HardStart";
import FocusRecovery from "./pages/FocusRecovery";
import History from "./pages/History";
import RuminationInterceptor from "./pages/RuminationInterceptor";
import GrowthWorkbench from "./pages/GrowthWorkbench";
import RewardCenter from "./pages/RewardCenter";
import ExecutionCenter from "./pages/ExecutionCenter";
import AnalyticsDashboard from "./pages/AnalyticsDashboard";
import EffortSystem from "./pages/EffortSystem";
import PersonalPanel from "./pages/PersonalPanel";
const LifeModulePage = lazy(() => import("./pages/LifeModulePage"));

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/growth" element={<GrowthWorkbench />}>
            <Route index element={<Navigate to="/growth/cbt" replace />} />
            <Route path="cbt" element={<CbtDaily />} />
            <Route path="game-to-study" element={<GameToStudy />} />
            <Route path="hard-start" element={<HardStart />} />
            <Route path="focus-recovery" element={<FocusRecovery />} />
          </Route>
          <Route path="/cbt" element={<Navigate to="/growth/cbt" replace />} />
          <Route path="/game-to-study" element={<Navigate to="/growth/game-to-study" replace />} />
          <Route path="/hard-start" element={<Navigate to="/growth/hard-start" replace />} />
          <Route path="/focus-recovery" element={<Navigate to="/growth/focus-recovery" replace />} />
          <Route path="/rewards" element={<RewardCenter />} />
          <Route path="/rumination" element={<RuminationInterceptor />} />
          <Route path="/execution" element={<ExecutionCenter />} />
          <Route path="/effort" element={<EffortSystem />} />
          <Route path="/history" element={<History />} />
          <Route path="/analytics" element={<AnalyticsDashboard />} />
          <Route path="/profile" element={<PersonalPanel />} />
          <Route path="/life/:moduleId" element={<Suspense fallback={<div className="life-loading">正在打开生活模块…</div>}><LifeModulePage /></Suspense>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
