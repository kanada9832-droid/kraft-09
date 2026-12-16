import { useState } from 'react';
import {
  ENGINEERING_SPECS,
  PID_CHART_DATA,
  USE_CASE_COMPARISON,
} from '@/data/defaults';
import { cn } from '@/lib/utils';

const CHART_W = 680;
const CHART_H = 270;
const PAD = { top: 24, right: 24, bottom: 38, left: 48 };
const MIN_T = 90.0;
const MAX_T = 96.2;
const MAX_SEC = 130;

function mapX(sec: number): number {
  return PAD.left + (sec / MAX_SEC) * (CHART_W - PAD.left - PAD.right);
}

function mapY(temp: number): number {
  const norm = (temp - MIN_T) / (MAX_T - MIN_T);
  return CHART_H - PAD.bottom - norm * (CHART_H - PAD.top - PAD.bottom);
}

function buildPolyline(points: { x: number; y: number }[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export function EngineeringSection() {
  const [activeIndex, setActiveIndex] = useState<number>(5); // Shot #2 by default

  const kraftPoints = PID_CHART_DATA.map((d) => ({ x: mapX(d.sec), y: mapY(d.kraft) }));
  const hxPoints = PID_CHART_DATA.map((d) => ({ x: mapX(d.sec), y: mapY(d.hx) }));
  const activePoint = PID_CHART_DATA[activeIndex];

  const bandTop = mapY(93.3);
  const bandBottom = mapY(93.1);
  const yTicks = [91, 92, 93, 94, 95, 96];

  return (
    <section id="engineering" className="border-b border-border bg-background py-14 sm:py-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-balance text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-foreground sm:text-[36px]">
            Инженерные доказательства вместо общих слов
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Каждая KRAFT 09 проходит стендовый замер на проливе 3 чашек подряд. Ниже — реальные
            допуски рамы, температурная кривая двойного PID-контура и сравнение сценариев работы.
          </p>
        </div>

        {/* Row 1: Interactive PID Chart + Specs Table */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* PID Stability Chart */}
          <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 sm:p-6 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-[18px] font-bold tracking-[-0.015em] text-foreground">
                    Стабильность температуры PID на серии из 3 проливов
                  </h3>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    Уставка 93,2 °C · коридор допуска ±0,1 °C против теплообменника HX (±2,4 °C)
                  </p>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-foreground">
                    <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
                    KRAFT 09
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span
                      className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-muted-foreground"
                      aria-hidden="true"
                    />
                    Типовой HX
                  </span>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto">
                <svg
                  viewBox={`0 0 ${CHART_W} ${CHART_H}`}
                  role="img"
                  aria-label="График термостабильности PID KRAFT 09 ±0,1 градуса Цельсия на серии из трёх эспрессо"
                  className="h-auto w-full min-w-[480px]"
                >
                  {/* Horizontal gridlines + Y labels */}
                  {yTicks.map((t) => {
                    const y = mapY(t);
                    return (
                      <g key={t}>
                        <line
                          x1={PAD.left}
                          x2={CHART_W - PAD.right}
                          y1={y}
                          y2={y}
                          stroke="rgba(20,20,19,0.09)"
                          strokeWidth="1"
                        />
                        <text
                          x={PAD.left - 10}
                          y={y + 4}
                          textAnchor="end"
                          fill="#4E4D49"
                          fontSize="11"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {t}°
                        </text>
                      </g>
                    );
                  })}

                  {/* ±0.1°C PID tolerance corridor */}
                  <rect
                    x={PAD.left}
                    y={bandTop}
                    width={CHART_W - PAD.left - PAD.right}
                    height={Math.max(4, bandBottom - bandTop)}
                    fill="rgba(217, 78, 40, 0.14)"
                  />

                  {/* Shot vertical markers */}
                  {PID_CHART_DATA.filter((d) => d.shot).map((d) => {
                    const x = mapX(d.sec);
                    return (
                      <g key={d.sec}>
                        <line
                          x1={x}
                          x2={x}
                          y1={PAD.top}
                          y2={CHART_H - PAD.bottom}
                          stroke="rgba(20,20,19,0.16)"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        <text
                          x={x + 4}
                          y={PAD.top + 10}
                          fill="#4E4D49"
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {d.shot}
                        </text>
                      </g>
                    );
                  })}

                  {/* Typical HX curve */}
                  <polyline
                    fill="none"
                    stroke="#7D7B74"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    points={buildPolyline(hxPoints)}
                  />

                  {/* KRAFT 09 Dual-PID curve */}
                  <polyline
                    fill="none"
                    stroke="#D94E28"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                    points={buildPolyline(kraftPoints)}
                  />

                  {/* Interactive inspection points */}
                  {PID_CHART_DATA.map((d, idx) => {
                    const cx = mapX(d.sec);
                    const cy = mapY(d.kraft);
                    const isSelected = idx === activeIndex;
                    return (
                      <g
                        key={d.sec}
                        className="cursor-pointer"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => setActiveIndex(idx)}
                      >
                        <circle cx={cx} cy={cy} r="12" fill="transparent" />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isSelected ? 5.5 : 3.2}
                          fill={isSelected ? '#D94E28' : '#F5F4F0'}
                          stroke="#D94E28"
                          strokeWidth="2"
                        />
                      </g>
                    );
                  })}

                  {/* X-axis ticks */}
                  {[0, 30, 60, 90, 120].map((sec) => (
                    <text
                      key={sec}
                      x={mapX(sec)}
                      y={CHART_H - 12}
                      textAnchor="middle"
                      fill="#4E4D49"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {sec} с
                    </text>
                  ))}
                </svg>
              </div>
            </div>

            {/* Interactive point readout bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background px-3.5 py-2.5 font-mono text-[12px] tabular-nums">
              <span className="text-muted-foreground">
                Отметка времени: <strong className="text-foreground">{activePoint.sec} с</strong>
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  KRAFT 09:{' '}
                  <strong className="text-accent">{activePoint.kraft.toFixed(2)} °C</strong>
                </span>
                <span>
                  Типовой HX:{' '}
                  <strong className="text-foreground">{activePoint.hx.toFixed(1)} °C</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Tolerances & Specifications Table */}
          <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 lg:col-span-5">
            <h3 className="text-[18px] font-bold tracking-[-0.015em] text-foreground">
              Допуски и паспортные характеристики
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead className="sr-only">
                  <tr>
                    <th scope="col">Параметр</th>
                    <th scope="col">Значение</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ENGINEERING_SPECS.map((row) => (
                    <tr key={row.param} className="align-top">
                      <td className="py-2.5 pr-3">
                        <div className="text-[13px] font-semibold text-foreground">{row.param}</div>
                        <div className="text-[11px] text-muted-foreground">{row.note}</div>
                      </td>
                      <td className="py-2.5 text-right font-mono text-[13px] font-semibold tabular-nums text-foreground whitespace-nowrap">
                        {row.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Row 2: Home vs Specialty Coffee Shop Comparison */}
        <div className="mt-8 rounded-xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
            <div>
              <h3 className="text-[20px] font-bold tracking-[-0.02em] text-foreground">
                Для дома или для спешелти-кофейни
              </h3>
              <p className="mt-1 text-[14px] text-muted-foreground">
                Одна платформа в габаритах домашней столешницы, собранная на коммерческих узлах.
              </p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border text-[12px] font-bold text-muted-foreground">
                  <th scope="col" className="w-[24%] py-3 pr-4">
                    Сценарий
                  </th>
                  <th scope="col" className="w-[38%] py-3 pr-4 text-foreground">
                    Домашний кофейный бар
                  </th>
                  <th scope="col" className="w-[38%] py-3 text-foreground">
                    Спешелти-кофейня / шоурум
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[14px]">
                {USE_CASE_COMPARISON.map((row, idx) => (
                  <tr
                    key={row.criterion}
                    className={cn(idx % 2 === 1 && 'bg-background/45')}
                  >
                    <th scope="row" className="py-3 pr-4 font-semibold text-foreground">
                      {row.criterion}
                    </th>
                    <td className="py-3 pr-4 text-muted-foreground">{row.home}</td>
                    <td className="py-3 text-foreground">{row.cafe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
