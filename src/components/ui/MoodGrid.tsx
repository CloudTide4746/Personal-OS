import { MoodSlider } from "./MoodSlider";

interface MoodGridProps {
  anxiety: number;
  sadness: number;
  shame: number;
  anger: number;
  onChange: (field: string, value: number) => void;
}

export function MoodGrid({ anxiety, sadness, shame, anger, onChange }: MoodGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
      <MoodSlider label="焦虑" emoji="😰" highLabel="极度焦虑" value={anxiety} onChange={(v) => onChange("anxiety", v)} />
      <MoodSlider label="悲伤" emoji="😢" highLabel="极度悲伤" value={sadness} onChange={(v) => onChange("sadness", v)} />
      <MoodSlider label="羞愧" emoji="😳" highLabel="极度羞愧" value={shame} onChange={(v) => onChange("shame", v)} />
      <MoodSlider label="愤怒" emoji="😤" highLabel="极度愤怒" value={anger} onChange={(v) => onChange("anger", v)} />
    </div>
  );
}
