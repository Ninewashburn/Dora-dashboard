import { Injectable, signal, computed } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { DoraMetric, DoraHistoryPoint, TeamInfo } from '../models/dora.model';

const API_URL = 'http://localhost:8000';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

@Injectable({ providedIn: 'root' })
export class DoraService {
  private lastFetchTimestamp = 0;
  private readonly fetchTrigger = signal(0);
  private readonly historyTeam = signal<string | null>(null);

  readonly historyDays = signal(30);
  readonly lastFetchTime = signal<number>(Date.now());

  readonly teamsResource = httpResource<TeamInfo[]>(() => `${API_URL}/teams`);

  readonly metricsResource = httpResource<DoraMetric[]>(() => {
    this.fetchTrigger();
    return `${API_URL}/dora`;
  });

  readonly historyResource = httpResource<DoraHistoryPoint[]>(() => {
    const team = this.historyTeam();
    const days = this.historyDays();
    if (!team) return undefined;
    return `${API_URL}/dora/${team}/history?days=${days}`;
  });

  readonly teams = computed(() => this.teamsResource.value() ?? []);
  readonly metricsPerTeam = computed(() => this.metricsResource.value() ?? []);
  readonly history = computed(() => this.historyResource.value() ?? []);

  readonly loading = computed(
    () => this.teamsResource.isLoading() || this.metricsResource.isLoading()
  );

  readonly error = computed(() => {
    const tErr = this.teamsResource.error() as Error | null;
    const mErr = this.metricsResource.error() as Error | null;
    return tErr?.message ?? mErr?.message ?? null;
  });

  loadHistory(team: string): void {
    this.historyTeam.set(team);
  }

  setHistoryDays(days: number): void {
    this.historyDays.set(days);
  }

  reloadIfExpired(): void {
    const now = Date.now();
    if (now - this.lastFetchTimestamp < CACHE_TTL_MS) {
      return;
    }
    this.lastFetchTimestamp = now;
    this.lastFetchTime.set(now);
    this.metricsResource.reload();
  }

  forceReload(): void {
    this.lastFetchTimestamp = 0;
    this.lastFetchTime.set(Date.now());
    this.teamsResource.reload();
    this.fetchTrigger.update(v => v + 1);
  }
}
