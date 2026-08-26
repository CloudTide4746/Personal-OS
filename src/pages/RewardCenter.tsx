import { RuminationRewards } from "../components/rumination/RuminationRewards";

export default function RewardCenter() {
  return (
    <div className="reward-center animate-fade-in">
      <div className="workspace-titlebar">
        <div>
          <p className="workspace-eyebrow">PLAY BUDGET</p>
          <h1>游戏奖励</h1>
          <p>每天 30 分钟基础额度，现实产出最多再增加 90 分钟。游戏后置，当天有效。</p>
        </div>
      </div>
      <RuminationRewards />
    </div>
  );
}
