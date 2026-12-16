export type BodyFinishId = 'brushed_alu' | 'matte_graphite' | 'ceramic_ivory';
export type SidePanelId = 'american_walnut' | 'forged_carbon' | 'thermo_ash';
export type HardwareFinishId = 'matte_brass' | 'stainless_steel' | 'black_titanium';
export type CameraPresetId = 'overview' | 'exploded' | 'gauge' | 'engraving';

export interface OptionSpec<T extends string = string> {
  id: T;
  label: string;
  shortLabel: string;
  spec: string;
  swatch: string;
  priceDelta: number;
  weightDelta: number;
  leadDaysDelta: number;
}

export interface SiteConfig {
  brand: {
    name: string;
    tagline: string;
    sku: string;
    canonicalUrl: string;
    currency: string;
  };
  pricing: {
    basePriceRub: number;
    baseWeightKg: number;
    baseLeadDays: number;
    engravingPriceRub: number;
  };
  options: {
    body: OptionSpec<BodyFinishId>[];
    sidePanels: OptionSpec<SidePanelId>[];
    hardware: OptionSpec<HardwareFinishId>[];
  };
  contacts: {
    telegramHandle: string;
    telegramUrl: string;
    whatsappDisplay: string;
    whatsappUrl: string;
    phoneDisplay: string;
    phoneHref: string;
    email: string;
    city: string;
  };
  legal: {
    companyName: string;
    inn: string;
    ogrn: string;
    kpp: string;
    address: string;
    privacyEmail: string;
    policyUpdated: string;
  };
  integrations: {
    webhookUrl: string;
    telegramProxyUrl: string;
    yandexMetrikaId: string;
  };
}

export interface MachineConfigState {
  body: BodyFinishId;
  sidePanel: SidePanelId;
  hardware: HardwareFinishId;
  engraving: string;
}

export interface EngineeringPin {
  id: string;
  code: string;
  title: string;
  metric: string;
  summary: string;
  detail: string;
  position: [number, number, number];
}

export interface LiveTelemetry {
  pressureBar: number;
  tempC: number;
  elapsedSec: number;
  phase: 'idle' | 'preinfusion' | 'extraction' | 'done';
}
