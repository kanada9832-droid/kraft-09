import { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  Send,
} from 'lucide-react';
import { buildShareUrl } from '@/lib/urlConfig';
import { cn, formatKg, formatLeadDays, formatRub } from '@/lib/utils';
import type { MachineConfigState, SiteConfig } from '@/types/config';

type ContactChannel = 'telegram' | 'phone' | 'email';

interface OrderSectionProps {
  siteConfig: SiteConfig;
  config: MachineConfigState;
  totalPrice: number;
  totalWeight: number;
  totalLeadDays: number;
  onOpenPrivacy: () => void;
  onShareConfig: () => Promise<boolean>;
}

interface FormErrors {
  name?: string;
  contact?: string;
  consent?: string;
}

const CHANNEL_META: Record<
  ContactChannel,
  {
    label: string;
    fieldLabel: string;
    placeholder: string;
    inputType: 'text' | 'tel' | 'email';
    inputMode: 'text' | 'tel' | 'email';
    autoComplete: string;
  }
> = {
  telegram: {
    label: 'Telegram',
    fieldLabel: 'Ник в Telegram',
    placeholder: '@username…',
    inputType: 'text',
    inputMode: 'text',
    autoComplete: 'off',
  },
  phone: {
    label: 'Телефон',
    fieldLabel: 'Номер телефона',
    placeholder: '+7 (999) 123-45-67…',
    inputType: 'tel',
    inputMode: 'tel',
    autoComplete: 'tel',
  },
  email: {
    label: 'Email',
    fieldLabel: 'Электронная почта',
    placeholder: 'name@company.ru…',
    inputType: 'email',
    inputMode: 'email',
    autoComplete: 'email',
  },
};

