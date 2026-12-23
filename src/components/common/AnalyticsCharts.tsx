import { formatINR } from '../../lib/helpers';

export interface BarDatum {
  label: string;
  value: number;
  sublabel?: string;
}

interface HorizontalBarChartProps {
  title: string;
  subtitle?: string;
  data: BarDatum[];
  formatValue?: (val: number) => string;
}

export function HorizontalBarChart({
  title,
  subtitle,
  data,
  formatValue = (v) => v.toLocaleString('en-IN'),
}: HorizontalBarChartProps) {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5 sm:p-6">
      <h3 className="font-display text-lg font-semibold text-[#1F2937] dark:text-white">
        {title}
      </h3>
      {subtitle && (
        <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1">{subtitle}</p>
      )}
      {data.length === 0 ? (
        <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-6">No data available yet.</p>
      ) : (
        <div className="mt-5 space-y-3.5">
          {data.map((item) => {
            const pct = Math.max(0, Math.min(100, (item.value / maxVal) * 100));
            return (
              <div key={item.label}>
                <div className="flex items-baseline justify-between gap-3 text-xs mb-1.5">
                  <span className="font-medium text-[#1F2937] dark:text-gray-100 truncate">
                    {item.label}
                  </span>
                  <span className="text-[#6B7280] dark:text-gray-400 tabular-nums shrink-0">
                    {formatValue(item.value)}
                    {item.sublabel ? ` · ${item.sublabel}` : ''}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#F3F4F6] dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#7C3AED] dark:bg-[#8B5CF6] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface VerticalColumnChartProps {
  title: string;
  subtitle?: string;
  data: BarDatum[];
  currency?: boolean;
}

export function VerticalColumnChart({
  title,
  subtitle,
  data,
  currency = false,
}: VerticalColumnChartProps) {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5 sm:p-6">
      <h3 className="font-display text-lg font-semibold text-[#1F2937] dark:text-white">
        {title}
      </h3>
      {subtitle && (
        <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1">{subtitle}</p>
      )}
      {data.length === 0 ? (
        <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-6">No data available yet.</p>
      ) : (
        <div className="mt-6 h-48 flex items-end gap-2 sm:gap-4 pt-4 border-b border-gray-200 dark:border-white/10">
          {data.map((item) => {
            const pct = Math.max(4, Math.min(100, (item.value / maxVal) * 100));
            return (
              <div
                key={item.label}
                className="flex-1 h-full flex flex-col items-center justify-end gap-2 min-w-0"
              >
                <span className="text-[10px] sm:text-xs font-medium text-[#6B7280] dark:text-gray-400 tabular-nums truncate max-w-full">
                  {currency ? formatINR(item.value) : item.value}
                </span>
                <div
                  className="w-full max-w-[44px] rounded-t-md bg-[#7C3AED] dark:bg-[#8B5CF6] transition-all duration-300"
                  style={{ height: `${item.value === 0 ? 4 : pct * 0.78}%` }}
                  title={`${item.label}: ${currency ? formatINR(item.value) : item.value}`}
                />
                <span className="text-[11px] text-[#6B7280] dark:text-gray-400 pb-2 truncate max-w-full">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
