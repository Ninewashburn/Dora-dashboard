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
      <h3 class="card__title">{{ titleKey() | translate }}</h3>
      <p class="card__description">{{ descriptionKey() | translate }}</p>
      <div class="card__value-row">
        <span class="card__value">{{ value() | number:'1.1-1' }} <span class="card__unit">{{ unit() }}</span></span>
        @if (trendPercent() !== null && trendPercent() !== undefined) {
          <span class="card__trend" [class]="trendColorClass()">
            {{ trendPercent()! >= 0 ? '↑' : '↓' }}
            {{ absTrend() | number:'1.1-1' }}%
          </span>
        }
      </div>
      <app-badge-level [level]="level()" />
    </div>
  `,
  styles: [`
    .card {
      background: var(--card-bg);
      border-radius: 8px;
      padding: 1.5rem;
      box-shadow: 0 2px 8px var(--shadow);
      transition: box-shadow 0.3s, background 0.3s;
      display: flex;
      flex-direction: column;
      height: 100%;
      &:hover { box-shadow: 0 4px 16px var(--shadow); }
    }
    .card__title {
      margin: 0 0 0.25rem;
      color: var(--primary);
      font-size: 1rem;
    }
    .card__description {
      margin: 0 0 1rem;
      color: var(--text-muted);
      font-size: 0.8rem;
      flex: 1;
    }
    .card__value-row {
      display: flex;
      align-items: baseline;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
    }
    .card__value {
      font-size: 2rem;
      font-weight: 700;
      color: var(--text);
    }
    .card__unit {
      font-size: 0.9rem;
      font-weight: 400;
      color: var(--text-muted);
    }
    .card__trend {
      font-size: 0.85rem;
      font-weight: 600;
      white-space: nowrap;
    }
    .card__trend--good { color: #28a745; }
    .card__trend--bad { color: #dc3545; }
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
