import { Component, input } from '@angular/core';
import { DoraLevel } from '../../core/models/dora.model';

@Component({
  selector: 'app-badge-level',
  standalone: true,
  template: `<span class="badge" [class]="'badge--' + level().toLowerCase()">{{ level() }}</span>`,
  styles: [`
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 2px;
      font-family: var(--font-mono, 'JetBrains Mono', monospace);
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      white-space: nowrap;
    }
    /* Elite → solid gold, squared */
    .badge--elite {
      background: var(--gold, #ffdb3c);
      color: var(--gold-text, #3a3000);
      border: 1px solid var(--gold-dim, #e9c400);
    }
    /* High → ghost green */
    .badge--high {
      background: var(--success-bg, rgba(76, 175, 130, 0.12));
      color: var(--success, #4caf82);
      border: 1px solid var(--success, #4caf82);
    }
    /* Medium → ghost orange */
    .badge--medium {
      background: var(--warning-bg, rgba(245, 166, 35, 0.12));
      color: var(--warning, #f5a623);
      border: 1px solid var(--warning, #f5a623);
    }
    /* Low → ghost red */
    .badge--low {
      background: var(--danger-bg, rgba(229, 57, 53, 0.12));
      color: var(--danger, #e53935);
      border: 1px solid var(--danger, #e53935);
    }
  `],
})
export class BadgeLevelComponent {
  readonly level = input.required<DoraLevel>();
}

