import { PRODUCTION_STAGES } from '@/data/defaults';

export function ProductionSection() {
  return (
    <section id="production" className="border-b border-border bg-surface py-14 sm:py-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <h2 className="text-balance text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-foreground sm:text-[36px]">
              Производство на заказ: от раскроя до 50 тестовых циклов
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
              Машины собираются малыми сериями под конкретную спецификацию. Каждый этап фиксируется
              в паспорте серийного номера, который едет в кофре вместе с машиной.
            </p>
          </div>
          <div className="rounded-md border border-border bg-background px-3.5 py-2 font-mono text-[12px] font-semibold text-foreground whitespace-nowrap self-start sm:self-end">
            Гарантия 5 лет · склад узлов в РФ
          </div>
        </div>

        <ol className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRODUCTION_STAGES.map((stage) => (
            <li
              key={stage.step}
              className="flex flex-col justify-between rounded-xl border border-border bg-background p-5"
            >
              <div>
                <div className="flex items-center justify-between border-b border-border pb-3 font-mono text-[12px]">
                  <span className="font-semibold text-accent">{stage.step}</span>
                  <span className="text-muted-foreground">{stage.duration}</span>
                </div>
                <h3 className="mt-4 text-[17px] font-bold leading-snug tracking-[-0.015em] text-foreground">
                  {stage.title}
                </h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-muted-foreground">
                  {stage.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
