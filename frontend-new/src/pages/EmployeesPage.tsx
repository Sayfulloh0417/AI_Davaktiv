import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  LayoutGrid,
  List,
  Clock,
  Phone,
  Eye,
  X,
} from 'lucide-react';
import { Employee, Lang } from '../types';
import { useT } from '../i18n';
import { BiometricAvatar } from '../components/BiometricAvatar';

interface EmployeesPageProps {
  lang: Lang;
  employees: Employee[];
  globalSearch?: string;
  onAdd: () => void;
  onEdit: (emp: Employee) => void;
  onDelete: (id: number) => void;
}

const CARD_CLASS =
  'rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl shadow-[0_4px_24px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78';

export const EmployeesPage: React.FC<EmployeesPageProps> = ({
  lang,
  employees,
  globalSearch = '',
  onAdd,
  onEdit,
  onDelete,
}) => {
  const t = useT(lang);
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [bioFilter, setBioFilter] = useState<'all' | 'ready' | 'needed'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [detailEmployee, setDetailEmployee] = useState<Employee | null>(null);

  const departments = useMemo(() => {
    const set = new Set(employees.map((e) => e.department));
    return ['all', ...Array.from(set)];
  }, [employees]);

  const effectiveSearch = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return employees.filter((e) => {
      if (deptFilter !== 'all' && e.department !== deptFilter) return false;
      if (bioFilter === 'ready' && e.face_update_required) return false;
      if (bioFilter === 'needed' && !e.face_update_required) return false;
      if (effectiveSearch) {
        return (
          e.full_name.toLowerCase().includes(effectiveSearch) ||
          e.employee_id_number.toLowerCase().includes(effectiveSearch) ||
          e.position.toLowerCase().includes(effectiveSearch) ||
          e.department.toLowerCase().includes(effectiveSearch)
        );
      }
      return true;
    });
  }, [employees, deptFilter, bioFilter, effectiveSearch]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#101D2D] dark:text-white">
            {t('emp_title')}
          </h1>
          <p className="mt-0.5 font-mono text-xs text-[#718096] dark:text-slate-400 tabular-nums">
            {filtered.length} / {employees.length} {t('kpi_active_suffix')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5 dark:border-[#16334A] dark:bg-[#0B1D2E]">
            <button
              type="button"
              onClick={() => setView('grid')}
              className={`rounded-lg p-1.5 transition-colors ${
                view === 'grid'
                  ? 'bg-[#081B2A] text-[#00F0B5] dark:bg-[#00C995] dark:text-[#061522]'
                  : 'text-[#718096] hover:text-[#101D2D] dark:hover:text-white'
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView('table')}
              className={`rounded-lg p-1.5 transition-colors ${
                view === 'table'
                  ? 'bg-[#081B2A] text-[#00F0B5] dark:bg-[#00C995] dark:text-[#061522]'
                  : 'text-[#718096] hover:text-[#101D2D] dark:hover:text-white'
              }`}
              aria-label="Table view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00C995] to-[#00BFA6] px-4 py-2 text-xs font-semibold text-[#061522] shadow-[0_6px_20px_rgba(0,201,149,0.28)] hover:brightness-110 transition-all whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {t('emp_add')}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className={`flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between ${CARD_CLASS}`}>
        <div className="flex flex-wrap items-center gap-1.5">
          {departments.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDeptFilter(d)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                deptFilter === d
                  ? 'bg-[#081B2A] text-white dark:bg-[#00C995] dark:text-[#061522]'
                  : 'text-[#718096] hover:bg-[#F3F7FC] hover:text-[#101D2D] dark:hover:bg-[#081B2A] dark:hover:text-white'
              }`}
            >
              {d === 'all' ? t('filter_all') : d}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={bioFilter}
            onChange={(e) => setBioFilter(e.target.value as 'all' | 'ready' | 'needed')}
            className="rounded-xl border border-slate-200 bg-[#F3F7FC] px-3 py-1.5 text-xs text-[#101D2D] focus:border-[#00C995] focus:outline-none dark:border-[#16334A] dark:bg-[#061522] dark:text-white"
          >
            <option value="all">{t('filter_all')}</option>
            <option value="ready">{t('emp_face_ok')}</option>
            <option value="needed">{t('emp_face_needed')}</option>
          </select>

          <div className="relative min-w-[230px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#718096]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('search_placeholder')}
              className="w-full rounded-xl border border-slate-200 bg-[#F3F7FC] py-1.5 pl-8 pr-3 text-xs text-[#101D2D] focus:border-[#00C995] focus:bg-white focus:outline-none dark:border-[#16334A] dark:bg-[#061522] dark:text-white"
            />
          </div>
        </div>
      </div>

      {view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((emp) => {
            const qualityPct = Math.round(emp.quality_score * 100);
            return (
              <div
                key={emp.id}
                className={`flex flex-col justify-between p-5 hover:border-[#00C995]/50 hover:shadow-[0_12px_32px_-8px_rgba(0,201,149,0.16)] transition-all ${CARD_CLASS}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <BiometricAvatar
                        name={emp.full_name}
                        photoUrl={emp.photo_path}
                        seed={emp.avatar_seed}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-sm font-semibold text-[#101D2D] dark:text-white">
                          {emp.full_name}
                        </h3>
                        <p className="truncate text-xs text-[#718096] dark:text-slate-300">
                          {emp.position}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] font-medium text-[#00BFA6] dark:text-[#00F0B5]">
                          {emp.employee_id_number} · {emp.department}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-xs dark:border-[#16334A]">
                    <div className="flex items-center justify-between text-[#101D2D] dark:text-slate-200">
                      <span className="inline-flex items-center gap-1.5 text-[#718096] dark:text-slate-400">
                        <Clock className="h-3.5 w-3.5 text-[#00C995]" />
                        {t('emp_schedule')}
                      </span>
                      <span className="font-mono tabular-nums">
                        {emp.expected_arrival_time} – {emp.expected_departure_time}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[#101D2D] dark:text-slate-200">
                      <span className="inline-flex items-center gap-1.5 text-[#718096] dark:text-slate-400">
                        <Phone className="h-3.5 w-3.5 text-[#00C995]" />
                        {t('emp_phone')}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums">{emp.phone}</span>
                    </div>

                    <div className="pt-1">
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="text-[#718096] dark:text-slate-400">
                          {t('emp_quality')} ({emp.embeddings_count} {t('emp_embeddings')})
                        </span>
                        <span className="font-mono font-semibold text-[#101D2D] dark:text-[#00F0B5] tabular-nums">
                          {qualityPct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#061522]">
                        <div
                          className={`h-full rounded-full ${
                            emp.face_update_required ? 'bg-[#F59E0B]' : 'bg-[#00C995]'
                          }`}
                          style={{ width: `${qualityPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-[#16334A]">
                  {emp.face_update_required ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F59E0B]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {t('emp_face_needed')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10B981]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t('emp_face_ok')}
                    </span>
                  )}

                  {confirmDeleteId === emp.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(emp.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-lg bg-[#F43F5E] px-2.5 py-1 text-xs font-medium text-white whitespace-nowrap"
                      >
                        {t('emp_delete')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-[#718096] dark:border-[#16334A] whitespace-nowrap"
                      >
                        {t('emp_cancel')}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailEmployee(emp)}
                        className="rounded-lg p-1.5 text-[#718096] hover:bg-[#00C995]/10 hover:text-[#00C995]"
                        aria-label={t('emp_details')}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(emp)}
                        className="rounded-lg p-1.5 text-[#718096] hover:bg-slate-100 hover:text-[#101D2D] dark:hover:bg-[#061522] dark:hover:text-white"
                        aria-label={t('emp_edit')}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(emp.id)}
                        className="rounded-lg p-1.5 text-[#718096] hover:bg-rose-50 hover:text-[#F43F5E] dark:hover:bg-rose-950/30"
                        aria-label={t('emp_delete')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={`${CARD_CLASS} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-[#F3F7FC]/70 text-xs font-medium text-[#718096] dark:border-[#16334A] dark:bg-[#081B2A]/60 dark:text-slate-400">
                  <th className="py-3.5 pl-5 pr-3">{t('col_employee')}</th>
                  <th className="px-3 py-3.5">{t('emp_department')}</th>
                  <th className="px-3 py-3.5">{t('emp_schedule')}</th>
                  <th className="px-3 py-3.5">{t('emp_quality')}</th>
                  <th className="px-3 py-3.5">{t('col_status')}</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">{t('col_actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#16334A]/60 text-xs">
                {filtered.map((emp) => (
                  <tr
                    key={emp.id}
                    onClick={() => setDetailEmployee(emp)}
                    className="cursor-pointer hover:bg-[#F3F7FC]/80 dark:hover:bg-[#081B2A]/50 transition-colors"
                  >
                    <td className="py-3 pl-5 pr-3">
                      <div className="flex items-center gap-3">
                        <BiometricAvatar
                          name={emp.full_name}
                          photoUrl={emp.photo_path}
                          seed={emp.avatar_seed}
                          size="sm"
                        />
                        <div>
                          <p className="font-semibold text-[#101D2D] dark:text-white">
                            {emp.full_name}
                          </p>
                          <p className="text-[11px] text-[#718096]">
                            {emp.position} ·{' '}
                            <span className="font-mono">{emp.employee_id_number}</span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[#101D2D] dark:text-slate-200">
                      {emp.department}
                    </td>
                    <td className="px-3 py-3 font-mono text-[#718096] dark:text-slate-300 tabular-nums">
                      {emp.expected_arrival_time} – {emp.expected_departure_time}
                    </td>
                    <td className="px-3 py-3 font-mono font-semibold text-[#00C995] tabular-nums">
                      {Math.round(emp.quality_score * 100)}%
                    </td>
                    <td className="px-3 py-3">
                      {emp.face_update_required ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#F59E0B]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {t('emp_face_needed')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#10B981]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t('emp_face_ok')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(emp);
                          }}
                          className="rounded-lg p-1.5 text-[#718096] hover:bg-slate-100 hover:text-[#101D2D] dark:hover:bg-[#061522] dark:hover:text-white"
                          aria-label={t('emp_edit')}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(emp.id);
                          }}
                          className="rounded-lg p-1.5 text-[#718096] hover:bg-rose-50 hover:text-[#F43F5E] dark:hover:bg-rose-950/30"
                          aria-label={t('emp_delete')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Employee Profile Details Modal */}
      {detailEmployee && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061522]/70 p-4 backdrop-blur-xs"
          onClick={() => setDetailEmployee(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#16334A] dark:bg-[#081B2A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-[#16334A]">
              <div className="flex items-center gap-3.5">
                <BiometricAvatar
                  name={detailEmployee.full_name}
                  photoUrl={detailEmployee.photo_path}
                  seed={detailEmployee.avatar_seed}
                  size="lg"
                  showLandmarks
                />
                <div>
                  <h3 className="font-display text-base font-bold text-[#101D2D] dark:text-white">
                    {detailEmployee.full_name}
                  </h3>
                  <p className="text-xs text-[#718096] dark:text-slate-400">
                    {detailEmployee.position} · {detailEmployee.department}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-[#00C995]">
                    {detailEmployee.employee_id_number}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailEmployee(null)}
                className="rounded-lg p-1.5 text-[#718096] hover:bg-slate-100 dark:hover:bg-[#0B2231]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between rounded-xl bg-[#F3F7FC] px-3.5 py-2.5 dark:bg-[#061522]">
                <span className="text-[#718096]">{t('emp_phone')}</span>
                <span className="font-mono font-medium text-[#101D2D] dark:text-white">
                  {detailEmployee.phone}
                </span>
              </div>
              <div className="flex justify-between rounded-xl bg-[#F3F7FC] px-3.5 py-2.5 dark:bg-[#061522]">
                <span className="text-[#718096]">{t('emp_schedule')}</span>
                <span className="font-mono font-medium text-[#101D2D] dark:text-white">
                  {detailEmployee.expected_arrival_time} – {detailEmployee.expected_departure_time}
                </span>
              </div>
              <div className="flex justify-between rounded-xl bg-[#F3F7FC] px-3.5 py-2.5 dark:bg-[#061522]">
                <span className="text-[#718096]">{t('emp_quality')}</span>
                <span className="font-mono font-semibold text-[#00C995]">
                  {Math.round(detailEmployee.quality_score * 100)}% ({detailEmployee.embeddings_count} {t('emp_embeddings')})
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = detailEmployee;
                  setDetailEmployee(null);
                  onEdit(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#081B2A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B2231] dark:bg-[#00C995] dark:text-[#061522]"
              >
                <Pencil className="h-3.5 w-3.5" />
                {t('emp_edit')}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
