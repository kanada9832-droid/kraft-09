import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Flame,
  Gauge,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  Square,
  Type,
  X,
} from 'lucide-react';
import { CanvasErrorBoundary } from '@/components/CanvasErrorBoundary';
import { ENGINEERING_PINS } from '@/data/defaults';
import { sanitizeEngraving } from '@/lib/urlConfig';
import { cn, formatKg, formatLeadDays, formatRub, formatRubDelta } from '@/lib/utils';
import { StudioScene } from '@/three/StudioScene';
import type {
  BodyFinishId,
  CameraPresetId,
  HardwareFinishId,
  LiveTelemetry,
  MachineConfigState,
  OptionSpec,
  SidePanelId,
  SiteConfig,
} from '@/types/config';

interface HeroConfiguratorProps {
  siteConfig: SiteConfig;
  config: MachineConfigState;
  onChangeConfig: (patch: Partial<MachineConfigState>) => void;
  totalPrice: number;
  totalWeight: number;
  totalLeadDays: number;
  reducedMotion: boolean;
  onShareConfig: () => Promise<boolean>;
}

const PRESET_BUTTONS: { id: CameraPresetId; label: string; icon: typeof Eye }[] = [
  { id: 'overview', label: 'Общий вид', icon: Eye },
  { id: 'exploded', label: 'Взрыв-схема', icon: Layers },
  { id: 'gauge', label: 'Манометр', icon: Gauge },
  { id: 'engraving', label: 'Гравировка', icon: Type },
];

