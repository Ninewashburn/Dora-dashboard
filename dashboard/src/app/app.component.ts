import { Component } from '@angular/core';
import { DoraDashboardComponent } from './features/dashboard/dora-dashboard';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [DoraDashboardComponent],
  template: '<app-dora-dashboard />',
})
export class AppComponent {}
