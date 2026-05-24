import { Component, computed, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { DoraLevel } from '../../core/models/dora.model';
import { BadgeLevelComponent } from '../badge-level/badge-level';

@Component({
  selector: 'app-metric-card',
  standalone: true,
  imports: [DecimalPipe, TranslateModule, BadgeLevelComponent],
  template: `
    <div class="card">
      <div class="card__header">
        <span class="card__title">{{ titleKey() | translate }}</span>
        <app-badge-level [level]="level()" />
      </div>
      <div class="card__value-row">
        <span class="card__value">{{ value() | number:'1.1-1' }}</span>
        <span class="card__unit">{{ unit() }}</span>
      </div>
      @if (trendPercent() !== null && trendPercent() !== undefined) {
        <div class="card__trend-row">
          <span class="card__trend" [class]="trendColorClass()">
            <span class="card__trend-arrow">{{ trendPercent()! >= 0 ? '▲' : '▼' }}</span>
            {{ absTrend() | number:'1.1-1' }}%
            <span class="card__trend-label">vs J-1</span>
          </span>
        </div>
      }
      <p class="card__description">{{ descriptionKey() | translate }}</p>
    </div>
  `,
  styles: [`
    .card {
      background: var(--card-bg, #1e2020);
      border: 1px solid var(--border, #424751);
      border-radius: var(--radius, 4px);
      padding: 1.25rem 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      height: 100%;
      transition: border-color var(--transition, 0.2s ease),
                  background var(--transition, 0.2s ease);
      position: relative;
      overflow: hidden;

      /* Subtle top accent line */
      &::before {
        content: '';
        position: absolute;
        top: 0; left: 0; right: 0;
        height: 2px;
        background: var(--primary, #abc7ff);
        opacity: 0;
        transition: opacity var(--transition, 0.2s ease);
      }
      &:hover {
        border-color: var(--border-strong, #8c909d);
        background: var(--card-bg-raised, #282a2b);
        &::before { opacity: 1; }
      }
    }

    .card__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .card__title {
      font-family: var(--font-mono, 'JetBrains Mono', monospace);
      font-size: 0.68rem;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--text-muted, #8c909d);
    }

    .card__value-row {
      display: flex;
      align-items: baseline;
      gap: 0.4rem;
      margin-top: 0.25rem;
    }

    .card__value {
      font-family: var(--font-ui, 'Inter', sans-serif);
      font-size: 2.5rem;
      font-weight: 700;
      letter-spacing: -0.03em;
      line-height: 1;
      color: var(--text, #e2e2e2);
    }

    .card__unit {
      font-family: var(--font-mono, 'JetBrains Mono', monospace);
      font-size: 0.75rem;
      font-weight: 500;
      color: var(--text-muted, #8c909d);
      align-self: flex-end;
      padding-bottom: 0.2rem;
    }

    .card__trend-row {
      display: flex;
      align-items: center;
    }

    .card__trend {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      font-family: var(--font-mono, 'JetBrains Mono', monospace);
      font-size: 0.72rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .card__trend-arrow {
      font-size: 0.6rem;
    }
    .card__trend-label {
      font-weight: 400;
      opacity: 0.7;
    }
    .card__trend--good { color: var(--success, #4caf82); }
    .card__trend--bad  { color: var(--danger, #e53935); }

    .card__description {
      margin: 0;
      font-size: 0.75rem;
      color: var(--text-muted, #8c909d);
      line-height: 1.4;
      flex: 1;
      border-top: 1px solid var(--border, #424751);
      padding-top: 0.5rem;
      margin-top: 0.25rem;
    }
  `],
})
export class MetricCardComponent {
  readonly titleKey = input.required<string>();
  readonly descriptionKey = input.required<string>();
  readonly value = input.required<number>();
  readonly unit = input.required<string>();
  readonly level = input.required<DoraLevel>();
  readonly trendPercent = input<number | null>(null);
  readonly invertTrend = input<boolean>(false);

  readonly absTrend = computed(() => Math.abs(this.trendPercent() ?? 0));

  readonly trendColorClass = computed(() => {
    const pct = this.trendPercent();
    if (pct === null || pct === undefined) return '';
    const inv = this.invertTrend();
    const isGood = inv ? pct <= 0 : pct >= 0;
    return isGood ? 'card__trend--good' : 'card__trend--bad';
  });
}
