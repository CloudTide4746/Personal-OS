import { db } from "../../lib/db";
import {
  POINT_REASON_LABELS,
  REDEEM_ITEMS,
  dateKeyOf,
  entertainmentUnlocked,
  gameRedeemedToday,
  newId,
  pointBalance,
  type DayMetrics,
} from "../../lib/effort";
import type { EffortDayPlan, EffortPointEntry, EffortRedemption, RedeemItem } from "../../types/effort";

interface Props {
  points: EffortPointEntry[];
  redemptions: EffortRedemption[];
  metrics: DayMetrics;
  plan: EffortDayPlan | undefined;
}

export function EffortRewards({ points, redemptions, metrics, plan }: Props) {
  const balance = pointBalance(points);
  const dateKey = dateKeyOf();
  const unlocked = entertainmentUnlocked(plan, metrics);
  const gameUsed = gameRedeemedToday(redemptions, dateKey);

  const redeem = async (item: RedeemItem, cost: number, isGame: boolean) => {
    if (balance < cost) return;
    if (isGame && (!unlocked || gameUsed || metrics.maintenanceOverCap)) return;
    const id = newId();
    await db.effortRedemptions.add({ legacyId: id, dateKey, createdAt: new Date(), item, cost });
    await db.effortPoints.add({
      legacyId: newId(),
      dateKey,
      createdAt: new Date(),
      amount: -cost,
      kind: "spend",
      reason: "redeem",
      sourceId: `redeem-${id}`,
      note: REDEEM_ITEMS.find((r) => r.item === item)?.label ?? item,
    });
  };

  return (
    <>
      <section className="effort-panel">
        <div className="effort-panel-heading">
          <div>
            <span>积分</span>
            <h2>当前余额 {balance}</h2>
          </div>
          <small>按有效行动发放，不按情绪或计时发放</small>
        </div>

        <ul className="effort-reward-rules">
          <li>60 分钟主线有效投入 · 1 积分</li>
          <li>完成一个主线任务 · 2 积分</li>
          <li>连续 7 天完成最低任务 · 额外 5 积分</li>
          <li>一次明确现实社交行动 · 2 积分</li>
          <li>完成一次训练 · 2 积分</li>
          <li className="warn">系统维护不产生积分；每天维护超过 20 分钟后当天不再增加任何积分</li>
        </ul>

        {!unlocked && (
          <p className="effort-banner warn">
            今日最低主线未完成，游戏奖励显示为「未解锁」。先完成最低主线任务。
          </p>
        )}
        {gameUsed && <p className="effort-hint warn">今日游戏奖励已兑换过一次。</p>}

        <div className="effort-redeem-grid">
          {REDEEM_ITEMS.map((r) => {
            const blocked =
              balance < r.cost || (r.isGame && (!unlocked || gameUsed || metrics.maintenanceOverCap));
            return (
              <button
                key={r.item}
                className="effort-redeem"
                disabled={blocked}
                onClick={() => redeem(r.item, r.cost, r.isGame)}
              >
                <strong>{r.label}</strong>
                <span>{r.cost} 积分</span>
                {r.isGame && !unlocked && <small>未解锁</small>}
              </button>
            );
          })}
        </div>
        <p className="effort-hint">未使用积分会保留，不会清零。</p>
      </section>

      <section className="effort-panel">
        <div className="effort-panel-heading">
          <div>
            <span>流水</span>
            <h2>积分记录</h2>
          </div>
        </div>
        {points.length === 0 ? (
          <p className="effort-hint">还没有积分记录。</p>
        ) : (
          <ul className="effort-ledger">
            {points.slice(0, 40).map((entry) => (
              <li key={entry.id}>
                <span>{entry.dateKey}</span>
                <strong className={entry.amount > 0 ? "earn" : "spend"}>
                  {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                </strong>
                <span>{POINT_REASON_LABELS[entry.reason] ?? entry.reason}</span>
                <small>{entry.note}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
