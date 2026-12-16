import { useEffect, useState } from 'react';

interface CookieBannerProps {
  onOpenPrivacy: () => void;
}

const STORAGE_KEY = 'kraft09_cookie_ok_v1';

export function CookieBanner({ onOpenPrivacy }: CookieBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === '1') return;
    } catch {
      // Storage unavailable; continue with scroll reveal
    }

    const onScroll = () => {
      setVisible(window.scrollY > 180);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  const handleAccept = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // Ignore storage write error
    }
  };

  return (
    <aside
      aria-label="Уведомление об использовании файлов cookie"
      className="fixed bottom-3 left-3 right-3 z-40 max-w-sm rounded-lg border border-border-strong bg-surface/96 p-3.5 shadow-lg backdrop-blur-md sm:bottom-4 sm:left-4 sm:right-auto"
    >
      <p className="text-[12px] leading-relaxed text-muted-foreground">
        Мы используем технические cookie для сохранения параметров вашей 3D-сборки и корректной
        работы сайта. Подробнее — в{' '}
        <button
          type="button"
          onClick={onOpenPrivacy}
          className="font-semibold text-foreground underline underline-offset-2 hover:text-accent cursor-pointer"
        >
          Политике 152-ФЗ
        </button>
        .
      </p>
      <div className="mt-2.5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleAccept}
          className="inline-flex h-8 items-center justify-center rounded-md bg-foreground px-3.5 text-[12px] font-semibold text-surface transition-colors duration-150 hover:bg-accent cursor-pointer"
        >
          Хорошо
        </button>
      </div>
    </aside>
  );
}
