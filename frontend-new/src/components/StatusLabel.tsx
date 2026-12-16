import React from 'react';
import { CheckCircle2, Clock, LogOut, UserX, HelpCircle } from 'lucide-react';
import { DayStatus } from '../types';

interface StatusLabelProps {
  status: DayStatus | 'unknown';
  label: string;
}

export const StatusLabel: React.FC<StatusLabelProps> = ({ status, label }) => {
  switch (status) {
    case 'on_time':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10B981] whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      );
    case 'late':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F59E0B] whitespace-nowrap">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      );
    case 'early_leave':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3B82F6] whitespace-nowrap">
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      );
    case 'unknown':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F43F5E] whitespace-nowrap">
          <HelpCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      );
    case 'absent':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#718096] dark:text-slate-400 whitespace-nowrap">
          <UserX className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      );
  }
};
