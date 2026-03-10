import { Component, OnInit, OnDestroy, computed, signal, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData, Plugin } from 'chart.js';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DoraService } from '../../core/services/dora.service';
import { ThemeService } from '../../core/services/theme.service';
import { MetricCardComponent } from '../../shared/metric-card/metric-card';
import { BadgeLevelComponent } from '../../shared/badge-level/badge-level';
import { TimezoneBarComponent } from '../../shared/timezone-bar/timezone-bar';
import { LocalTimePipe } from '../../shared/pipes/local-time.pipe';
import { DoraLevel, DoraHistoryPoint } from '../../core/models/dora.model';

const LEVEL_COLORS: Record<DoraLevel, string> = {
  Elite: '#28a745',
  High: '#17a2b8',
  Medium: '#ffc107',
  Low: '#dc3545',
};

// Elite thresholds per metric (for bar chart vertical lines)
const ELITE_THRESHOLDS = {
  deployment_frequency_per_day: 30,
  lead_time_in_hours: 1,
  change_failure_rate_percent: 5,
  time_to_restore_in_minutes: 60,
};

// Custom Chart.js plugin: draws a vertical dashed line at the Elite threshold
const eliteLinePlugin: Plugin<'bar'> = {
  id: 'eliteLine',
  afterDraw(chart) {
    const threshold = (chart.options?.plugins as any)?.eliteLine?.threshold;
    if (threshold == null) return;
    const xScale = chart.scales['x'];
    const yScale = chart.scales['y'];
    if (!xScale || !yScale) return;
    const x = xScale.getPixelForValue(threshold);
    const ctx = chart.ctx;
    ctx.save();
    ctx.strokeStyle = '#28a745';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(x, yScale.top);
    ctx.lineTo(x, yScale.bottom);
    ctx.stroke();
    // Label
    ctx.fillStyle = '#28a745';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Elite', x + 4, yScale.top + 12);
    ctx.restore();
  },
};

@Component({
  selector: 'app-dora-dashboard',
  standalone: true,
  imports: [
    DecimalPipe,
    BaseChartDirective,
    TranslateModule,
    MetricCardComponent,
    BadgeLevelComponent,
    TimezoneBarComponent,
    LocalTimePipe,
  ],
  templateUrl: './dora-dashboard.html',
  styleUrls: ['./dora-dashboard.scss'],
})
export class DoraDashboardComponent implements OnInit, OnDestroy {
  private pollingInterval: ReturnType<typeof setInterval> | null = null;
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private readonly doraService = inject(DoraService);
  private readonly translate = inject(TranslateService);
  readonly themeService = inject(ThemeService);

  readonly metrics = this.doraService.metricsPerTeam;
  readonly loading = this.doraService.loading;
  readonly error = this.doraService.error;
  readonly history = this.doraService.history;
  readonly historyDays = this.doraService.historyDays;

  readonly selectedTeamIndex = signal(0);
  readonly secondsAgo = signal(0);

  readonly elitePlugin = eliteLinePlugin;

  readonly selectedMetric = computed(() => {
    const all = this.metrics();
    const index = this.selectedTeamIndex();
    return all.length > 0 ? all[index] : null;
  });

  readonly selectedTeamName = computed(() => this.selectedMetric()?.team ?? '');

  // --- Full Elite badge ---
  readonly isFullElite = computed(() => {
    const m = this.selectedMetric();
    if (!m) return false;
    return m.deployment_frequency_level === 'Elite'
      && m.lead_time_level === 'Elite'
      && m.change_failure_rate_level === 'Elite'
      && m.time_to_restore_level === 'Elite';
  });

  // --- Trend computation (current vs yesterday from history) ---
  readonly trends = computed(() => {
    const hist = this.history();
    const current = this.selectedMetric();
    if (!current || hist.length < 1) return null;

    const yesterday = hist[hist.length - 1];
    return {
      deployFreq: this.pctChange(current.deployment_frequency_per_day, yesterday.deployment_frequency_per_day),
      leadTime: this.pctChange(current.lead_time_in_hours, yesterday.lead_time_in_hours),
      cfr: this.pctChange(current.change_failure_rate_percent, yesterday.change_failure_rate_percent),
      ttr: this.pctChange(current.time_to_restore_in_minutes, yesterday.time_to_restore_in_minutes),
    };
  });

  // --- 4 separate bar charts (horizontal) with Elite threshold ---

  readonly freqChartData = computed<ChartData<'bar'>>(() =>
    this.buildBarChart('deployment_frequency_per_day', 'deployment_frequency_level')
  );

