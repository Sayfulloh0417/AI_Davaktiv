import React from 'react';
import { Lang } from '../types';

interface TrendPoint {
  day_uz: string;
  day_ru: string;
  day_en: string;
  on_time: number;
  late: number;
  absent: number;
}

interface AttendanceChartProps {
  data: TrendPoint[];
  lang: Lang;
  labels: {
    onTime: string;
    late: string;
    absent: string;
  };
}

export const AttendanceChart: React.FC<AttendanceChartProps> = ({
  data,
  lang,
  labels,
}) => {
  const maxTotal = Math.max(
    1,
    ...data.map((d) => d.on_time + d.late + d.absent)
  );

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center justify-end gap-5 text-xs text-[#718096] dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#00C995]" />
          {labels.onTime}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#F59E0B]" />
          {labels.late}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-slate-300 dark:bg-[#16334A]" />
          {labels.absent}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-4 items-end h-52 pt-4 pb-2 border-b border-slate-200/80 dark:border-[#16334A]">
        {data.map((point, i) => {
          const dayLabel =
            lang === 'ru' ? point.day_ru : lang === 'en' ? point.day_en : point.day_uz;
          const onTimeH = (point.on_time / maxTotal) * 150;
          const lateH = (point.late / maxTotal) * 150;
          const absentH = (point.absent / maxTotal) * 150;

          return (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className="font-mono text-[11px] text-[#718096] dark:text-slate-400 tabular-nums">
                {point.on_time}/{point.on_time + point.late + point.absent}
              </div>
              <div className="flex w-10 flex-col-reverse overflow-hidden rounded-t-lg bg-[#F3F7FC] dark:bg-[#061522]">
                <div
                  style={{ height: `${onTimeH}px` }}
                  className="w-full bg-[#00C995] transition-all duration-300"
                  title={`${labels.onTime}: ${point.on_time}`}
                />
                <div
                  style={{ height: `${lateH}px` }}
                  className="w-full bg-[#F59E0B] transition-all duration-300"
                  title={`${labels.late}: ${point.late}`}
                />
                <div
                  style={{ height: `${absentH}px` }}
                  className="w-full bg-slate-300 dark:bg-[#16334A] transition-all duration-300"
                  title={`${labels.absent}: ${point.absent}`}
                />
              </div>
              <span className="text-xs font-medium text-[#101D2D] dark:text-slate-300">
                {dayLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
