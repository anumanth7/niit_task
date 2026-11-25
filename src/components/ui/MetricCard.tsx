import React from 'react';
import { clsx } from 'clsx';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  badge?: { text: string; variant: 'success' | 'warning' | 'danger' | 'info' };
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  className,
}) => {
  return (
    <div
      className={clsx(
        'bg-white rounded-lg border border-slate-200/80 p-4 shadow-sm hover:border-slate-300 transition-colors',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{title}</p>
        {Icon && (
          <div className="p-1.5 bg-slate-50 rounded text-slate-600 border border-slate-100">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="mt-2 flex items-baseline justify-between">
        <p className="text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
        {badge && (
          <span
            className={clsx(
              'text-xs font-medium px-2 py-0.5 rounded-full border',
              badge.variant === 'success' && 'bg-emerald-50 text-emerald-700 border-emerald-200',
              badge.variant === 'warning' && 'bg-amber-50 text-amber-700 border-amber-200',
              badge.variant === 'danger' && 'bg-rose-50 text-rose-700 border-rose-200',
              badge.variant === 'info' && 'bg-blue-50 text-blue-700 border-blue-200'
            )}
          >
            {badge.text}
          </span>
        )}
      </div>
      {subtitle && <p className="mt-1 text-xs text-slate-500 truncate">{subtitle}</p>}
    </div>
  );
};