function SwatchGroup<T extends string>({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: OptionSpec<T>[];
  value: T;
  onChange: (next: T) => void;
}) {
  const activeOpt = options.find((o) => o.id === value) ?? options[0];

  return (
    <fieldset className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <legend className="text-[13px] font-bold text-foreground">{title}</legend>
        <span className="truncate text-[11px] text-muted-foreground">{activeOpt.spec}</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {options.map((opt) => {
          const selected = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.id)}
              className={cn(
                'group flex min-h-[54px] flex-col justify-between rounded-md border p-2 text-left transition-colors duration-150 cursor-pointer',
                selected
                  ? 'border-foreground bg-foreground text-surface'
                  : 'border-border bg-background/70 text-foreground hover:border-border-strong hover:bg-background',
              )}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 rounded-full border',
                    selected ? 'border-surface/50' : 'border-foreground/25',
                  )}
                  style={{ backgroundColor: opt.swatch }}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'font-mono text-[10px] tabular-nums leading-none',
                    selected ? 'text-surface/80' : 'text-muted-foreground',
                  )}
                >
                  {formatRubDelta(opt.priceDelta)}
                </span>
              </div>
              <span className="mt-1.5 text-[12px] font-semibold leading-tight">
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function HeroConfigurator({
  siteConfig,
  config,
  onChangeConfig,
  totalPrice,
  totalWeight,
  totalLeadDays,
  reducedMotion,
  onShareConfig,
}: HeroConfiguratorProps) {
  const [preset, setPreset] = useState<CameraPresetId>('overview');
  const [zoomStep, setZoomStep] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [isBrewing, setIsBrewing] = useState(false);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
    pressureBar: 0,
    tempC: 93.2,
    elapsedSec: 0,
    phase: 'idle',
  });

  const [isViewportVisible, setIsViewportVisible] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(
    () => (typeof document === 'undefined' ? true : !document.hidden),
  );

  const sectionRef = useRef<HTMLElement | null>(null);
  const overlayPortalRef = useRef<HTMLDivElement | null>(null);

  // Pause 3D rendering completely when #configurator scrolls out of viewport or tab is hidden
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsViewportVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.01 },
    );
    observer.observe(el);

    const onVisibility = () => setIsTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const isSceneActive = isViewportVisible && isTabVisible;

  const selectedPin = useMemo(
    () => ENGINEERING_PINS.find((p) => p.id === selectedPinId) ?? null,
    [selectedPinId],
  );

  const handleSelectPreset = useCallback((next: CameraPresetId) => {
    setPreset(next);
    setZoomStep(0);
    if (next !== 'exploded') {
      setSelectedPinId(null);
    }
    if (next === 'exploded') {
      setIsBrewing(false);
    }
  }, []);

  const handleToggleBrew = useCallback(() => {
    setIsBrewing((prev) => {
      const next = !prev;
      if (next && preset === 'exploded') {
        setPreset('overview');
        setSelectedPinId(null);
      }
      return next;
    });
  }, [preset]);

  const handleBrewComplete = useCallback(() => {
    // Keep final shot state briefly, then let user restart cleanly
    window.setTimeout(() => {
      setIsBrewing(false);
    }, 1800);
  }, []);

  const handleShareClick = useCallback(async () => {
    const ok = await onShareConfig();
    if (ok) {
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2600);
    }
  }, [onShareConfig]);

  const shotTimerLabel = `00:${String(Math.floor(telemetry.elapsedSec)).padStart(2, '0')}`;

  return (
    <section
      ref={sectionRef}
      id="configurator"
      aria-label="Интерактивный 3D-конфигуратор KRAFT 09"
      className="border-b border-border bg-background lg:h-[calc(100dvh-52px)] lg:min-h-[670px] lg:max-h-[860px]"
    >
      <div className="mx-auto grid h-full max-w-[1600px] grid-cols-1 lg:grid-cols-[minmax(0,62%)_minmax(0,38%)]">
        {/* LEFT COLUMN (~62%): 3D Studio Viewport */}
        <div className="flex flex-col lg:relative lg:h-full lg:overflow-hidden">
          <div className="studio-cyclorama relative h-[350px] w-full overflow-hidden sm:h-[440px] lg:h-full lg:flex-1">
            {/* Subtle technical CAD grid overlay inside studio viewport */}
            <div className="studio-grid-bg pointer-events-none absolute inset-0 opacity-65" aria-hidden="true" />

            {/* 3D Canvas */}
            <div className="relative h-full w-full">
              <CanvasErrorBoundary>
                <StudioScene
                  config={config}
                  preset={preset}
                  zoomStep={zoomStep}
                  resetSignal={resetSignal}
                  isBrewing={isBrewing}
                  isVisible={isSceneActive}
                  reducedMotion={reducedMotion}
                  selectedPinId={selectedPinId}
                  onSelectPin={setSelectedPinId}
                  onBrewComplete={handleBrewComplete}
                  onTelemetryUpdate={setTelemetry}
                  overlayPortalRef={overlayPortalRef}
                />
              </CanvasErrorBoundary>

              {/* Fixed DOM portal container for Drei <Html> 3D pins */}
              <div
                ref={overlayPortalRef}
                className="pointer-events-none absolute inset-0 overflow-hidden"
              />
            </div>

            {/* Top-left live telemetry HUD */}
            <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5 sm:left-4 sm:top-4">
              <div className="flex items-center gap-2 rounded-md border border-border bg-surface/90 px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-foreground backdrop-blur-sm">
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    isBrewing ? 'bg-accent animate-pulse' : 'bg-success',
                  )}
                  aria-hidden="true"
                />
                <span>{telemetry.tempC.toFixed(1)} °C</span>
                <span className="text-border-strong" aria-hidden="true">
                  |
                </span>
                <span className={cn(isBrewing && 'font-semibold text-accent')}>
                  {telemetry.pressureBar.toFixed(1)} bar
                </span>
                {isBrewing && (
                  <>
                    <span className="text-border-strong" aria-hidden="true">
                      |
                    </span>
                    <span className="font-semibold text-foreground">{shotTimerLabel}</span>
                  </>
                )}
              </div>
              <div className="hidden rounded-md border border-border bg-surface/85 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground backdrop-blur-sm sm:block">
                Потяните для вращения 360°
              </div>
            </div>

            {/* Top-right single-pointer zoom & camera reset controls (WCAG 2.2 2.5.7) */}
            <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-md border border-border bg-surface/90 p-1 backdrop-blur-sm sm:right-4 sm:top-4">
              <button
                type="button"
                onClick={() => setZoomStep((s) => Math.max(-2, s - 1))}
                disabled={zoomStep <= -2}
                aria-label="Отдалить 3D-модель"
                className="inline-flex h-8 w-8 items-center justify-center rounded text-foreground transition-colors duration-150 hover:bg-background disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setZoomStep((s) => Math.min(3, s + 1))}
                disabled={zoomStep >= 3}
                aria-label="Приблизить 3D-модель"
                className="inline-flex h-8 w-8 items-center justify-center rounded text-foreground transition-colors duration-150 hover:bg-background disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoomStep(0);
                  setResetSignal((n) => n + 1);
                }}
                aria-label="Сбросить ракурс камеры"
                className="inline-flex h-8 w-8 items-center justify-center rounded text-foreground transition-colors duration-150 hover:bg-background cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Floating Engineering Proof Card for clicked 3D pin in Exploded View */}
            {preset === 'exploded' && selectedPin && (
              <aside
                aria-label={`Инженерная карточка: ${selectedPin.title}`}
                className="absolute bottom-3 left-3 right-3 z-20 max-w-[360px] rounded-lg border border-border-strong bg-surface/96 p-3.5 shadow-lg backdrop-blur-md lg:bottom-[72px] lg:left-4 lg:right-auto"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-accent px-1.5 py-0.5 font-mono text-[11px] font-semibold text-accent-foreground">
                      [{selectedPin.code}]
                    </span>
                    <span className="font-mono text-[12px] font-semibold text-foreground">
                      {selectedPin.metric}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPinId(null)}
                    aria-label="Закрыть карточку узла"
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <h3 className="mt-2 text-[14px] font-bold leading-snug text-foreground">
                  {selectedPin.title}
                </h3>
                <p className="mt-1 text-[12px] font-medium leading-relaxed text-foreground/90">
                  {selectedPin.summary}
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                  {selectedPin.detail}
                </p>
              </aside>
            )}

            {preset === 'exploded' && !selectedPin && (
              <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-md border border-border bg-surface/92 px-3 py-1.5 text-[12px] text-foreground backdrop-blur-sm lg:bottom-[70px] lg:left-4">
                Выберите пин <span className="font-mono font-semibold text-accent">[01]–[05]</span> на
                узлах, чтобы открыть инженерные допуски
              </div>
            )}
          </div>

          {/* Camera Presets + Accent Test-Brew Dock: below canvas on mobile (zero overlap!), floating bottom overlay on desktop */}
          <div className="z-20 flex flex-col gap-2 border-t border-border bg-surface/95 p-3 lg:absolute lg:inset-x-4 lg:bottom-3.5 lg:flex-row lg:items-center lg:justify-between lg:border-t-0 lg:bg-transparent lg:p-0">
            <div
              role="tablist"
              aria-label="Ракурсы 3D-камеры"
              className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-background/80 p-1 lg:flex lg:flex-wrap lg:items-center lg:bg-surface/92 lg:backdrop-blur-md"
            >
              {PRESET_BUTTONS.map(({ id, label, icon: Icon }) => {
                const active = preset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectPreset(id)}
                    className={cn(
                      'inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-2.5 text-[12px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap sm:px-3',
                      active
                        ? 'bg-foreground text-surface'
                        : 'text-foreground/80 hover:bg-surface hover:text-foreground lg:hover:bg-background',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleToggleBrew}
              aria-pressed={isBrewing}
              className={cn(
                'inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-[13px] font-bold tracking-[-0.01em] transition-colors duration-150 cursor-pointer whitespace-nowrap lg:w-auto',
                isBrewing
                  ? 'bg-foreground text-surface hover:bg-foreground/90'
                  : 'bg-accent text-accent-foreground hover:bg-accent-hover',
              )}
            >
              {isBrewing ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span className="font-mono tabular-nums">Стоп · {shotTimerLabel}</span>
                </>
              ) : (
                <>
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  <span>Тест-пролив 9 бар</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN (~38%): Precision Configurator Panel */}
        <div className="flex flex-col justify-between border-t border-border bg-surface px-4 py-4 sm:px-6 lg:h-full lg:border-l lg:border-t-0 lg:px-6 lg:py-4">
          <div className="space-y-3.5">
            {/* Title + Live Summary Telemetry */}
            <div className="border-b border-border pb-3">
              <div className="flex items-baseline justify-between gap-3">
                <h1
                  translate="no"
                  className="text-[26px] font-extrabold leading-none tracking-[-0.03em] text-foreground sm:text-[30px]"
                >
                  {siteConfig.brand.name}
                </h1>
                <span className="font-mono text-[22px] font-semibold leading-none tabular-nums text-foreground sm:text-[24px]">
                  {formatRub(totalPrice)}
                </span>
              </div>
              <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground">
                {siteConfig.brand.tagline}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                <span>
                  Масса: <strong className="font-semibold text-foreground">{formatKg(totalWeight)}</strong>
                </span>
                <span>
                  Сборка:{' '}
                  <strong className="font-semibold text-foreground">
                    {formatLeadDays(totalLeadDays)}
                  </strong>
                </span>
                <span>
                  Давление: <strong className="font-semibold text-foreground">9,0 бар</strong>
                </span>
              </div>
            </div>

            {/* 3 Tactile Material Swatch Groups */}
            <SwatchGroup<BodyFinishId>
              title="Корпус"
              options={siteConfig.options.body}
              value={config.body}
              onChange={(body) => onChangeConfig({ body })}
            />

            <SwatchGroup<SidePanelId>
              title="Боковые панели"
              options={siteConfig.options.sidePanels}
              value={config.sidePanel}
              onChange={(sidePanel) => onChangeConfig({ sidePanel })}
            />

            <SwatchGroup<HardwareFinishId>
              title="Фурнитура и группа"
              options={siteConfig.options.hardware}
              value={config.hardware}
              onChange={(hardware) => onChangeConfig({ hardware })}
            />

            {/* Real-time Laser Engraving Field (font-size >= 16px for iOS Safari) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="engraving-input"
                  className="text-[13px] font-bold text-foreground"
                >
                  Лазерная гравировка на корпусе
                </label>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSelectPreset('engraving')}
                    className="text-[11px] font-semibold text-accent underline-offset-4 hover:underline cursor-pointer"
                  >
                    Показать шильдик
                  </button>
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {config.engraving.length}/16
                  </span>
                </div>
              </div>
              <input
                id="engraving-input"
                name="engraving"
                type="text"
                maxLength={16}
                autoComplete="off"
                spellCheck={false}
                value={config.engraving}
                onChange={(e) => onChangeConfig({ engraving: sanitizeEngraving(e.target.value) })}
                placeholder="Например: KRAFT 09…"
                className="h-11 w-full rounded-md border border-border-strong bg-background px-3 font-mono text-[16px] font-medium uppercase tracking-[0.04em] text-foreground placeholder:normal-case placeholder:tracking-normal placeholder:text-muted-foreground/70 focus-visible:border-accent"
              />
            </div>

            {/* Compact verified engineering specs strip right above CTA */}
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-background/60 p-2.5 font-mono text-[11px] tabular-nums sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
              <div>
                <div className="text-muted-foreground">ЧПУ рамы</div>
                <div className="font-semibold text-foreground">±0,05 мм</div>
              </div>
              <div>
                <div className="text-muted-foreground">PID-контур</div>
                <div className="font-semibold text-foreground">±0,1 °C</div>
              </div>
              <div>
                <div className="text-muted-foreground">Помпа</div>
                <div className="font-semibold text-foreground">42 дБ</div>
              </div>
              <div>
                <div className="text-muted-foreground">Гарантия</div>
                <div className="font-semibold text-foreground">5 лет</div>
              </div>
            </div>
          </div>

          {/* Primary & Secondary Action Buttons */}
          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-3.5 sm:flex-row">
            <a
              href="#order"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-md bg-accent px-4 text-[14px] font-bold text-accent-foreground transition-colors duration-150 hover:bg-accent-hover whitespace-nowrap"
            >
              Оформить предзаказ
            </a>
            <button
              type="button"
              onClick={handleShareClick}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border-strong bg-background px-4 text-[13px] font-semibold text-foreground transition-colors duration-150 hover:bg-foreground hover:text-surface cursor-pointer whitespace-nowrap"
            >
              {shareCopied ? (
                <>
                  <Check className="h-4 w-4 text-success" aria-hidden="true" />
                  <span>Ссылка скопирована</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>Поделиться сборкой</span>
                </>
              )}
            </button>
          </div>
          <div className="sr-only" aria-live="polite">
            {shareCopied ? 'Ссылка с параметрами вашей 3D-сборки скопирована в буфер обмена.' : ''}
          </div>
        </div>
      </div>
    </section>
  );
}
