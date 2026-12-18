import { Lang } from './types';

export type I18nKey =
  | 'brand'
  | 'nav_dashboard'
  | 'nav_employees'
  | 'nav_attendance'
  | 'nav_reports'
  | 'nav_cameras'
  | 'nav_settings'
  | 'nav_help'
  | 'nav_assistant'
  | 'nav_signout'
  | 'search_placeholder'
  | 'cameras_start'
  | 'cameras_stop'
  | 'cameras_active'
  | 'cameras_stopped'
  | 'demo_badge'
  | 'live_badge'
  | 'kpi_total'
  | 'kpi_present'
  | 'kpi_late'
  | 'kpi_absent'
  | 'kpi_unknown'
  | 'kpi_avg_arrival'
  | 'filter_all'
  | 'filter_on_time'
  | 'filter_late'
  | 'filter_absent'
  | 'filter_unknown'
  | 'status_on_time'
  | 'status_late'
  | 'status_early_leave'
  | 'status_absent'
  | 'status_unknown'
  | 'dir_in'
  | 'dir_out'
  | 'range_daily'
  | 'range_weekly'
  | 'range_monthly'
  | 'chart_title'
  | 'chart_subtitle'
  | 'recent_activity'
  | 'view_all'
  | 'today_roster'
  | 'col_employee'
  | 'col_department'
  | 'col_schedule'
  | 'col_first_in'
  | 'col_last_out'
  | 'col_status'
  | 'col_confidence'
  | 'col_camera'
  | 'col_time'
  | 'col_actions'
  | 'btn_add_employee'
  | 'btn_edit'
  | 'btn_delete'
  | 'btn_save'
  | 'btn_cancel'
  | 'btn_close'
  | 'btn_export_csv'
  | 'btn_print'
  | 'btn_clear_logs'
  | 'btn_enroll_unknown'
  | 'btn_sim_known'
  | 'btn_sim_unknown'
  | 'btn_confirm'
  | 'btn_new_chat'
  | 'no_results'
  | 'empty_logs'
  | 'login_title'
  | 'login_subtitle'
  | 'login_email'
  | 'login_password'
  | 'login_submit'
  | 'login_demo_btn'
  | 'login_setup_tab'
  | 'login_signin_tab'
  | 'login_setup_btn'
  | 'assistant_title'
  | 'assistant_subtitle'
  | 'assistant_placeholder'
  | 'settings_general'
  | 'settings_connection'
  | 'settings_telegram'
  | 'settings_users'
  | 'help_title'
  | 'help_subtitle';

const UZ: Record<I18nKey, string> = {
  brand: 'DavAktiv',
  nav_dashboard: 'Bosh panel',
  nav_employees: 'Xodimlar',
  nav_attendance: 'Davomat jurnali',
  nav_reports: 'Hisobotlar',
  nav_cameras: 'Kameralar',
  nav_settings: 'Sozlamalar',
  nav_help: 'Yordam',
  nav_assistant: 'AI yordamchi',
  nav_signout: 'Chiqish',
  search_placeholder: 'Xodim yoki ID qidirish...',
  cameras_start: 'Kameralarni yoqish',
  cameras_stop: 'Kameralarni to‘xtatish',
  cameras_active: 'Faol',
  cameras_stopped: 'To‘xtatilgan',
  demo_badge: 'Namuna rejimi',
  live_badge: 'Jonli rejim',
  kpi_total: 'Jami xodimlar',
  kpi_present: 'Bugun kelgan',
  kpi_late: 'Kechikkanlar',
  kpi_absent: 'Kelmaganlar',
  kpi_unknown: 'Noma’lum shaxslar',
  kpi_avg_arrival: 'O‘rtacha kelish',
  filter_all: 'Barchasi',
  filter_on_time: 'Vaqtida',
  filter_late: 'Kechikdi',
  filter_absent: 'Kelmagan',
  filter_unknown: 'Noma’lum',
  status_on_time: 'Vaqtida',
  status_late: 'Kechikdi',
  status_early_leave: 'Erta ketdi',
  status_absent: 'Kelmagan',
  status_unknown: 'Noma’lum shaxs',
  dir_in: 'Kirish',
  dir_out: 'Chiqish',
  range_daily: 'Kunlik',
  range_weekly: 'Haftalik',
  range_monthly: 'Oylik',
  chart_title: 'Davomat dinamikasi',
  chart_subtitle: 'Vaqtida kelganlar va kechikishlar taqsimoti',
  recent_activity: 'So‘nggi hodisalar',
  view_all: 'Barchasini ko‘rish',
  today_roster: 'Bugungi xodimlar holati',
  col_employee: 'Xodim',
  col_department: 'Bo‘lim',
  col_schedule: 'Ish jadvali',
  col_first_in: 'Kelish',
  col_last_out: 'Ketish',
  col_status: 'Holat',
  col_confidence: 'Aniqlik',
  col_camera: 'Kamera',
  col_time: 'Vaqt',
  col_actions: 'Amallar',
  btn_add_employee: 'Xodim qo‘shish',
  btn_edit: 'Tahrirlash',
  btn_delete: 'O‘chirish',
  btn_save: 'Saqlash',
  btn_cancel: 'Bekor qilish',
  btn_close: 'Yopish',
  btn_export_csv: 'CSV yuklab olish',
  btn_print: 'Chop etish',
  btn_clear_logs: 'Jurnalni tozalash',
  btn_enroll_unknown: 'Xodim sifatida qo‘shish',
  btn_sim_known: 'Kirishni sinash',
  btn_sim_unknown: 'Begona shaxsni sinash',
  btn_confirm: 'Tasdiqlash',
  btn_new_chat: 'Yangi suhbat',
  no_results: 'Qidiruv bo‘yicha ma’lumot topilmadi',
  empty_logs: 'Hozircha davomat hodisalari yo‘q',
  login_title: 'Tizimga kirish',
  login_subtitle: 'DavAktiv davomat va kirish nazorati paneli',
  login_email: 'Elektron pochta',
  login_password: 'Parol',
  login_submit: 'Kirish',
  login_demo_btn: 'Namuna panelni ochish',
  login_setup_tab: 'Super Admin yaratish',
  login_signin_tab: 'Kirish',
  login_setup_btn: 'Super Admin yaratish',
  assistant_title: 'AI yordamchi',
  assistant_subtitle: 'Davomat tahlili va tezkor amallar',
  assistant_placeholder: 'Masalan: Bugun kim kechikdi?',
  settings_general: 'Umumiy',
  settings_connection: 'Backend ulanishi',
  settings_telegram: 'Telegram bot',
  settings_users: 'Administratorlar',
  help_title: 'Yordam va qo‘llanma',
  help_subtitle: 'Kameralarni sozlash, yuz tanish qoidalari va ko‘p beriladigan savollar',
};

