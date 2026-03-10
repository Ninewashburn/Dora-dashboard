export type DoraLevel = 'Elite' | 'High' | 'Medium' | 'Low';
export type DoraRegion = 'EMEA' | 'AMERICAS' | 'APAC';

export interface DoraMetric {
  team: string;
  region: DoraRegion;
  deployment_frequency_per_day: number;
  deployment_frequency_level: DoraLevel;
  lead_time_in_hours: number;
  lead_time_level: DoraLevel;
  change_failure_rate_percent: number;
  change_failure_rate_level: DoraLevel;
  time_to_restore_in_minutes: number;
  time_to_restore_level: DoraLevel;
  measured_at: string; // ISO 8601 UTC
}

export interface TeamInfo {
  team: string;
  region: DoraRegion;
}

export interface DoraHistoryPoint {
  date: string; // ISO 8601 date
  deployment_frequency_per_day: number;
  lead_time_in_hours: number;
  change_failure_rate_percent: number;
  time_to_restore_in_minutes: number;
}
