import { MessageCircle, Send } from 'lucide-react';
import type { SiteConfig } from '@/types/config';

interface FooterProps {
  siteConfig: SiteConfig;
  onOpenPrivacy: () => void;
}

export function Footer({ siteConfig, onOpenPrivacy }: FooterProps) {
  const { brand, contacts, legal } = siteConfig;

  return (
    <footer className="bg-surface py-10 text-[13px] text-muted-foreground">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 border-b border-border pb-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5 text-foreground">
              <span
                className="flex h-6 w-6 items-center justify-center rounded-[5px] bg-foreground"
                aria-hidden="true"
              >
                <span className="h-2 w-2 rounded-full bg-accent" />
              </span>
              <span translate="no" className="text-[15px] font-extrabold tracking-[-0.02em]">
                {brand.name}
              </span>
            </div>
            <p className="mt-2.5 max-w-sm leading-relaxed text-muted-foreground">
              {brand.tagline}. Сборка и стендовые испытания — {contacts.city}.
            </p>
            <div className="mt-4 space-y-1 font-mono text-[11px] leading-relaxed text-muted-foreground">
              <div className="font-sans text-[12px] font-semibold text-foreground">
                {legal.companyName}
              </div>
              <div>
                ИНН {legal.inn} · КПП {legal.kpp} · ОГРН {legal.ogrn}
              </div>
              <div>{legal.address}</div>
            </div>
          </div>

          <div className="md:col-span-3">
            <div className="text-[12px] font-bold text-foreground">Разделы</div>
            <ul className="mt-3 space-y-2">
              <li>
                <a href="#configurator" className="hover:text-foreground">
                  3D-конфигуратор
                </a>
              </li>
              <li>
                <a href="#engineering" className="hover:text-foreground">
                  Инженерные доказательства
                </a>
              </li>
              <li>
                <a href="#production" className="hover:text-foreground">
                  Этапы производства
                </a>
              </li>
              <li>
                <a href="#order" className="hover:text-foreground">
                  Предзаказ и B2B
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <div className="text-[12px] font-bold text-foreground">Связь с мастерской</div>
            <div className="mt-3 flex flex-col gap-2">
              <a
                href={contacts.telegramUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[42px] w-full items-center justify-between gap-2 rounded-md border border-border bg-background px-3.5 py-2 text-[13px] font-semibold text-foreground transition-colors duration-150 hover:border-foreground"
              >
                <span className="inline-flex items-center gap-2">
                  <Send className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                  <span>Telegram</span>
                </span>
                <span translate="no" className="font-mono text-[12px] whitespace-nowrap">
                  {contacts.telegramHandle}
                </span>
              </a>
              <a
                href={contacts.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[42px] w-full items-center justify-between gap-2 rounded-md border border-border bg-background px-3.5 py-2 text-[13px] font-semibold text-foreground transition-colors duration-150 hover:border-foreground"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                  <span>WhatsApp</span>
                </span>
                <span className="font-mono text-[12px] whitespace-nowrap">
                  {contacts.whatsappDisplay}
                </span>
              </a>
              <a
                href={`mailto:${contacts.email}`}
                className="mt-1 inline-block font-mono text-[12px] text-muted-foreground hover:text-foreground"
              >
                {contacts.email}
              </a>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-[12px] text-muted-foreground">
            © 2026 {brand.name}. Все технические характеристики подтверждаются паспортом изделия.
          </p>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="text-[12px] font-semibold text-foreground underline decoration-border-strong underline-offset-4 transition-colors duration-150 hover:text-accent hover:decoration-accent cursor-pointer"
          >
            Политика конфиденциальности (152-ФЗ)
          </button>
        </div>
      </div>
    </footer>
  );
}
