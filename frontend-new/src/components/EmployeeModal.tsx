import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, CheckCircle2 } from 'lucide-react';
import { Employee, Lang } from '../types';
import { useT } from '../i18n';
import { BiometricAvatar } from './BiometricAvatar';

interface EmployeeModalProps {
  open: boolean;
  employee: Employee | null;
  lang: Lang;
  onClose: () => void;
  onSave: (
    data: Omit<
      Employee,
      'id' | 'created_at' | 'embeddings_count' | 'quality_score' | 'avatar_seed'
    >,
    photoDataUrl?: string | null
  ) => void;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-slate-200 bg-[#F3F7FC] px-3 py-2 text-sm text-[#101D2D] focus:border-[#00C995] focus:bg-white focus:outline-none dark:border-[#16334A] dark:bg-[#061522] dark:text-white';

export const EmployeeModal: React.FC<EmployeeModalProps> = ({
  open,
  employee,
  lang,
  onClose,
  onSave,
}) => {
  const t = useT(lang);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState('');
  const [empIdNumber, setEmpIdNumber] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('DavAktiv');
  const [phone, setPhone] = useState('+998 ');
  const [arrival, setArrival] = useState('09:00');
  const [departure, setDeparture] = useState('18:00');
  const [isActive, setIsActive] = useState(true);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  useEffect(() => {
    if (employee) {
      setFullName(employee.full_name);
      setEmpIdNumber(employee.employee_id_number);
      setPosition(employee.position);
      setDepartment(employee.department);
      setPhone(employee.phone);
      setArrival(employee.expected_arrival_time);
      setDeparture(employee.expected_departure_time);
      setIsActive(employee.is_active);
      setPhotoPreview(employee.photo_path);
    } else {
      setFullName('');
      setEmpIdNumber(`DA-0${Math.floor(111 + Math.random() * 800)}`);
      setPosition('');
      setDepartment('DavAktiv');
      setPhone('+998 90 ');
      setArrival('09:00');
      setDeparture('18:00');
      setIsActive(true);
      setPhotoPreview(null);
    }
  }, [employee, open]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    onSave(
      {
        full_name: fullName.trim(),
        employee_id_number: empIdNumber.trim(),
        position: position.trim() || 'Specialist',
        department: department.trim() || 'DavAktiv',
        phone: phone.trim(),
        expected_arrival_time: arrival || '09:00',
        expected_departure_time: departure || '18:00',
        photo_path: photoPreview,
        face_updated_at: photoPreview ? new Date().toISOString() : employee?.face_updated_at ?? null,
        face_update_required: !photoPreview && (employee?.face_update_required ?? false),
        is_active: isActive,
      },
      photoPreview
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061522]/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-[#16334A] dark:bg-[#081B2A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 px-6 py-4 dark:border-[#16334A]">
          <h2 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
            {employee ? t('emp_edit') : t('emp_add')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#718096] hover:bg-[#F3F7FC] hover:text-[#101D2D] dark:hover:bg-[#0B2231] dark:hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-[#F3F7FC] p-4 dark:border-[#16334A] dark:bg-[#061522]">
            <BiometricAvatar
              name={fullName || 'DA'}
              photoUrl={photoPreview}
              seed={employee?.avatar_seed ?? 3}
              size="lg"
              showLandmarks={Boolean(photoPreview)}
            />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#101D2D] hover:border-[#00C995] dark:border-[#16334A] dark:bg-[#0B2231] dark:text-white transition-colors whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5 text-[#00C995]" />
                  {t('emp_upload_photo')}
                </button>
                {photoPreview && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#10B981]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    ArcFace 512-d ready
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs text-[#718096] dark:text-slate-400">
                {t('emp_photo_hint')}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
                {t('emp_full_name')}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Karimov Jamshid"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
                {t('emp_id_number')}
              </label>
              <input
                type="text"
                required
                value={empIdNumber}
                onChange={(e) => setEmpIdNumber(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
                {t('emp_phone')}
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
                {t('emp_position')}
              </label>
              <input
                type="text"
                required
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="Software Engineer"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
                {t('emp_arrival')}
              </label>
              <input
                type="time"
                value={arrival}
                onChange={(e) => setArrival(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
                {t('emp_departure')}
              </label>
              <input
                type="time"
                value={departure}
                onChange={(e) => setDeparture(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#101D2D] dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded accent-[#00C995]"
            />
            <span>{t('emp_active')}</span>
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-[#16334A]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-[#718096] hover:bg-[#F3F7FC] dark:border-[#16334A] dark:hover:bg-[#0B2231] whitespace-nowrap"
            >
              {t('emp_cancel')}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#00C995] to-[#00BFA6] px-4 py-2 text-xs font-semibold text-[#061522] hover:brightness-110 transition-all whitespace-nowrap"
            >
              {t('emp_save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
