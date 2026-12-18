import React from 'react';
import { MessageSquare } from 'lucide-react';
import { Lang } from '../types';
import { useT } from '../i18n';

interface HelpPageProps {
  lang: Lang;
  onOpenAssistant: () => void;
}

const FAQ = [
  {
    q: 'RTSP kamera manzili qanday ko‘rinishda bo‘ladi?',
    a: 'Hikvision va shunga o‘xshash IP-kameralar uchun odatiy format: rtsp://LOGIN:PAROL@KAMERA_IP:554/Streaming/Channels/101. Ulanishdan oldin VLC yoki ffplay orqali tekshirib ko‘ring.',
  },
  {
    q: 'Yuz tanish aniqligini qanday oshirish mumkin?',
    a: 'Kamerani ko‘z balandligida, yuzga to‘g‘ri qaratib o‘rnating. Orqadan kuchli yorug‘lik (deraza, lampa) tushmasligi muhim. Xodim bazasiga aniq va yorug‘ surat yuklang.',
  },
  {
    q: 'Bitta xodim jurnalda ketma-ket bir necha marta tushib qolsa-chi?',
    a: 'Sozlamalar → Backend ulanishi bo‘limida “Takroriy qayd tanaffusi” (COOLDOWN_SEC) qiymatini oshiring. Tavsiya etilgan qiymat: 180 soniya.',
  },
  {
    q: 'Yangi frontendni mavjud FastAPI backendga qanday ulayman?',
    a: 'Sozlamalar bo‘limida ish rejimini “Jonli rejim”ga o‘tkazing va FastAPI server manzilini (masalan: http://192.168.1.10:8000) hamda WebSocket manzilini kiriting. Barcha API yo‘llari AI_Davaktiv backendiga 100% mos.',
  },
];

export const HelpPage: React.FC<HelpPageProps> = ({ lang, onOpenAssistant }) => {
  const t = useT(lang);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#E3E6EA] bg-white p-5 dark:border-[#232A36] dark:bg-[#141922]">
        <div>
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-slate-100">
            {t('help_title')}
          </h2>
          <p className="mt-1 text-xs text-[#5A6577] dark:text-slate-400">
            {t('help_subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAssistant}
          className="inline-flex h-9 items-center gap-2 rounded-md bg-[#1D4ED8] px-4 text-[13px] font-medium text-white hover:bg-[#1E40AF]"
        >
          <MessageSquare className="h-4 w-4" />
          {t('nav_assistant')}
        </button>
      </div>

      <section className="divide-y divide-[#E3E6EA] rounded-lg border border-[#E3E6EA] bg-white dark:divide-[#232A36] dark:border-[#232A36] dark:bg-[#141922]">
        {FAQ.map((item) => (
          <div key={item.q} className="p-5">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-slate-100">{item.q}</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#4B5563] dark:text-slate-400">
              {item.a}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
};
