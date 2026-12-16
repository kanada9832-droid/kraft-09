import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { SiteConfig } from '@/types/config';

interface PrivacyModalProps {
  open: boolean;
  onClose: () => void;
  siteConfig: SiteConfig;
}

export function PrivacyModal({ open, onClose, siteConfig }: PrivacyModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const { legal } = siteConfig;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#141413]/65 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      {/* Modal panel */}
      <div className="relative z-10 flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-border-strong bg-surface shadow-2xl overscroll-contain">
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2
              id="privacy-modal-title"
              className="text-[18px] font-extrabold tracking-[-0.02em] text-foreground"
            >
              Политика конфиденциальности (152-ФЗ)
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
              Редакция от {legal.policyUpdated}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Закрыть политику конфиденциальности"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground transition-colors duration-150 hover:bg-foreground hover:text-surface cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5 text-[14px] leading-relaxed text-foreground/90 sm:px-6 space-y-4">
          <section>
            <h3 className="font-bold text-foreground">1. Оператор персональных данных</h3>
            <p className="mt-1 text-muted-foreground">
              Настоящая Политика разработана в соответствии с Федеральным законом РФ от 27.07.2006
              № 152-ФЗ «О персональных данных» и определяет порядок обработки данных оператором{' '}
              <strong className="text-foreground">{legal.companyName}</strong> (ИНН {legal.inn},
              ОГРН {legal.ogrn}, КПП {legal.kpp}, адрес: {legal.address}).
            </p>
          </section>

          <section>
            <h3 className="font-bold text-foreground">2. Состав и цели обработки</h3>
            <p className="mt-1 text-muted-foreground">
              Мы обрабатываем только данные, которые вы добровольно указываете в форме предзаказа
              или B2B-запроса: имя или наименование организации, выбранный контакт (ник Telegram,
              номер телефона или адрес электронной почты), комментарий к заказу и параметры
              сконфигурированной эспрессо-машины KRAFT 09. Цель обработки — подготовка
              коммерческого предложения, согласование спецификации и обратная связь.
            </p>
          </section>

          <section>
            <h3 className="font-bold text-foreground">3. Хранение, передача и локализация</h3>
            <p className="mt-1 text-muted-foreground">
              Персональные данные граждан РФ обрабатываются с соблюдением требований локализации баз
              данных на территории Российской Федерации и не передаются третьим лицам, за
              исключением случаев, предусмотренных законодательством РФ или необходимых для
              исполнения договора поставки.
            </p>
          </section>

          <section>
            <h3 className="font-bold text-foreground">4. Срок хранения и отзыв согласия</h3>
            <p className="mt-1 text-muted-foreground">
              Данные хранятся не дольше, чем этого требуют цели обработки, но не более 3 лет с даты
              последнего обращения. Вы вправе в любой момент запросить уточнение, блокирование или
              удаление персональных данных, направив письмо на{' '}
              <a
                href={`mailto:${legal.privacyEmail}`}
                className="font-mono text-[13px] font-semibold text-foreground underline underline-offset-4 hover:text-accent"
              >
                {legal.privacyEmail}
              </a>
              .
            </p>
          </section>
        </div>

        <div className="flex items-center justify-end border-t border-border bg-background/60 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-md bg-foreground px-5 text-[13px] font-semibold text-surface transition-colors duration-150 hover:bg-accent cursor-pointer"
          >
            Понятно, закрыть
          </button>
        </div>
      </div>
    </div>
  );
}