const RU: Record<I18nKey, string> = {
  brand: 'DavAktiv',
  nav_dashboard: 'Обзор',
  nav_employees: 'Сотрудники',
  nav_attendance: 'Журнал',
  nav_reports: 'Отчёты',
  nav_cameras: 'Камеры',
  nav_settings: 'Настройки',
  nav_help: 'Справка',
  nav_assistant: 'AI-помощник',
  nav_signout: 'Выход',
  search_placeholder: 'Поиск сотрудника или ID...',
  cameras_start: 'Запустить камеры',
  cameras_stop: 'Остановить камеры',
  cameras_active: 'Активны',
  cameras_stopped: 'Остановлены',
  demo_badge: 'Демо-режим',
  live_badge: 'Онлайн',
  kpi_total: 'Всего сотрудников',
  kpi_present: 'Пришли сегодня',
  kpi_late: 'Опоздали',
  kpi_absent: 'Отсутствуют',
  kpi_unknown: 'Неизвестные',
  kpi_avg_arrival: 'Средний приход',
  filter_all: 'Все',
  filter_on_time: 'Вовремя',
  filter_late: 'Опоздал',
  filter_absent: 'Нет',
  filter_unknown: 'Неизвестно',
  status_on_time: 'Вовремя',
  status_late: 'Опоздал',
  status_early_leave: 'Ранний уход',
  status_absent: 'Отсутствует',
  status_unknown: 'Неизвестный',
  dir_in: 'Вход',
  dir_out: 'Выход',
  range_daily: 'По часам',
  range_weekly: 'Неделя',
  range_monthly: 'Месяц',
  chart_title: 'Динамика посещаемости',
  chart_subtitle: 'Распределение приходов вовремя и опозданий',
  recent_activity: 'Последние события',
  view_all: 'Смотреть все',
  today_roster: 'Статус сотрудников сегодня',
  col_employee: 'Сотрудник',
  col_department: 'Отдел',
  col_schedule: 'График',
  col_first_in: 'Приход',
  col_last_out: 'Уход',
  col_status: 'Статус',
  col_confidence: 'Точность',
  col_camera: 'Камера',
  col_time: 'Время',
  col_actions: 'Действия',
  btn_add_employee: 'Добавить сотрудника',
  btn_edit: 'Изменить',
  btn_delete: 'Удалить',
  btn_save: 'Сохранить',
  btn_cancel: 'Отмена',
  btn_close: 'Закрыть',
  btn_export_csv: 'Скачать CSV',
  btn_print: 'Печать',
  btn_clear_logs: 'Очистить журнал',
  btn_enroll_unknown: 'Добавить как сотрудника',
  btn_sim_known: 'Тест входа',
  btn_sim_unknown: 'Тест неизвестного',
  btn_confirm: 'Подтвердить',
  btn_new_chat: 'Новый диалог',
  no_results: 'Ничего не найдено',
  empty_logs: 'Событий пока нет',
  login_title: 'Вход в систему',
  login_subtitle: 'Панель учёта рабочего времени DavAktiv',
  login_email: 'Электронная почта',
  login_password: 'Пароль',
  login_submit: 'Войти',
  login_demo_btn: 'Открыть демо-панель',
  login_setup_tab: 'Создать Super Admin',
  login_signin_tab: 'Вход',
  login_setup_btn: 'Создать Super Admin',
  assistant_title: 'AI-помощник',
  assistant_subtitle: 'Анализ посещаемости и быстрые действия',
  assistant_placeholder: 'Например: Кто сегодня опоздал?',
  settings_general: 'Общие',
  settings_connection: 'Подключение',
  settings_telegram: 'Telegram-бот',
  settings_users: 'Администраторы',
  help_title: 'Справка и руководство',
  help_subtitle: 'Подключение камер, правила распознавания и ответы на вопросы',
};

