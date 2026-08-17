const COLORS = [
  "bg-violet-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-sky-600",
  "bg-rose-600",
  "bg-fuchsia-600",
  "bg-teal-600",
  "bg-orange-600",
];

function colorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return COLORS[hash % COLORS.length];
}

export function PlayerAvatar({
  name,
  size = "md",
  dimmed = false,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  dimmed?: boolean;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const sizeClasses = {
    sm: "h-8 w-8 text-xs",
    md: "h-11 w-11 text-sm",
    lg: "h-16 w-16 text-lg",
  }[size];

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${sizeClasses} ${colorFor(
        name
      )} ${dimmed ? "opacity-35 grayscale" : ""}`}
    >
      {initials || "?"}
    </div>
  );
}
