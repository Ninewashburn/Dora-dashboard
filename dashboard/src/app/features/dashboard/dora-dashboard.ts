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

// Industrial palette — aligned with design system tokens
const LEVEL_COLORS: Record<DoraLevel, string> = {
  Elite:  '#4caf82',  // --success
  High:   '#abc7ff',  // --primary
  Medium: '#f5a623',  // --warning
  Low:    '#e53935',  // --danger
};

// Elite thresholds per metric
const ELITE_THRESHOLDS = {
  deployment_frequency_per_day:  30,
  lead_time_in_hours:             1,
  change_failure_rate_percent:    5,
  time_to_restore_in_minutes:    60,
};

// Custom Chart.js plugin: vertical dashed line at Elite threshold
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
    ctx.strokeStyle = '#4caf82';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x, yScale.top);
    ctx.lineTo(x, yScale.bottom);
    ctx.stroke();
    ctx.fillStyle = '#4caf82';
    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ELITE', x + 4, yScale.top + 10);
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

  readonly metrics     = this.doraService.metricsPerTeam;
  readonly loading     = this.doraService.loading;
  readonly error       = this.doraService.error;
  readonly history     = this.doraService.history;
  readonly historyDays = this.doraService.historyDays;

  readonly selectedTeamIndex = signal(0);
  readonly secondsAgo        = signal(0);
  readonly elitePlugin       = eliteLinePlugin;

  readonly selectedMetric = computed(() => {
    const all = this.metrics();
    return all.length > 0 ? all[this.selectedTeamIndex()] : null;
  });

  readonly selectedTeamName = computed(() => this.selectedMetric()?.team ?? '');

  readonly isFullElite = computed(() => {
    const m = this.selectedMetric();
    if (!m) return false;
    return m.deployment_frequency_level  === 'Elite'
        && m.lead_time_level             === 'Elite'
        && m.change_failure_rate_level   === 'Elite'
        && m.time_to_restore_level       === 'Elite';
  });

  readonly trends = computed(() => {
    const hist    = this.history();
    const current = this.selectedMetric();
    if (!current || hist.length < 1) return null;
    const yesterday = hist[hist.length - 1];
    return {
      deployFreq: this.pctChange(current.deployment_frequency_per_day, yesterday.deployment_frequency_per_day),
      leadTime:   this.pctChange(current.lead_time_in_hours,            yesterday.lead_time_in_hours),
      cfr:        this.pctChange(current.change_failure_rate_percent,   yesterday.change_failure_rate_percent),
      ttr:        this.pctChange(current.time_to_restore_in_minutes,    yesterday.time_to_restore_in_minutes),
    };
  });

  // --- Bar charts ---
  readonly freqChartData     = computed<ChartData<'bar'>>(() => this.buildBarChart('deployment_frequency_per_day', 'deployment_frequency_level'));
  readonly leadTimeChartData = computed<ChartData<'bar'>>(() => this.buildBarChart('lead_time_in_hours',            'lead_time_level'));
  readonly cfrChartData      = computed<ChartData<'bar'>>(() => this.buildBarChart('change_failure_rate_percent',   'change_failure_rate_level'));
  readonly ttrChartData      = computed<ChartData<'bar'>>(() => this.buildBarChart('time_to_restore_in_minutes',    'time_to_restore_level'));

  barOptions(metricKey: keyof typeof ELITE_THRESHOLDS): ChartConfiguration<'bar'>['options'] {
    const tickColor = this.chartCssVar('--text-muted', '#8c909d');
    const gridColor = this.chartCssVar('--chart-grid', 'rgba(66,71,81,0.4)');

    return {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        eliteLine: { threshold: ELITE_THRESHOLDS[metricKey] },
      } as any,
      scales: {
        x: {
          beginAtZero: true,
          grid:  { color: gridColor },
          ticks: { color: tickColor, font: { family: '"JetBrains Mono", monospace', size: 10 } },
        },
        y: {
          grid:  { display: false },
          ticks: { color: tickColor, font: { family: '"JetBrains Mono", monospace', size: 10 } },
        },
      },
    };
  }

  readonly freqBarOptions     = this.barOptions('deployment_frequency_per_day');
  readonly leadTimeBarOptions = this.barOptions('lead_time_in_hours');
  readonly cfrBarOptions      = this.barOptions('change_failure_rate_percent');
  readonly ttrBarOptions      = this.barOptions('time_to_restore_in_minutes');

  // --- History line chart ---
  readonly historyChartData = computed<ChartData<'line'>>(() => {
    const points: DoraHistoryPoint[] = this.history();
    if (!points.length) return { labels: [], datasets: [] };
    const labels = points.map(p => p.date.slice(5));
    return {
      labels,
      datasets: [
        { label: 'Deploy Freq.', data: points.map(p => p.deployment_frequency_per_day),  borderColor: '#abc7ff', backgroundColor: 'rgba(171,199,255,0.08)', tension: 0.3, fill: true, pointRadius: 2 },
        { label: 'Lead Time (h)', data: points.map(p => p.lead_time_in_hours),           borderColor: '#f5a623', backgroundColor: 'rgba(245,166,35,0.08)',   tension: 0.3, fill: true, pointRadius: 2 },
        { label: 'CFR (%)',       data: points.map(p => p.change_failure_rate_percent),   borderColor: '#e53935', backgroundColor: 'rgba(229,57,53,0.08)',    tension: 0.3, fill: true, pointRadius: 2 },
        { label: 'TTR (min)',     data: points.map(p => p.time_to_restore_in_minutes),   borderColor: '#4caf82', backgroundColor: 'rgba(76,175,130,0.08)',   tension: 0.3, fill: true, pointRadius: 2 },
      ],
    };
  });

  readonly historyChartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: this.chartCssVar('--text-muted', '#8c909d'), font: { family: '"JetBrains Mono", monospace', size: 10 }, boxWidth: 12 },
      },
    },
    scales: {
      x: { grid: { color: this.chartCssVar('--chart-grid', 'rgba(66,71,81,0.4)') }, ticks: { color: this.chartCssVar('--text-muted', '#8c909d'), font: { family: '"JetBrains Mono", monospace', size: 10 } } },
      y: { beginAtZero: true, grid: { color: this.chartCssVar('--chart-grid', 'rgba(66,71,81,0.4)') }, ticks: { color: this.chartCssVar('--text-muted', '#8c909d'), font: { family: '"JetBrains Mono", monospace', size: 10 } } },
    },
  };

  // --- Visibility polling ---
  private handleVisibility = (): void => {
    if (document.hidden) { this.stopPolling(); }
    else { this.doraService.reloadIfExpired(); this.startPolling(); }
  };

  ngOnInit(): void {
    this.startPolling();
    this.tickInterval = setInterval(() => {
      this.secondsAgo.set(Math.round((Date.now() - this.doraService.lastFetchTime()) / 1000));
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
    if (team) this.doraService.loadHistory(team.team);
  }

  refresh(): void { this.doraService.forceReload(); }

  switchLang(lang: string): void { this.translate.use(lang); }

  setPeriod(days: number): void { this.doraService.setHistoryDays(days); }

  /** Génère et télécharge un CSV de toutes les métriques */
  exportCsv(): void {
    const all = this.metrics();
    if (!all.length) return;

    const headers = [
      'Équipe', 'Région',
      'Fréq. Déploiement (dépl/j)', 'Niveau Fréq.',
      'Lead Time (h)', 'Niveau Lead Time',
      'Taux Échec (%)', 'Niveau CFR',
      'Temps Restauration (min)', 'Niveau TTR',
      'Mesuré le',
    ];

    const rows = all.map(m => [
      m.team, m.region,
      m.deployment_frequency_per_day.toFixed(1), m.deployment_frequency_level,
      m.lead_time_in_hours.toFixed(1),            m.lead_time_level,
      m.change_failure_rate_percent.toFixed(1),   m.change_failure_rate_level,
      m.time_to_restore_in_minutes.toFixed(0),    m.time_to_restore_level,
      m.measured_at,
    ]);

    const csv  = [headers, ...rows]
      .map(row => row.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement('a'), {
      href:     url,
      download: `dora-metrics-${new Date().toISOString().slice(0, 10)}.csv`,
    });
    link.click();
    URL.revokeObjectURL(url);
  }

  private startPolling(): void {
    if (this.pollingInterval) return;
    this.pollingInterval = setInterval(() => this.doraService.reloadIfExpired(), 30_000);
  }

  private stopPolling(): void {
    if (!this.pollingInterval) return;
    clearInterval(this.pollingInterval);
    this.pollingInterval = null;
  }

  private pctChange(current: number, previous: number): number {
    return previous === 0 ? 0 : ((current - previous) / previous) * 100;
  }

  private buildBarChart(
    valueKey: 'deployment_frequency_per_day' | 'lead_time_in_hours' | 'change_failure_rate_percent' | 'time_to_restore_in_minutes',
    levelKey: 'deployment_frequency_level'   | 'lead_time_level'    | 'change_failure_rate_level'   | 'time_to_restore_level',
  ): ChartData<'bar'> {
    const all = this.metrics();
    return {
      labels: all.map(m => m.team),
      datasets: [{
        data:            all.map(m => m[valueKey]),
        backgroundColor: all.map(m => LEVEL_COLORS[m[levelKey]]),
        borderColor:     all.map(m => LEVEL_COLORS[m[levelKey]]),
        borderWidth: 1,
        borderRadius: 2,
      }],
    };
  }

  private chartCssVar(name: string, fallback: string): string {
    if (typeof document === 'undefined') return fallback;
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  }
}
