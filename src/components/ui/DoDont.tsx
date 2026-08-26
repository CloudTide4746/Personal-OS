interface DoDontProps {
  doText: string;
  dontText: string;
}

export function DoDont({ doText, dontText }: DoDontProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
      <div className="border border-success bg-success-soft rounded-xl p-5">
        <div className="text-sm font-bold text-success mb-2">✅ 可以做</div>
        <div className="text-base text-text leading-relaxed">{doText}</div>
      </div>
      <div className="border border-warn bg-warn-soft rounded-xl p-5">
        <div className="text-sm font-bold text-warn mb-2">❌ 不要做</div>
        <div className="text-base text-text leading-relaxed">{dontText}</div>
      </div>
    </div>
  );
}
