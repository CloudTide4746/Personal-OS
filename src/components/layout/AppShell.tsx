import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { Toast } from "../ui/Toast";
import { DataImportModal } from "./DataImportModal";
import { useUIStore } from "../../stores/uiStore";
import { ExecutionAlarm } from "./ExecutionAlarm";

export function AppShell() {
  const toastMessage = useUIStore((s) => s.toastMessage);
  const toastVisible = useUIStore((s) => s.toastVisible);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-content-column">
        <Header />
        <main className="app-main">
          <div className="app-main-inner">
            <Outlet />
          </div>
        </main>
      </div>
      <Toast message={toastMessage} visible={toastVisible} />
      <DataImportModal />
      <ExecutionAlarm />
    </div>
  );
}