const EN: Record<I18nKey, string> = {
  brand: 'DavAktiv',
  nav_dashboard: 'Overview',
  nav_employees: 'Employees',
  nav_attendance: 'Attendance log',
  nav_reports: 'Reports',
  nav_cameras: 'Cameras',
  nav_settings: 'Settings',
  nav_help: 'Help',
  nav_assistant: 'AI assistant',
  nav_signout: 'Sign out',
  search_placeholder: 'Search employee, ID, or role...',
  cameras_start: 'Start cameras',
  cameras_stop: 'Stop cameras',
  cameras_active: 'Running',
  cameras_stopped: 'Stopped',
  demo_badge: 'Preview mode',
  live_badge: 'Live mode',
  kpi_total: 'Total employees',
  kpi_present: 'Present today',
  kpi_late: 'Late arrivals',
  kpi_absent: 'Absent',
  kpi_unknown: 'Unknown faces',
  kpi_avg_arrival: 'Avg arrival',
  filter_all: 'All',
  filter_on_time: 'On time',
  filter_late: 'Late',
  filter_absent: 'Absent',
  filter_unknown: 'Unknown',
  status_on_time: 'On time',
  status_late: 'Late',
  status_early_leave: 'Early leave',
  status_absent: 'Absent',
  status_unknown: 'Unknown visitor',
  dir_in: 'Entry',
  dir_out: 'Exit',
  range_daily: 'Daily',
  range_weekly: 'Weekly',
  range_monthly: 'Monthly',
  chart_title: 'Attendance trend',
  chart_subtitle: 'Breakdown of on-time arrivals and late entries',
  recent_activity: 'Recent events',
  view_all: 'View all',
  today_roster: 'Today roster',
  col_employee: 'Employee',
  col_department: 'Department',
  col_schedule: 'Schedule',
  col_first_in: 'First in',
  col_last_out: 'Last out',
  col_status: 'Status',
  col_confidence: 'Match',
  col_camera: 'Camera',
  col_time: 'Time',
  col_actions: 'Actions',
  btn_add_employee: 'Add employee',
  btn_edit: 'Edit',
  btn_delete: 'Delete',
  btn_save: 'Save',
  btn_cancel: 'Cancel',
  btn_close: 'Close',
  btn_export_csv: 'Export CSV',
  btn_print: 'Print',
  btn_clear_logs: 'Clear log',
  btn_enroll_unknown: 'Enroll as employee',
  btn_sim_known: 'Simulate entry',
  btn_sim_unknown: 'Simulate unknown',
  btn_confirm: 'Confirm',
  btn_new_chat: 'New chat',
  no_results: 'No matching records found',
  empty_logs: 'No attendance events recorded yet',
  login_title: 'Sign in',
  login_subtitle: 'DavAktiv workforce attendance and access control',
  login_email: 'Email address',
  login_password: 'Password',
  login_submit: 'Sign in',
  login_demo_btn: 'Open preview mode',
  login_setup_tab: 'Setup Super Admin',
  login_signin_tab: 'Sign in',
  login_setup_btn: 'Create Super Admin',
  assistant_title: 'AI assistant',
  assistant_subtitle: 'Attendance insights and quick actions',
  assistant_placeholder: 'Ask e.g. Who arrived late today?',
  settings_general: 'General',
  settings_connection: 'Backend connection',
  settings_telegram: 'Telegram bot',
  settings_users: 'Administrators',
  help_title: 'Help & documentation',
  help_subtitle: 'Camera setup, recognition settings, and troubleshooting',
};

const DICTS: Record<Lang, Record<I18nKey, string>> = { uz: UZ, ru: RU, en: EN };

export function useT(lang: Lang) {
  const dict = DICTS[lang] ?? UZ;
  return (key: I18nKey): string => dict[key] ?? UZ[key] ?? key;
}

export function formatTimeShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

const UZ_MONTHS_SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const UZ_MONTHS_LONG = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
];
const UZ_WEEKDAYS = [
  'Yakshanba',
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
];

export function formatDateShort(iso: string | null | undefined, lang: Lang = 'uz'): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  if (lang === 'uz') {
    return `${d.getDate()}-${UZ_MONTHS_SHORT[d.getMonth()]}`;
  }
  const locale = lang === 'ru' ? 'ru-RU' : 'en-US';
  return d.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

export function formatDateLong(date: Date, lang: Lang = 'uz'): string {
  if (lang === 'uz') {
    return `${UZ_WEEKDAYS[date.getDay()]}, ${date.getDate()}-${UZ_MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
  }
  const locale = lang === 'ru' ? 'ru-RU' : 'en-US';
  return date.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
