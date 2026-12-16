import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
} from 'lucide-react';
import { Employee, Lang, TodayEmployeeRow } from '../types';
import { useT } from '../i18n';
import { BiometricAvatar } from './BiometricAvatar';
import { StatusLabel } from './StatusLabel';

interface EmployeeTableProps {
  lang: Lang;
  rows: TodayEmployeeRow[];
  externalSearch?: string;
  statusFilter: 'all' | 'on_time' | 'late' | 'absent' | 'unknown';
  onChangeStatusFilter: (f: 'all' | 'on_time' | 'late' | 'absent' | 'unknown') => void;
  onInspectRow?: (row: TodayEmployeeRow) => void;
  onEditEmployee?: (emp: Employee) => void;
}

export const EmployeeTable: React.FC<EmployeeTableProps> = ({
  lang,
  rows,
  externalSearch = '',
  statusFilter,
  onChangeStatusFilter,
  onInspectRow,
  onEditEmployee,
}) => {
  const t = useT(lang);
  const [localSearch, setLocalSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'name' | 'arrival' | 'status'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const departments = useMemo(() => {
    const set = new Set(rows.map((r) => r.employee.department));
    return ['all', ...Array.from(set)];
  }, [rows]);

  const query = (localSearch || externalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    const list = rows.filter((row) => {
      if (deptFilter !== 'all' && row.employee.department !== deptFilter) {
        return false;
      }
      if (statusFilter !== 'all' && statusFilter !== 'unknown') {
        if (row.day_status !== statusFilter) return false;
      }
      if (query) {
        return (
          row.employee.full_name.toLowerCase().includes(query) ||
          row.employee.position.toLowerCase().includes(query) ||
          row.employee.department.toLowerCase().includes(query) ||
          row.employee.employee_id_number.toLowerCase().includes(query)
        );
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') {
        cmp = a.employee.full_name.localeCompare(b.employee.full_name);
      } else if (sortBy === 'arrival') {
        const ta = a.first_in?.timestamp ?? '9999';
        const tb = b.first_in?.timestamp ?? '9999';
        cmp = ta.localeCompare(tb);
      } else {
        cmp = a.day_status.localeCompare(b.day_status);
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [rows, deptFilter, statusFilter, query, sortBy, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (col: 'name' | 'arrival' | 'status') => {
    if (sortBy === col) setSortAsc((s) => !s);
    else {
      setSortBy(col);
      setSortAsc(true);
    }
  };

  const formatTime = (iso?: string | null) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl shadow-[0_4px_24px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78 overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-200/80 p-5 dark:border-[#16334A] lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
            {t('section_today_journal')}
          </h3>
          <p className="mt-0.5 font-mono text-xs text-[#718096] dark:text-slate-400 tabular-nums">
            {filtered.length} / {rows.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-200 bg-[#F3F7FC] p-0.5 dark:border-[#16334A] dark:bg-[#061522] overflow-x-auto">
            {(['all', 'on_time', 'late', 'absent'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  onChangeStatusFilter(st);
                  setPage(1);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-[#081B2A] text-white dark:bg-[#00C995] dark:text-[#061522]'
                    : 'text-[#718096] hover:text-[#101D2D] dark:hover:text-white'
                }`}
              >
                {t(`filter_${st}`)}
              </button>
            ))}
          </div>

          <select
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-[#F3F7FC] px-2.5 py-1.5 text-xs text-[#101D2D] focus:border-[#00C995] focus:outline-none dark:border-[#16334A] dark:bg-[#061522] dark:text-white"
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d === 'all' ? t('filter_all') : d}
              </option>
            ))}
          </select>

          <div className="relative min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#718096]" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('search_placeholder')}
              className="w-full rounded-xl border border-slate-200 bg-[#F3F7FC] py-1.5 pl-8 pr-3 text-xs text-[#101D2D] focus:border-[#00C995] focus:bg-white focus:outline-none dark:border-[#16334A] dark:bg-[#061522] dark:text-white"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/80 bg-[#F3F7FC]/70 text-xs font-medium text-[#718096] dark:border-[#16334A] dark:bg-[#081B2A]/60 dark:text-slate-400">
              <th className="py-3 pl-5 pr-3">
                <button
                  type="button"
                  onClick={() => toggleSort('name')}
                  className="inline-flex items-center gap-1 hover:text-[#101D2D] dark:hover:text-white"
                >
                  <span>{t('col_employee')}</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-3">{t('col_position')}</th>
              <th className="px-3 py-3">{t('emp_department')}</th>
              <th className="px-3 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('arrival')}
                  className="inline-flex items-center gap-1 hover:text-[#101D2D] dark:hover:text-white"
                >
                  <span>{t('col_first_in')}</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-3">{t('col_last_out')}</th>
              <th className="px-3 py-3 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('status')}
                  className="inline-flex items-center gap-1 hover:text-[#101D2D] dark:hover:text-white"
                >
                  <span>{t('col_status')}</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 pl-3 pr-5 text-right">{t('col_actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#16334A]/60 text-xs">
            {paged.map((row) => (
              <tr
                key={row.employee.id}
                onClick={() => onInspectRow?.(row)}
                className="cursor-pointer hover:bg-[#F3F7FC]/80 dark:hover:bg-[#081B2A]/50 transition-colors"
              >
                <td className="py-3 pl-5 pr-3">
                  <div className="flex items-center gap-3">
                    <BiometricAvatar
                      name={row.employee.full_name}
                      photoUrl={row.employee.photo_path}
                      seed={row.employee.avatar_seed}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#101D2D] dark:text-white">
                        {row.employee.full_name}
                      </p>
                      <p className="font-mono text-[11px] text-[#718096] dark:text-slate-400">
                        {row.employee.employee_id_number}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-[#101D2D] dark:text-slate-200">
                  {row.employee.position}
                </td>
                <td className="px-3 py-3 text-[#718096] dark:text-slate-400">
                  {row.employee.department}
                </td>
                <td className="px-3 py-3 font-mono font-medium text-[#101D2D] dark:text-slate-200 tabular-nums">
                  {formatTime(row.first_in?.timestamp)}
                </td>
                <td className="px-3 py-3 font-mono text-[#718096] dark:text-slate-400 tabular-nums">
                  {formatTime(row.last_out?.timestamp)}
                </td>
                <td className="px-3 py-3 text-right">
                  <div className="inline-flex justify-end">
                    <StatusLabel
                      status={row.day_status}
                      label={t(`status_${row.day_status}`)}
                    />
                  </div>
                </td>
                <td className="py-3 pl-3 pr-5 text-right">
                  <div className="inline-flex items-center gap-1">
                    {row.first_in && onInspectRow && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectRow(row);
                        }}
                        className="rounded-lg p-1.5 text-[#718096] hover:bg-[#00C995]/10 hover:text-[#00C995]"
                        aria-label={t('unknown_inspect')}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {onEditEmployee && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditEmployee(row.employee);
                        }}
                        className="rounded-lg p-1.5 text-[#718096] hover:bg-slate-100 hover:text-[#101D2D] dark:hover:bg-[#061522] dark:hover:text-white"
                        aria-label={t('emp_edit')}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {paged.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-xs text-[#718096]">
                  {t('att_empty')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between border-t border-slate-200/80 px-5 py-3 text-xs text-[#718096] dark:border-[#16334A] dark:text-slate-400">
        <span className="font-mono tabular-nums">
          {safePage} / {totalPages}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#101D2D] disabled:opacity-40 dark:border-[#16334A] dark:bg-[#061522] dark:text-white"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#101D2D] disabled:opacity-40 dark:border-[#16334A] dark:bg-[#061522] dark:text-white"
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