export function OrderSection({
  siteConfig,
  config,
  totalPrice,
  totalWeight,
  totalLeadDays,
  onOpenPrivacy,
  onShareConfig,
}: OrderSectionProps) {
  const [channel, setChannel] = useState<ContactChannel>('telegram');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [comment, setComment] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    mode: 'live' | 'demo';
    orderRef: string;
    message: string;
  } | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);

  const bodyOption =
    siteConfig.options.body.find((o) => o.id === config.body) ?? siteConfig.options.body[0];
  const sideOption =
    siteConfig.options.sidePanels.find((o) => o.id === config.sidePanel) ??
    siteConfig.options.sidePanels[0];
  const hwOption =
    siteConfig.options.hardware.find((o) => o.id === config.hardware) ??
    siteConfig.options.hardware[0];

  const engravingDisplay = config.engraving.trim() || 'KRAFT 09 (базовая)';

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (name.trim().length < 2) {
      next.name = 'Укажите ваше имя или название кофейни (от 2 символов).';
    }

    const val = contact.trim();
    if (!val) {
      next.contact = 'Укажите контакт для расчёта и согласования спецификации.';
    } else if (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      next.contact = 'Проверьте формат адреса, например name@company.ru.';
    } else if (channel === 'phone' && val.replace(/\D/g, '').length < 10) {
      next.contact = 'Введите полный номер телефона (минимум 10 цифр).';
    } else if (channel === 'telegram' && val.replace(/^@/, '').length < 3) {
      next.contact = 'Укажите корректный ник Telegram, например @username.';
    }

    if (!consent) {
      next.consent = 'Подтвердите согласие на обработку персональных данных по 152-ФЗ.';
    }
    return next;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Anti-spam honeypot check
    if (honeypot.trim().length > 0) {
      return;
    }

    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.contact) contactRef.current?.focus();
      else if (nextErrors.consent) consentRef.current?.focus();
      return;
    }

    setSubmitting(true);

    const shareUrl = buildShareUrl(config);
    const orderRef = `KRF-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const payload = {
      orderRef,
      createdAt: new Date().toISOString(),
      customer: {
        name: name.trim(),
        channel,
        contact: contact.trim(),
        comment: comment.trim(),
        consent152Fz: consent,
      },
      configuration: {
        sku: siteConfig.brand.sku,
        body: bodyOption.label,
        sidePanel: sideOption.label,
        hardware: hwOption.label,
        engraving: engravingDisplay,
        totalPriceRub: totalPrice,
        weightKg: totalWeight,
        leadDays: totalLeadDays,
        configUrl: shareUrl,
      },
    };

    const endpoint =
      siteConfig.integrations.webhookUrl.trim() ||
      siteConfig.integrations.telegramProxyUrl.trim();

    try {
      if (endpoint) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setSubmitResult({
          mode: 'live',
          orderRef,
          message:
            'Заявка с параметрами вашей 3D-сборки отправлена в мастерскую. Инженер свяжется по выбранному каналу в течение рабочего дня.',
        });
      } else {
        await new Promise((r) => window.setTimeout(r, 420));
        setSubmitResult({
          mode: 'demo',
          orderRef,
          message:
            'Демо-режим: спецификация сформирована без внешней отправки (укажите webhookUrl или telegramProxyUrl в public/site-config.json для боевой интеграции).',
        });
      }
    } catch {
      setSubmitResult({
        mode: 'demo',
        orderRef,
        message:
          'Внешний шлюз недоступен, заявка сохранена локально в демо-режиме. Вы можете продублировать ссылку на сборку напрямую в Telegram или WhatsApp.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyBuildLink = async () => {
    const ok = await onShareConfig();
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    }
  };

  const channelInfo = CHANNEL_META[channel];

  return (
    <section id="order" className="border-b border-border bg-background py-14 sm:py-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-balance text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-foreground sm:text-[36px]">
            Предзаказ и запрос для кофейни
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Параметры вашей текущей 3D-сборки уже прикреплены к заявке. Для B2B-проектов и
            спешелти-кофеен готовим договор поставки с НДС и схему подключения к водопроводу.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: Live 3D Configuration Summary + Full-Width Messengers */}
          <div className="flex flex-col justify-between gap-6 lg:col-span-5">
            <div className="rounded-xl border border-border bg-surface p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-3 border-b border-border pb-4">
                <div>
                  <h3 className="text-[17px] font-bold text-foreground">Ваша 3D-сборка</h3>
                  <p translate="no" className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                    {siteConfig.brand.sku}
                  </p>
                </div>
                <span className="font-mono text-[22px] font-semibold tabular-nums text-foreground">
                  {formatRub(totalPrice)}
                </span>
              </div>

              <dl className="mt-4 space-y-3 text-[14px]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Корпус</dt>
                  <dd className="flex items-center gap-2 text-right font-semibold text-foreground">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-foreground/25"
                      style={{ backgroundColor: bodyOption.swatch }}
                      aria-hidden="true"
                    />
                    <span>{bodyOption.label}</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Боковые панели</dt>
                  <dd className="flex items-center gap-2 text-right font-semibold text-foreground">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-foreground/25"
                      style={{ backgroundColor: sideOption.swatch }}
                      aria-hidden="true"
                    />
                    <span>{sideOption.label}</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Фурнитура и группа</dt>
                  <dd className="flex items-center gap-2 text-right font-semibold text-foreground">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-foreground/25"
                      style={{ backgroundColor: hwOption.swatch }}
                      aria-hidden="true"
                    />
                    <span>{hwOption.label}</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Лазерная гравировка</dt>
                  <dd className="font-mono text-[13px] font-semibold uppercase text-foreground">
                    {engravingDisplay}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 font-mono text-[12px] tabular-nums">
                  <dt className="font-sans text-[13px] text-muted-foreground">
                    Масса / срок сборки
                  </dt>
                  <dd className="font-semibold text-foreground">
                    {formatKg(totalWeight)} · {formatLeadDays(totalLeadDays)}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={handleCopyBuildLink}
                className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-md border border-border-strong bg-background px-4 text-[13px] font-semibold text-foreground transition-colors duration-150 hover:bg-foreground hover:text-surface cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4 text-success" aria-hidden="true" />
                    <span>Ссылка на конфиг скопирована</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Скопировать ссылку на эту сборку</span>
                  </>
                )}
              </button>
            </div>

            {/* Direct Full-Width Messenger Contacts — zero truncation on Telegram handle & WhatsApp number */}
            <div className="rounded-xl border border-border bg-surface p-5 sm:p-6">
              <h3 className="text-[16px] font-bold text-foreground">
                Прямая связь с инженером мастерской
              </h3>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Ответим по срокам серии, образцам шпона и подключению в кофейне.
              </p>
              <div className="mt-4 flex flex-col gap-2.5">
                <a
                  href={siteConfig.contacts.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-lg border border-border-strong bg-background px-4 py-3 text-[14px] font-semibold text-foreground transition-colors duration-150 hover:border-foreground hover:bg-foreground hover:text-surface"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Send className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span>Написать в Telegram</span>
                  </span>
                  <span translate="no" className="font-mono text-[13px] whitespace-nowrap">
                    {siteConfig.contacts.telegramHandle}
                  </span>
                </a>

                <a
                  href={siteConfig.contacts.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-lg border border-border-strong bg-background px-4 py-3 text-[14px] font-semibold text-foreground transition-colors duration-150 hover:border-foreground hover:bg-foreground hover:text-surface"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <MessageCircle className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>Написать в WhatsApp</span>
                  </span>
                  <span className="font-mono text-[13px] whitespace-nowrap">
                    {siteConfig.contacts.whatsappDisplay}
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Preorder / B2B Form */}
          <div className="rounded-xl border border-border bg-surface p-5 sm:p-7 lg:col-span-7">
            {submitResult ? (
              <div role="status" aria-live="polite" className="flex h-full flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-3 py-1.5 font-mono text-[12px] font-semibold text-success">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Заявка {submitResult.orderRef} зафиксирована</span>
                  </div>
                  <h3 className="mt-4 text-[22px] font-extrabold tracking-[-0.02em] text-foreground">
                    Спецификация KRAFT 09 принята
                  </h3>
                  <p className="mt-2.5 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
                    {submitResult.message}
                  </p>

                  <div className="mt-6 rounded-lg border border-border bg-background p-4 font-mono text-[12px] leading-relaxed text-foreground">
                    <div>
                      Сборка: {bodyOption.label} / {sideOption.label} / {hwOption.label}
                    </div>
                    <div>Гравировка: {engravingDisplay}</div>
                    <div>
                      Итого: {formatRub(totalPrice)} · {formatLeadDays(totalLeadDays)}
                    </div>
                    <div>
                      Контакт ({channelInfo.label}): {contact}
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitResult(null);
                      setComment('');
                    }}
                    className="inline-flex h-11 items-center justify-center rounded-md border border-border-strong bg-background px-5 text-[14px] font-semibold text-foreground transition-colors duration-150 hover:bg-foreground hover:text-surface cursor-pointer"
                  >
                    Отправить ещё одну конфигурацию
                  </button>
                </div>
              </div>
            ) : (
              <form method="post" noValidate onSubmit={handleSubmit} className="space-y-5">
                {/* Honeypot anti-spam trap */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="company-website-hp">Сайт компании</label>
                  <input
                    id="company-website-hp"
                    name="company_website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {/* Preferred contact channel selector */}
                <fieldset>
                  <legend className="text-[13px] font-bold text-foreground">
                    Удобный канал связи
                  </legend>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(['telegram', 'phone', 'email'] as ContactChannel[]).map((ch) => {
                      const active = channel === ch;
                      return (
                        <button
                          key={ch}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setChannel(ch);
                            setErrors((prev) => ({ ...prev, contact: undefined }));
                          }}
                          className={cn(
                            'flex h-11 items-center justify-center rounded-md border text-[14px] font-semibold transition-colors duration-150 cursor-pointer',
                            active
                              ? 'border-foreground bg-foreground text-surface'
                              : 'border-border-strong bg-background text-foreground hover:border-foreground',
                          )}
                        >
                          {CHANNEL_META[ch].label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="order-name"
                      className="block text-[13px] font-bold text-foreground"
                    >
                      Имя или название кофейни
                    </label>
                    <input
                      ref={nameRef}
                      id="order-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'order-name-error' : undefined}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                      }}
                      placeholder="Алексей / Кофейня Север…"
                      className={cn(
                        'mt-1.5 h-12 w-full rounded-md border bg-background px-3.5 text-[16px] text-foreground placeholder:text-muted-foreground/70',
                        errors.name ? 'border-destructive' : 'border-border-strong',
                      )}
                    />
                    {errors.name && (
                      <p
                        id="order-name-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-destructive"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{errors.name}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="order-contact"
                      className="block text-[13px] font-bold text-foreground"
                    >
                      {channelInfo.fieldLabel}
                    </label>
                    <input
                      ref={contactRef}
                      id="order-contact"
                      name="contact"
                      type={channelInfo.inputType}
                      inputMode={channelInfo.inputMode}
                      autoComplete={channelInfo.autoComplete}
                      spellCheck={false}
                      required
                      aria-invalid={Boolean(errors.contact)}
                      aria-describedby={errors.contact ? 'order-contact-error' : undefined}
                      value={contact}
                      onChange={(e) => {
                        setContact(e.target.value);
                        if (errors.contact) setErrors((p) => ({ ...p, contact: undefined }));
                      }}
                      placeholder={channelInfo.placeholder}
                      className={cn(
                        'mt-1.5 h-12 w-full rounded-md border bg-background px-3.5 text-[16px] text-foreground placeholder:text-muted-foreground/70',
                        errors.contact ? 'border-destructive' : 'border-border-strong',
                      )}
                    />
                    {errors.contact && (
                      <p
                        id="order-contact-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-destructive"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{errors.contact}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="order-comment"
                    className="block text-[13px] font-bold text-foreground"
                  >
                    Комментарий к заказу или B2B-задаче{' '}
                    <span className="font-normal text-muted-foreground">(необязательно)</span>
                  </label>
                  <textarea
                    id="order-comment"
                    name="comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Нужен комплект подключения к магистрали, договор на юрлицо или доставка в Санкт-Петербург…"
                    className="mt-1.5 w-full resize-y rounded-md border border-border-strong bg-background px-3.5 py-2.5 text-[16px] leading-relaxed text-foreground placeholder:text-muted-foreground/70"
                  />
                </div>

                {/* Mandatory 152-FZ consent checkbox + clickable modal link */}
                <div>
                  <div className="flex items-start gap-3">
                    <input
                      ref={consentRef}
                      id="order-consent"
                      name="consent"
                      type="checkbox"
                      checked={consent}
                      aria-invalid={Boolean(errors.consent)}
                      aria-describedby={errors.consent ? 'order-consent-error' : undefined}
                      onChange={(e) => {
                        setConsent(e.target.checked);
                        if (errors.consent) setErrors((p) => ({ ...p, consent: undefined }));
                      }}
                      className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[#D94E28]"
                    />
                    <label
                      htmlFor="order-consent"
                      className="cursor-pointer text-[13px] leading-relaxed text-muted-foreground"
                    >
                      Даю согласие на обработку указанных персональных данных для расчёта и связи по
                      предзаказу в соответствии с{' '}
                      <button
                        type="button"
                        onClick={onOpenPrivacy}
                        className="font-semibold text-foreground underline decoration-border-strong underline-offset-4 transition-colors duration-150 hover:text-accent hover:decoration-accent cursor-pointer"
                      >
                        Политикой конфиденциальности (152-ФЗ)
                      </button>
                      .
                    </label>
                  </div>
                  {errors.consent && (
                    <p
                      id="order-consent-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-destructive"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.consent}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-accent px-6 text-[15px] font-bold text-accent-foreground transition-colors duration-150 hover:bg-accent-hover disabled:opacity-65 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Отправляем спецификацию…</span>
                      </>
                    ) : (
                      <span>Отправить предзаказ на {formatRub(totalPrice)}</span>
                    )}
                  </button>
                  <p className="text-[12px] text-muted-foreground">
                    Предоплата не списывается на сайте — сначала согласуем чертёж.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
