import { useEffect } from 'react';
import { Menu, MessageCircle, Send, X } from 'lucide-react';
import type { SiteConfig } from '@/types/config';

interface HeaderProps {
  siteConfig: SiteConfig;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: (open: boolean) => void;
}

const NAV_LINKS = [
  { href: '#configurator', label: 'Конфигуратор' },
  { href: '#engineering', label: 'Инженерия' },
  { href: '#production', label: 'Производство' },
  { href: '#order', label: 'Предзаказ' },
];

export function Header({ siteConfig, mobileMenuOpen, onToggleMobileMenu }: HeaderProps) {
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggleMobileMenu(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen, onToggleMobileMenu]);

  return (
    <>
      <a
        href="#configurator"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-[60] focus:rounded-md focus:bg-foreground focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-surface"
      >
        Перейти к 3D-конфигуратору
      </a>

      <header className="sticky top-0 z-30 h-[52px] border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between px-4 sm:px-6">
          <a
            href="#configurator"
            className="flex items-center gap-2.5 text-foreground"
            aria-label="KRAFT 09 — на главную"
          >
            <span
              className="flex h-6 w-6 items-center justify-center rounded-[5px] bg-foreground"
              aria-hidden="true"
            >
              <span className="h-2 w-2 rounded-full bg-accent" />
            </span>
            <span translate="no" className="text-[15px] font-extrabold tracking-[-0.02em]">
              {siteConfig.brand.name}
            </span>
            <span
              translate="no"
              className="hidden border-l border-border pl-2.5 font-mono text-[11px] text-muted-foreground sm:inline"
            >
              {siteConfig.brand.sku}
            </span>
          </a>

          <nav aria-label="Основная навигация" className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-[13px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <a
              href={siteConfig.contacts.telegramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/70 px-2.5 py-1.5 font-mono text-[12px] font-medium text-foreground transition-colors duration-150 hover:border-border-strong hover:bg-background whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              <span translate="no">{siteConfig.contacts.telegramHandle}</span>
            </a>
            <a
              href="#order"
              className="inline-flex h-8 items-center rounded-md bg-foreground px-3.5 text-[13px] font-semibold text-surface transition-colors duration-150 hover:bg-accent whitespace-nowrap"
            >
              Предзаказ
            </a>
          </div>

          <button
            type="button"
            onClick={() => onToggleMobileMenu(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Закрыть меню навигации' : 'Открыть меню навигации'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-background/80 text-foreground md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Fullscreen darkening backdrop + slide-over drawer for mobile menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Мобильное меню">
          <div
            data-testid="mobile-menu-backdrop"
            onClick={() => onToggleMobileMenu(false)}
            className="fixed inset-0 bg-[#141413]/65 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <div
            id="mobile-nav-drawer"
            className="fixed inset-y-0 right-0 z-10 flex w-[min(86vw,340px)] flex-col border-l border-border bg-surface p-5 shadow-2xl overscroll-contain"
          >
            <div className="flex items-center justify-between border-b border-border pb-4">
              <span translate="no" className="text-base font-extrabold tracking-[-0.02em]">
                {siteConfig.brand.name}
              </span>
              <button
                type="button"
                onClick={() => onToggleMobileMenu(false)}
                aria-label="Закрыть меню"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-background text-foreground"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Мобильная навигация" className="mt-4 flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => onToggleMobileMenu(false)}
                  className="flex min-h-[44px] items-center rounded-md px-3 text-[16px] font-semibold text-foreground transition-colors duration-150 hover:bg-background"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="mt-auto flex flex-col gap-2.5 border-t border-border pt-4">
              <a
                href={siteConfig.contacts.telegramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-border bg-background px-3 py-2.5 text-[14px] font-semibold text-foreground"
              >
                <Send className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>Telegram: {siteConfig.contacts.telegramHandle}</span>
              </a>
              <a
                href={siteConfig.contacts.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-border bg-background px-3 py-2.5 text-[14px] font-semibold text-foreground"
              >
                <MessageCircle className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                <span>WhatsApp: {siteConfig.contacts.whatsappDisplay}</span>
              </a>
              <a
                href="#order"
                onClick={() => onToggleMobileMenu(false)}
                className="flex min-h-[46px] w-full items-center justify-center rounded-md bg-accent px-4 text-[15px] font-semibold text-accent-foreground"
              >
                Оформить предзаказ
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
