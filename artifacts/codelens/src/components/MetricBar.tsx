import { motion } from "framer-motion";

interface MetricBarProps {
  label: string;
  value: number;
  delay?: number;
}

export function MetricBar({ label, value, delay = 0 }: MetricBarProps) {
  const getColor = (s: number) => {
    if (s >= 80) return "bg-green-500";
    if (s >= 50) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-muted-foreground">{label}</span>
        <span className="font-mono font-medium">{value}</span>
      </div>
      <div className="h-2 w-full bg-muted/30 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${getColor(value)}`}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1, delay, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
