type SparklineTone = "blue" | "green" | "orange" | "purple" | "slate";

interface SparklineProps {
  values: number[];
  type?: "line" | "bar";
  tone?: SparklineTone;
  height?: number;
}

const colors: Record<SparklineTone, string> = {
  blue: "#1677FF",
  green: "#16A34A",
  orange: "#F59E0B",
  purple: "#7C3AED",
  slate: "#64748B",
};

function getPoints(values: number[], width: number, height: number) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  return values
    .map((value, index) => {
      const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
      const y = height - ((value - min) / range) * (height - 8) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function Sparkline({ values, type = "line", tone = "blue", height = 48 }: SparklineProps) {
  const width = 128;
  const color = colors[tone];
  const points = getPoints(values, width, height);

  if (type === "bar") {
    const max = Math.max(...values) || 1;
    const gap = 5;
    const barWidth = (width - gap * (values.length - 1)) / values.length;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" aria-hidden="true">
        {values.map((value, index) => {
          const barHeight = Math.max(4, (value / max) * (height - 6));
          return (
            <rect
              key={`${value}-${index}`}
              x={index * (barWidth + gap)}
              y={height - barHeight}
              width={barWidth}
              height={barHeight}
              rx="2"
              fill={color}
              opacity={index % 3 === 0 ? 1 : 0.55}
            />
          );
        })}
      </svg>
    );
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" aria-hidden="true">
      <polygon points={`0,${height} ${points} ${width},${height}`} fill={color} opacity="0.08" />
      <polyline points={points} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
