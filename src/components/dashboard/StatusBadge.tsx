import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: 'online' | 'offline' | 'processing';
}

const statusConfig = {
  online: { label: 'ONLINE', className: 'bg-success/20 text-success border-success/30' },
  offline: { label: 'OFFLINE', className: 'bg-alert/20 text-alert border-alert/30' },
  processing: { label: 'PROCESSING', className: 'bg-warning/20 text-warning border-warning/30' },
};

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  const config = statusConfig[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider", config.className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", {
        'bg-success animate-pulse': status === 'online',
        'bg-alert': status === 'offline',
        'bg-warning animate-pulse': status === 'processing',
      })} />
      {config.label}
    </span>
  );
};
