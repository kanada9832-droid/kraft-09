import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { CookieBanner } from '@/components/CookieBanner';
import { EngineeringSection } from '@/components/EngineeringSection';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { HeroConfigurator } from '@/components/HeroConfigurator';
import { OrderSection } from '@/components/OrderSection';
import { PrivacyModal } from '@/components/PrivacyModal';
import { ProductionSection } from '@/components/ProductionSection';
import { DEFAULT_SITE_CONFIG } from '@/data/defaults';
import {
  buildShareUrl,
  parseConfigFromSearch,
  syncConfigToHistory,
} from '@/lib/urlConfig';
import type { MachineConfigState, SiteConfig } from '@/types/config';

export default function App() {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [config, setConfig] = useState<MachineConfigState>(() =>
    parseConfigFromSearch(window.location.search),
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const mainRef = useRef<HTMLElement>(null);

  // Hydrate live pricing, contacts, legal details & integration URLs from public/site-config.json
  useEffect(() => {
    let cancelled = false;
    fetch(`${import.meta.env.BASE_URL}site-config.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Partial<SiteConfig> | null) => {
        if (cancelled || !data) return;
        setSiteConfig((prev) => ({
          ...prev,
          ...data,
          brand: { ...prev.brand, ...data.brand },
          pricing: { ...prev.pricing, ...data.pricing },
          options: { ...prev.options, ...data.options },
          contacts: { ...prev.contacts, ...data.contacts },
          legal: { ...prev.legal, ...data.legal },
          integrations: { ...prev.integrations, ...data.integrations },
        }));
      })
      .catch(() => {
        // Default embedded config keeps the page 100% operational offline
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Optional Yandex Metrika loader when configured in public/site-config.json
  useEffect(() => {
    const rawId = siteConfig.integrations.yandexMetrikaId.trim();
    if (!rawId || !/^\d+$/.test(rawId)) return;
    const counterId = Number(rawId);
    const w = window as unknown as Record<string, unknown>;
    if (w.__kraftYmLoaded) return;
    w.__kraftYmLoaded = true;

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://mc.yandex.ru/metrika/tag.js';
    script.onload = () => {
      const ym = w.ym as ((id: number, action: string, opts: Record<string, unknown>) => void) | undefined;
      ym?.(counterId, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true });
    };
    document.head.appendChild(script);
  }, [siteConfig.integrations.yandexMetrikaId]);

  // Listen to prefers-reduced-motion changes
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (ev: MediaQueryListEvent) => setReducedMotion(ev.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Sync 3D configuration into URL query params without polluting browser history
  useEffect(() => {
    syncConfigToHistory(config);
  }, [config]);

  // Single subtle orchestrated page-load entrance via GSAP matchMedia (compositor-only, respects reduced motion)
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(
      { reduceMotion: '(prefers-reduced-motion: reduce)' },
      (context) => {
        if (context.conditions?.reduceMotion || !mainRef.current) return;
        gsap.fromTo(
          mainRef.current,
          { opacity: 0.94, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            onComplete: () => gsap.ticker.sleep(),
          },
        );
      },
      mainRef,
    );
    return () => mm.revert();
  }, []);

  const handleChangeConfig = useCallback((patch: Partial<MachineConfigState>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const { totalPrice, totalWeight, totalLeadDays } = useMemo(() => {
    const bodyOpt =
      siteConfig.options.body.find((o) => o.id === config.body) ?? siteConfig.options.body[0];
    const sideOpt =
      siteConfig.options.sidePanels.find((o) => o.id === config.sidePanel) ??
      siteConfig.options.sidePanels[0];
    const hwOpt =
      siteConfig.options.hardware.find((o) => o.id === config.hardware) ??
      siteConfig.options.hardware[0];

    const price =
      siteConfig.pricing.basePriceRub +
      bodyOpt.priceDelta +
      sideOpt.priceDelta +
      hwOpt.priceDelta +
      siteConfig.pricing.engravingPriceRub;

    const weight =
      siteConfig.pricing.baseWeightKg +
      bodyOpt.weightDelta +
      sideOpt.weightDelta +
      hwOpt.weightDelta;

    const leadDays =
      siteConfig.pricing.baseLeadDays +
      Math.max(bodyOpt.leadDaysDelta, sideOpt.leadDaysDelta, hwOpt.leadDaysDelta);

    return { totalPrice: price, totalWeight: weight, totalLeadDays: leadDays };
  }, [siteConfig, config.body, config.sidePanel, config.hardware]);

  const handleShareConfig = useCallback(async (): Promise<boolean> => {
    const url = buildShareUrl(config);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        return true;
      }
    } catch {
      // Fallback below
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }, [config]);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Header
        siteConfig={siteConfig}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={setMobileMenuOpen}
      />

      <main ref={mainRef}>
        <HeroConfigurator
          siteConfig={siteConfig}
          config={config}
          onChangeConfig={handleChangeConfig}
          totalPrice={totalPrice}
          totalWeight={totalWeight}
          totalLeadDays={totalLeadDays}
          reducedMotion={reducedMotion}
          onShareConfig={handleShareConfig}
        />

        <EngineeringSection />

        <ProductionSection />

        <OrderSection
          siteConfig={siteConfig}
          config={config}
          totalPrice={totalPrice}
          totalWeight={totalWeight}
          totalLeadDays={totalLeadDays}
          onOpenPrivacy={() => setPrivacyOpen(true)}
          onShareConfig={handleShareConfig}
        />
      </main>

      <Footer siteConfig={siteConfig} onOpenPrivacy={() => setPrivacyOpen(true)} />

      <CookieBanner onOpenPrivacy={() => setPrivacyOpen(true)} />

      <PrivacyModal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        siteConfig={siteConfig}
      />
    </div>
  );
}
