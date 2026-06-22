interface SliderProps {
  label: string;
  value: string;
  percent: number;
  minText: string;
  midText: string;
  maxText: string;
}

export function Slider({ label, value, percent, minText, midText, maxText }: SliderProps) {
  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="rounded-lg border border-adc-border bg-white px-2.5 py-1 text-xs font-medium text-slate-700">{value}</span>
      </div>
      <div className="relative h-5">
        <div className="absolute left-0 top-2 h-1 w-full rounded-full bg-slate-100" />
        <div className="absolute left-0 top-2 h-1 rounded-full bg-adc-primary" style={{ width: `${percent}%` }} />
        <div
          className="absolute top-1 h-3 w-3 rounded-full border-2 border-white bg-adc-primary shadow-sm"
          style={{ left: `calc(${percent}% - 6px)` }}
        />
      </div>
      <div className="flex justify-between text-xs text-adc-muted">
        <span>{minText}</span>
        <span>{midText}</span>
        <span>{maxText}</span>
      </div>
    </div>
  );
}
