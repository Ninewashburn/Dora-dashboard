import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'dora-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  // isDark = true → mode sombre (défaut palette industrielle)
  readonly isDark = signal(true);

  constructor() {
    const stored = localStorage.getItem(STORAGE_KEY);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    // Si rien de stocké, on préfère dark (design industriel)
    const dark = stored ? stored === 'dark' : prefersDark;
    this.applyTheme(dark);
  }

  toggle(): void {
    this.applyTheme(!this.isDark());
  }

  private applyTheme(dark: boolean): void {
    this.isDark.set(dark);
    if (dark) {
      // Dark = défaut — on retire l'attribut pour que :root s'applique
      document.documentElement.removeAttribute('data-theme');
    } else {
      // Light = override explicite
      document.documentElement.setAttribute('data-theme', 'light');
    }
    localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light');
  }
}

