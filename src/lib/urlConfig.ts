import { DEFAULT_MACHINE_STATE } from '@/data/defaults';
import type {
  BodyFinishId,
  HardwareFinishId,
  MachineConfigState,
  SidePanelId,
} from '@/types/config';

const VALID_BODY: readonly BodyFinishId[] = ['brushed_alu', 'matte_graphite', 'ceramic_ivory'];
const VALID_SIDE: readonly SidePanelId[] = ['american_walnut', 'forged_carbon', 'thermo_ash'];
const VALID_HARDWARE: readonly HardwareFinishId[] = [
  'matte_brass',
  'stainless_steel',
  'black_titanium',
];

export function sanitizeEngraving(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, ' ').slice(0, 16);
}

export function parseConfigFromSearch(search: string): MachineConfigState {
  const params = new URLSearchParams(search);
  const bodyParam = params.get('body') as BodyFinishId | null;
  const sideParam = params.get('side') as SidePanelId | null;
  const hwParam = params.get('hw') as HardwareFinishId | null;
  const engParam = params.get('eng');

  return {
    body: bodyParam && VALID_BODY.includes(bodyParam) ? bodyParam : DEFAULT_MACHINE_STATE.body,
    sidePanel:
      sideParam && VALID_SIDE.includes(sideParam) ? sideParam : DEFAULT_MACHINE_STATE.sidePanel,
    hardware:
      hwParam && VALID_HARDWARE.includes(hwParam) ? hwParam : DEFAULT_MACHINE_STATE.hardware,
    engraving: engParam !== null ? sanitizeEngraving(engParam) : DEFAULT_MACHINE_STATE.engraving,
  };
}

export function buildShareUrl(state: MachineConfigState): string {
  const url = new URL(window.location.href);
  url.searchParams.set('body', state.body);
  url.searchParams.set('side', state.sidePanel);
  url.searchParams.set('hw', state.hardware);
  url.searchParams.set('eng', sanitizeEngraving(state.engraving));
  url.hash = '';
  return url.toString();
}

export function syncConfigToHistory(state: MachineConfigState): void {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('body', state.body);
    url.searchParams.set('side', state.sidePanel);
    url.searchParams.set('hw', state.hardware);
    url.searchParams.set('eng', sanitizeEngraving(state.engraving));
    window.history.replaceState(null, '', url.toString());
  } catch {
    // Ignore history API restrictions in sandboxed environments
  }
}