  readonly leadTimeChartData = computed<ChartData<'bar'>>(() =>
    this.buildBarChart('lead_time_in_hours', 'lead_time_level')
  );

  readonly cfrChartData = computed<ChartData<'bar'>>(() =>
    this.buildBarChart('change_failure_rate_percent', 'change_failure_rate_level')
  );

  readonly ttrChartData = computed<ChartData<'bar'>>(() =>
    this.buildBarChart('time_to_restore_in_minutes', 'time_to_restore_level')
  );

  barOptions(metricKey: keyof typeof ELITE_THRESHOLDS): ChartConfiguration<'bar'>['options'] {
    return {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        eliteLine: { threshold: ELITE_THRESHOLDS[metricKey] },
      } as any,
      scales: { x: { beginAtZero: true } },
    };
  }

  readonly freqBarOptions = this.barOptions('deployment_frequency_per_day');
  readonly leadTimeBarOptions = this.barOptions('lead_time_in_hours');
  readonly cfrBarOptions = this.barOptions('change_failure_rate_percent');
  readonly ttrBarOptions = this.barOptions('time_to_restore_in_minutes');

  // --- History line chart with Elite threshold lines ---

  readonly historyChartData = computed<ChartData<'line'>>(() => {
    const points: DoraHistoryPoint[] = this.history();
    if (points.length === 0) {
      return { labels: [], datasets: [] };
    }
    const labels = points.map(p => p.date.slice(5));
    return {
      labels,
      datasets: [
        {
          label: 'Deploy Freq.',
          data: points.map(p => p.deployment_frequency_per_day),
          borderColor: '#1976d2',
          tension: 0.3,
          fill: false,
        },
        {
          label: 'Lead Time (h)',
          data: points.map(p => p.lead_time_in_hours),
          borderColor: '#ff9800',
          tension: 0.3,
          fill: false,
        },
        {
          label: 'CFR (%)',
          data: points.map(p => p.change_failure_rate_percent),
          borderColor: '#dc3545',
          tension: 0.3,
          fill: false,
        },
        {
          label: 'TTR (min)',
          data: points.map(p => p.time_to_restore_in_minutes),
          borderColor: '#6f42c1',
          tension: 0.3,
          fill: false,
        },
      ],
    };
  });

  readonly historyChartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } },
    scales: { x: { display: true }, y: { beginAtZero: true } },
  };

  // --- Visibility-based polling ---
  private handleVisibility = (): void => {
    if (document.hidden) {
      this.stopPolling();
    } else {
      this.doraService.reloadIfExpired();
      this.startPolling();
    }
  };

  ngOnInit(): void {
    this.startPolling();
    this.tickInterval = setInterval(() => {
      const elapsed = Math.round((Date.now() - this.doraService.lastFetchTime()) / 1000);
      this.secondsAgo.set(elapsed);
    }, 1000);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  ngOnDestroy(): void {
    this.stopPolling();
    if (this.tickInterval) clearInterval(this.tickInterval);
    document.removeEventListener('visibilitychange', this.handleVisibility);
  }

  selectTeam(index: number): void {
    this.selectedTeamIndex.set(index);
    const team = this.metrics()[index];
    if (team) {
      this.doraService.loadHistory(team.team);
    }
  }

  refresh(): void {
    this.doraService.forceReload();
  }

  switchLang(lang: string): void {
    this.translate.use(lang);
  }

  setPeriod(days: number): void {
    this.doraService.setHistoryDays(days);
  }

  private startPolling(): void {
    if (this.pollingInterval) return;
    this.pollingInterval = setInterval(() => {
      this.doraService.reloadIfExpired();
    }, 30_000);
  }

  private stopPolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }

  private pctChange(current: number, previous: number): number {
    if (previous === 0) return 0;
    return ((current - previous) / previous) * 100;
  }

  private buildBarChart(
    valueKey: 'deployment_frequency_per_day' | 'lead_time_in_hours' | 'change_failure_rate_percent' | 'time_to_restore_in_minutes',
    levelKey: 'deployment_frequency_level' | 'lead_time_level' | 'change_failure_rate_level' | 'time_to_restore_level',
  ): ChartData<'bar'> {
    const all = this.metrics();
    return {
      labels: all.map(m => m.team),
      datasets: [{
        data: all.map(m => m[valueKey]),
        backgroundColor: all.map(m => LEVEL_COLORS[m[levelKey]]),
      }],
    };
  }
}
