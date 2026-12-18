import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { Employee, Lang } from '../types';
import { useT } from '../i18n';
import { Avatar } from '../components/Avatar';

interface EmployeesPageProps {
  lang: Lang;
  employees: Employee[];
  globalSearch: string;
  onAdd: () => void;
  onEdit: (emp: Employee) => void;
  onDelete: (id: number) => void;
}

export const EmployeesPage: React.FC<EmployeesPageProps> = ({
  lang,
  employees,
  globalSearch,
  onAdd,
  onEdit,
  onDelete,
}) => {
  const t = useT(lang);
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const departments = useMemo(() => {
    const set = new Set<string>();
    employees.forEach((e) => {
      if (e.department) set.add(e.department);
    });
    return Array.from(set).sort();
  }, [employees]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return employees.filter((e) => {
      if (departmentFilter !== 'all' && e.department !== departmentFilter) return false;
      if (!q) return true;
      return (
        e.full_name.toLowerCase().includes(q) ||
        e.position.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q) ||
        e.employee_id_number.toLowerCase().includes(q) ||
        e.phone.toLowerCase().includes(q)
      );
    });
  }, [employees, departmentFilter, globalSearch]);

  const needsPhoto = employees.filter((e) => e.face_update_required).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[13px] text-[#5A6577] tabular-nums dark:text-slate-400">
            {employees.length} ta faol xodim · {departments.length} ta bo‘lim
            {needsPhoto > 0 ? ` · ${needsPhoto} tasida rasm kutilmoqda` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label={t('col_department')}
            className="h-9 rounded-md border border-[#E3E6EA] bg-white px-3 text-[13px] text-[#111827] focus:border-[#1D4ED8] focus:outline-none dark:border-[#2A3342] dark:bg-[#141922] dark:text-slate-100"
          >
            <option value="all">{t('filter_all')} — {t('col_department').toLowerCase()}</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onAdd}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#1D4ED8] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#1E40AF]"
          >
            <Plus className="h-4 w-4" />
            {t('btn_add_employee')}
          </button>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-indigo-200/70 bg-white/80 backdrop-blur-lg dark:border-indigo-400/20 dark:bg-[#10182C]/78">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#E3E6EA] bg-[#F8F9FA] text-xs font-medium text-[#5A6577] dark:border-[#232A36] dark:bg-[#10141C] dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">{t('col_employee')}</th>
                <th className="hidden px-4 py-3 sm:table-cell">ID</th>
                <th className="hidden px-4 py-3 md:table-cell">{t('col_department')}</th>
                <th className="hidden px-4 py-3 lg:table-cell">Telefon</th>
                <th className="px-4 py-3">{t('col_schedule')}</th>
                <th className="px-4 py-3 text-right">Yuz bazasi</th>
                <th className="px-5 py-3 text-right">{t('col_actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E6EA] dark:divide-[#232A36]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-[#5A6577] dark:text-slate-400">
                    {t('no_results')}
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => (
                  <tr
                    key={emp.id}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={emp.photo_path} name={emp.full_name} size="md" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#111827] dark:text-slate-100">
                            {emp.full_name}
                          </p>
                          <p className="truncate text-xs text-[#5A6577] dark:text-slate-400">
                            {emp.position || 'Lavozim kiritilmagan'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-xs tabular-nums text-[#5A6577] sm:table-cell dark:text-slate-400">
                      {emp.employee_id_number || '—'}
                    </td>
                    <td className="hidden px-4 py-3 text-[#4B5563] md:table-cell dark:text-slate-300">
                      {emp.department}
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-xs tabular-nums text-[#5A6577] lg:table-cell dark:text-slate-400">
                      {emp.phone || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#111827] dark:text-slate-200">
                      {emp.expected_arrival_time}–{emp.expected_departure_time}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {emp.face_update_required ? (
                        <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                          Rasm kutilmoqda
                        </span>
                      ) : (
                        <span className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                          {Math.round((emp.quality_score || 0.92) * 100)}% · {emp.embeddings_count} rasm
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {confirmDeleteId === emp.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(emp.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-xs font-medium text-red-700 hover:underline dark:text-red-400"
                          >
                            Ha, o‘chirish
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs text-[#5A6577] hover:underline dark:text-slate-400"
                          >
                            Yo‘q
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(emp)}
                            aria-label={`${emp.full_name} — ${t('btn_edit')}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-[#5A6577] transition-colors hover:bg-slate-100 hover:text-[#111827] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(emp.id)}
                            aria-label={`${emp.full_name} — ${t('btn_delete')}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-[#5A6577] transition-colors hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
