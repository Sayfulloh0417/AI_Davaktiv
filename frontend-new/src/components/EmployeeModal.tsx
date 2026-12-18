import React, { useEffect, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { Employee, EmployeeInput, Lang } from '../types';
import { useT } from '../i18n';
import { Avatar } from './Avatar';

interface EmployeeModalProps {
  open: boolean;
  employee: Employee | null;
  prefillPhoto?: string | null;
  lang: Lang;
  onClose: () => void;
  onSave: (data: EmployeeInput, photoDataUrl?: string | null) => void;
}

const INPUT_CLASS =
  'h-9 w-full rounded-md border border-[#E3E6EA] bg-white px-3 text-[13px] text-[#111827] placeholder:text-[#6B7280] focus:border-[#1D4ED8] focus:outline-none dark:border-[#2A3342] dark:bg-[#0C0F14] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#3B82F6]';

export const EmployeeModal: React.FC<EmployeeModalProps> = ({
  open,
  employee,
  prefillPhoto,
  lang,
  onClose,
  onSave,
}) => {
  const t = useT(lang);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [fullName, setFullName] = useState('');
  const [empIdNumber, setEmpIdNumber] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');
  const [arrival, setArrival] = useState('09:00');
  const [departure, setDeparture] = useState('18:00');
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (employee) {
      setFullName(employee.full_name);
      setEmpIdNumber(employee.employee_id_number);
      setPosition(employee.position);
      setDepartment(employee.department);
      setPhone(employee.phone);
      setArrival(employee.expected_arrival_time || '09:00');
      setDeparture(employee.expected_departure_time || '18:00');
      setPhoto(employee.photo_path);
    } else {
      setFullName('');
      setEmpIdNumber('');
      setPosition('');
      setDepartment('Raqamli rivojlanish');
      setPhone('');
      setArrival('09:00');
      setDeparture('18:00');
      setPhoto(prefillPhoto ?? null);
    }
  }, [open, employee, prefillPhoto]);

  if (!open) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Xodimning F.I.Sh. maydonini kiriting.');
      return;
    }
    onSave(
      {
        full_name: fullName.trim(),
        employee_id_number: empIdNumber.trim(),
        position: position.trim() || 'Mutaxassis',
        department: department.trim() || 'Umumiy bo‘lim',
        phone: phone.trim(),
        expected_arrival_time: arrival || '09:00',
        expected_departure_time: departure || '18:00',
      },
      photo
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="employee-modal-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-[#E3E6EA] bg-white shadow-xl dark:border-[#232A36] dark:bg-[#141922]">
        <div className="flex items-center justify-between border-b border-[#E3E6EA] px-5 py-4 dark:border-[#232A36]">
          <h2
            id="employee-modal-title"
            className="font-display text-base font-semibold text-[#111827] dark:text-slate-100"
          >
            {employee ? 'Xodimni tahrirlash' : t('btn_add_employee')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('btn_close')}
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#5A6577] hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Face photo row */}
          <div className="flex items-center gap-4 pb-1">
            <Avatar src={photo} name={fullName || 'Xodim'} size="lg" />
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E3E6EA] bg-white px-3 text-xs font-medium text-[#111827] hover:bg-slate-50 dark:border-[#2A3342] dark:bg-[#0C0F14] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Upload className="h-3.5 w-3.5" />
                Yuz rasmini yuklash
              </button>
              <p className="mt-1 text-[11px] text-[#5A6577] dark:text-slate-400">
                JPG yoki PNG. Yaxshi yoritilgan, old tomondan olingan rasm.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="emp-fullname" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                F.I.Sh. *
              </label>
              <input
                id="emp-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Masalan: Jasur Karimov"
                className={INPUT_CLASS}
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="emp-id" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                Xodim raqami (ID)
              </label>
              <input
                id="emp-id"
                type="text"
                value={empIdNumber}
                onChange={(e) => setEmpIdNumber(e.target.value)}
                placeholder="DA-011"
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="emp-phone" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                Telefon
              </label>
              <input
                id="emp-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+998 90 123 45 67"
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="emp-pos" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                Lavozim
              </label>
              <input
                id="emp-pos"
                type="text"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="Mutaxassis"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="emp-dept" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                {t('col_department')}
              </label>
              <input
                id="emp-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Moliya va rejalashtirish"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="emp-in" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                Kelish vaqti
              </label>
              <input
                id="emp-in"
                type="time"
                value={arrival}
                onChange={(e) => setArrival(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="emp-out" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                Ketish vaqti
              </label>
              <input
                id="emp-out"
                type="time"
                value={departure}
                onChange={(e) => setDeparture(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#E3E6EA] pt-4 dark:border-[#232A36]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-md border border-[#E3E6EA] bg-white px-4 text-[13px] font-medium text-[#374151] hover:bg-slate-50 dark:border-[#2A3342] dark:bg-[#0C0F14] dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t('btn_cancel')}
            </button>
            <button
              type="submit"
              className="h-9 rounded-md bg-[#1D4ED8] px-4 text-[13px] font-medium text-white hover:bg-[#1E40AF]"
            >
              {t('btn_save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
