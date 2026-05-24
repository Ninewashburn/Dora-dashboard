import { Component, OnInit, OnDestroy, signal } from '@angular/core';

interface TimezoneInfo {
  id: string;
  label: string;
  region: string;
  tz: string;
}

const DOTI_TIMEZONES: TimezoneInfo[] = [
  { id: 'paris',   label: 'Paris',   region: 'EMEA',     tz: 'Europe/Paris'    },
  { id: 'tokyo',   label: 'Tokyo',   region: 'APAC',     tz: 'Asia/Tokyo'      },
  { id: 'chennai', label: 'Chennai', region: 'APAC',     tz: 'Asia/Kolkata'    },
  { id: 'atlanta', label: 'Atlanta', region: 'AMERICAS', tz: 'America/New_York'},
];

@Component({
  selector: 'app-timezone-bar',
  standalone: true,
  template: `
    <div class="tz-bar" role="banner" aria-label="World clocks and system status">
      <div class="tz-bar__clocks">
        @for (tz of timezones; track tz.id) {
          <div class="tz-bar__item">
            <span class="tz-bar__city">{{ tz.label }}</span>
            <span class="tz-bar__region">{{ tz.region }}</span>
            <span class="tz-bar__time">{{ times()[tz.id] }}</span>
          </div>
          @if (!$last) {
            <span class="tz-bar__sep" aria-hidden="true"></span>
          }
        }
      </div>
      <div class="tz-bar__status">
        <span class="tz-bar__live-dot" aria-hidden="true"></span>
        <span class="tz-bar__live-label">SYSTEM LIVE</span>
      </div>
    </div>
  `,
  styles: [`
    .tz-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.45rem 1.5rem;
      background: var(--header-bg, #0c0f0f);
      border-bottom: 1px solid var(--border-on-accent, #424751);
      font-family: var(--font-mono, 'JetBrains Mono', monospace);
      font-size: 0.72rem;
    }

    .tz-bar__clocks {
      display: flex;
      align-items: center;
      gap: 0;
      flex-wrap: wrap;
    }

    .tz-bar__item {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0 0.75rem;
    }

    .tz-bar__city {
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-on-accent, #e2e2e2);
    }

    .tz-bar__region {
      font-size: 0.62rem;
      color: var(--text-on-accent-muted, #8c909d);
      font-weight: 400;
    }

    .tz-bar__time {
      font-weight: 700;
      color: var(--text-on-accent-muted, #abc7ff);
      letter-spacing: 0.04em;
      font-size: 0.8rem;
    }

    .tz-bar__sep {
      display: block;
      width: 1px;
      height: 14px;
      background: var(--border-on-accent, #424751);
      flex-shrink: 0;
    }

    .tz-bar__status {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      color: var(--text-on-accent-muted, #8c909d);
      font-size: 0.68rem;
      font-weight: 500;
      letter-spacing: 0.08em;
    }

    .tz-bar__live-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--success, #4caf82);
      flex-shrink: 0;
      animation: livePulse 2s ease-in-out infinite;
    }

    .tz-bar__live-label {
      text-transform: uppercase;
    }

    @keyframes livePulse {
      0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(76, 175, 130, 0.5); }
      50%       { opacity: 0.7; box-shadow: 0 0 0 4px rgba(76, 175, 130, 0); }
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

