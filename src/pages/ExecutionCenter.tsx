import { ExecutionAvoidance } from "../components/rumination/ExecutionAvoidance";

export default function ExecutionCenter() {
  return (
    <div className="execution-center animate-fade-in">
      <div className="workspace-titlebar">
        <div>
          <p className="workspace-eyebrow">EXECUTION GUARD</p>
          <h1>执行防逃避</h1>
          <p>把优化冲动、重复研究和新项目冲动收进一个可执行的边界里。</p>
        </div>
      </div>
      <ExecutionAvoidance />
    </div>
  );
}
