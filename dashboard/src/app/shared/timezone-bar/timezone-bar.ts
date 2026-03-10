import { Component, OnInit, OnDestroy, signal } from '@angular/core';

interface TimezoneInfo {
  id: string;
  label: string;
  region: string;
  tz: string;
}

const DOTI_TIMEZONES: TimezoneInfo[] = [
  { id: 'paris', label: 'Paris', region: 'EMEA', tz: 'Europe/Paris' },
  { id: 'tokyo', label: 'Tokyo', region: 'APAC', tz: 'Asia/Tokyo' },
  { id: 'chennai', label: 'Chennai', region: 'APAC', tz: 'Asia/Kolkata' },
  { id: 'atlanta', label: 'Atlanta', region: 'AMERICAS', tz: 'America/New_York' },
];

@Component({
  selector: 'app-timezone-bar',
  standalone: true,
  template: `
    <div class="tz-bar">
      @for (tz of timezones; track tz.id) {
        <div class="tz-bar__item">
          <span class="tz-bar__clock">🕐</span>
          <span class="tz-bar__label">{{ tz.label }} <small>({{ tz.region }})</small></span>
          <span class="tz-bar__time">{{ times()[tz.id] }}</span>
        </div>
        @if (!$last) {
          <span class="tz-bar__sep">|</span>
        }
      }
    </div>
  `,
  styles: [`
    .tz-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      padding: 0.5rem 1rem;
      background: var(--card-bg);
      border-bottom: 1px solid var(--border);
      font-size: 0.85rem;
      color: var(--text);
    }
    .tz-bar__item {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }
    .tz-bar__clock { font-size: 1rem; }
    .tz-bar__label {
      font-weight: 500;
      small { color: var(--text-muted); font-weight: 400; }
    }
    .tz-bar__time {
      font-family: 'Courier New', monospace;
      font-weight: 700;
      font-size: 0.9rem;
      color: var(--primary);
    }
    .tz-bar__sep {
      color: var(--border);
      font-weight: 300;
    }
  `],
})
export class TimezoneBarComponent implements OnInit, OnDestroy {
  readonly timezones = DOTI_TIMEZONES;
  readonly times = signal<Record<string, string>>({});
  private interval: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.updateTimes();
    this.interval = setInterval(() => this.updateTimes(), 1000);
  }

  ngOnDestroy(): void {
    if (this.interval) clearInterval(this.interval);
  }

  private updateTimes(): void {
    const result: Record<string, string> = {};
    const now = new Date();
    for (const tz of this.timezones) {
      result[tz.id] = new Intl.DateTimeFormat('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: tz.tz,
        hour12: false,
      }).format(now);
    }
    this.times.set(result);
  }
}
