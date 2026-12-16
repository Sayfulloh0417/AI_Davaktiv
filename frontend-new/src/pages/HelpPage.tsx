import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  BookOpen,
  ChevronDown,
  Headphones,
  ShieldCheck,
  Camera,
  Users,
  Bot,
} from 'lucide-react';
import { Lang } from '../types';
import { useT } from '../i18n';

interface HelpPageProps {
  lang: Lang;
  onOpenAssistant: () => void;
}

export const HelpPage: React.FC<HelpPageProps> = ({ lang, onOpenAssistant }) => {
  const t = useT(lang);
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const docs = useMemo(() => {
    if (lang === 'ru') {
      return [
        {
          icon: Users,
          title: 'Регистрация сотрудников и биометрия',
          desc: 'Добавляйте сотрудников в разделе «Сотрудники», загружайте фронтальное фото — система автоматически извлекает 512-мерный вектор лица.',
        },
        {
          icon: Camera,
          title: 'Настройка камер входа и выхода',
          desc: 'Подключите живые потоки RTSP через сервер FastAPI в «Настройках» или тестируйте распознавание в режиме симуляции и веб-камеры.',
        },
        {
          icon: ShieldCheck,
          title: 'Порог распознавания и уведомления',
          desc: 'Регулируйте MATCH_THRESHOLD и COOLDOWN_SEC, чтобы исключить ложные срабатывания и дубли событий в Telegram-канале.',
        },
        {
          icon: Bot,
          title: 'AI Ассистент по посещаемости',
          desc: 'Задавайте вопросы на естественном языке об опоздавших, отсутствующих или последних событиях в правом нижнем окне.',
        },
      ];
    }
    if (lang === 'en') {
      return [
        {
          icon: Users,
          title: 'Employee Enrollment & Biometrics',
          desc: 'Add personnel under Employees and upload a clear front-facing photo. A 512-dim ArcFace embedding is generated automatically.',
        },
        {
          icon: Camera,
          title: 'Entry & Exit Camera Streams',
          desc: 'Configure your FastAPI live RTSP/WebSocket endpoints in Settings or test detection with the built-in webcam and simulator.',
        },
        {
          icon: ShieldCheck,
          title: 'Threshold Tuning & Alerts',
          desc: 'Adjust MATCH_THRESHOLD and COOLDOWN_SEC to balance strict access control with duplicate event suppression.',
        },
        {
          icon: Bot,
          title: 'AI Attendance Assistant',
          desc: 'Ask natural-language questions about arrivals, late staff, and unknown detections anytime from the floating AI console.',
        },
      ];
    }
    return [
      {
        icon: Users,
        title: 'Xodimlarni ro‘yxatga olish va yuz izi',
        desc: 'Xodimlar bo‘limida yangi xodim qo‘shing va old tomondan olingan aniq suratni yuklang — tizim yuz vektorini avtomatik saqlaydi.',
      },
      {
        icon: Camera,
        title: 'Kirish va chiqish kameralari',
        desc: 'Sozlamalar bo‘limida FastAPI server manzilini ulang yoki demo rejimida veb-kamera va simulyator orqali sinovdan o‘tkazing.',
      },
      {
        icon: ShieldCheck,
        title: 'Aniqlik chegarasi va Telegram xabarlari',
        desc: 'MATCH_THRESHOLD va COOLDOWN_SEC parametrlarini moslab, takroriy xabarlar va noto‘g‘ri aniqlashlarni cheklang.',
      },
      {
        icon: Bot,
        title: 'AI Yordamchi bilan tahlil',
        desc: 'O‘ng pastki burchakdagi AI Yordamchi orqali kechikkanlar, kelmaganlar va umumiy davomat haqida tezkor javob oling.',
      },
    ];
  }, [lang]);

  const faqs = useMemo(() => {
    if (lang === 'ru') {
      return [
        {
          q: 'Как подключить реальный FastAPI сервер?',
          a: 'Перейдите в «Настройки», выберите режим «Живой сервер FastAPI», укажите API URL и WebSocket URL, затем сохраните настройки.',
        },
        {
          q: 'Что делать при обнаружении неизвестного лица?',
          a: 'Нажмите на событие в ленте или уведомлениях, откройте детальный кадр и нажмите «Добавить как сотрудника» для быстрой регистрации.',
        },
        {
          q: 'Можно ли выгрузить отчёт в Excel или PDF?',
          a: 'Да, в разделе «Отчёты» доступны кнопки «Экспорт CSV» (совместимо с Excel UTF-8) и «Печать PDF».',
        },
      ];
    }
    if (lang === 'en') {
      return [
        {
          q: 'How do I connect a live FastAPI backend?',
          a: 'Open Settings, switch Connection Mode to Live FastAPI Backend, enter your API & WebSocket URLs, and save.',
        },
        {
          q: 'How do I enroll an unknown visitor?',
          a: 'Click any unknown detection in Recent Events or Notifications, inspect the frame, and click Enroll as Employee.',
        },
        {
          q: 'Can I export attendance reports to Excel or PDF?',
          a: 'Yes, the Reports page provides both Export CSV (UTF-8 BOM Excel-ready) and Print PDF actions.',
        },
      ];
    }
    return [
      {
        q: 'Haqiqiy FastAPI serverni qanday ulayman?',
        a: 'Sozlamalar bo‘limiga o‘ting, «FastAPI jonli server» rejimini tanlang, API va WebSocket manzillarini kiriting va saqlang.',
      },
      {
        q: 'Noma’lum shaxs aniqlansa nima qilish kerak?',
        a: 'Hodisalar lentasi yoki bildirishnomadan kadrni oching va «Xodim sifatida qo‘shish» tugmasi orqali tezkor ro‘yxatga oling.',
      },
      {
        q: 'Hisobotlarni Excel yoki PDF shaklida yuklab olsa bo‘ladimi?',
        a: 'Ha, Hisobotlar sahifasida «CSV eksport» (Excel bilan to‘liq mos) va «PDF chop etish» tugmalari mavjud.',
      },
    ];
  }, [lang]);

  const filteredDocs = docs.filter(
    (d) =>
      !query.trim() ||
      d.title.toLowerCase().includes(query.toLowerCase()) ||
      d.desc.toLowerCase().includes(query.toLowerCase())
  );

  const filteredFaqs = faqs.filter(
    (f) =>
      !query.trim() ||
      f.q.toLowerCase().includes(query.toLowerCase()) ||
      f.a.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="rounded-2xl border border-[#123047] bg-gradient-to-r from-[#061522] via-[#081B2A] to-[#0B2231] p-6 text-white shadow-lg">
        <h1 className="font-display text-2xl font-bold tracking-tight">
          {t('help_title')}
        </h1>
        <p className="mt-1 max-w-2xl text-xs sm:text-sm text-slate-300">
          {t('help_subtitle')}
        </p>

        <div className="relative mt-4 max-w-lg">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#00F0B5]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('help_search')}
            className="w-full rounded-xl border border-[#163A54] bg-[#0B2231]/90 py-2.5 pl-10 pr-4 text-xs text-white placeholder:text-slate-400 focus:border-[#00C995] focus:outline-none"
          />
        </div>
      </div>

      {/* Documentation Cards */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#00C995]" />
          <h2 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
            {t('help_docs_title')}
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {filteredDocs.map((doc) => {
            const Icon = doc.icon;
            return (
              <div
                key={doc.title}
                className="rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl p-5 shadow-[0_4px_20px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#00C995]/12 text-[#00C995]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-sm font-semibold text-[#101D2D] dark:text-white">
                  {doc.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#718096] dark:text-slate-300">
                  {doc.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* FAQ Accordion */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl p-5 shadow-[0_4px_20px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78">
          <h2 className="mb-4 font-display text-base font-semibold text-[#101D2D] dark:text-white">
            {t('help_faq_title')}
          </h2>
          <div className="space-y-2.5">
            {filteredFaqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-slate-200/80 bg-[#F3F7FC]/60 dark:border-[#16334A] dark:bg-[#061522]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-semibold text-[#101D2D] dark:text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#00C995] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-200/70 px-4 py-3 text-xs leading-relaxed text-[#718096] dark:border-[#16334A] dark:text-slate-300">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Support Card */}
        <div className="lg:col-span-4 rounded-2xl border border-[#00C995]/30 bg-[#061522] p-6 text-white shadow-lg h-fit">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#00C995]/15 text-[#00F0B5]">
            <Headphones className="h-5 w-5" />
          </div>
          <h3 className="font-display text-base font-semibold">
            {t('help_support_title')}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            support@davaktiv.uz · +998 71 200 00 00
          </p>
          <button
            type="button"
            onClick={onOpenAssistant}
            className="mt-5 w-full rounded-xl bg-gradient-to-r from-[#00C995] to-[#00BFA6] px-4 py-2.5 text-xs font-semibold text-[#061522] hover:brightness-110 transition-all"
          >
            {t('sidebar_ai_cta')}
          </button>
        </div>
      </div>
    </motion.div>
  );
};
