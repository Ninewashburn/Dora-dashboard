import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'localTime', standalone: true })
export class LocalTimePipe implements PipeTransform {
  /**
   * Converts an ISO 8601 UTC string to a local time display with timezone name.
   * Example output: "08/03/2026 02:30 (CET)" or "08/03/2026 10:30 (JST)"
   */
  transform(utcIso: string | null | undefined): string {
    if (!utcIso) return '';
    const date = new Date(utcIso);
    if (isNaN(date.getTime())) return utcIso;

    const localDate = date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

    const localTime = date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const tzName =
      Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })
        .formatToParts(date)
        .find(p => p.type === 'timeZoneName')?.value ?? 'UTC';

    return `${localDate} ${localTime} (${tzName})`;
  }
}
