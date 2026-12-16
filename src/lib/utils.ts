import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const rubFormatter = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 0,
});

const weightFormatter = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatRub(amount: number): string {
  return `${rubFormatter.format(amount)}\u00A0₽`;
}

export function formatRubDelta(delta: number): string {
  if (delta === 0) return 'в базе';
  return `+${rubFormatter.format(delta)}\u00A0₽`;
}

export function formatKg(kg: number): string {
  return `${weightFormatter.format(kg)}\u00A0кг`;
}

export function formatLeadDays(days: number): string {
  const mod10 = days % 10;
  const mod100 = days % 100;
  if (mod10 === 1 && mod100 !== 11) return `${days}\u00A0день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${days}\u00A0дня`;
  return `${days}\u00A0дней`;
}
