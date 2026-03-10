import { Component, input } from '@angular/core';
import { DoraLevel } from '../../core/models/dora.model';

@Component({
  selector: 'app-badge-level',
  standalone: true,
  template: `<span class="badge" [class]="'badge--' + level().toLowerCase()">{{ level() }}</span>`,
  styles: [`
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .badge--elite  { background: #d4edda; color: #155724; }
    .badge--high   { background: #cce5ff; color: #004085; }
    .badge--medium { background: #fff3cd; color: #856404; }
    .badge--low    { background: #f8d7da; color: #721c24; }
  `],
})
export class BadgeLevelComponent {
  readonly level = input.required<DoraLevel>();
}
