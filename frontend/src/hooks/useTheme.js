const THEME_KEY = 'clientflow.theme';
const PAGE_SIZE_KEY = 'clientflow.pageSize';
const SIDEBAR_KEY = 'clientflow.sidebarCollapsed';

export function getThemePreference() {
  return localStorage.getItem(THEME_KEY) || 'system';
}

export function applyTheme(preference) {
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const dark = preference === 'dark' || (preference === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', dark);
}

export function setThemePreference(preference) {
  localStorage.setItem(THEME_KEY, preference);
  applyTheme(preference);
}

export function applyStoredTheme() {
  applyTheme(getThemePreference());
}

export function getDefaultPageSize() {
  return Number(localStorage.getItem(PAGE_SIZE_KEY)) || 10;
}

export function setDefaultPageSize(size) {
  localStorage.setItem(PAGE_SIZE_KEY, String(size));
}

export function getSidebarCollapsed() {
  return localStorage.getItem(SIDEBAR_KEY) === 'true';
}

export function setSidebarCollapsed(value) {
  localStorage.setItem(SIDEBAR_KEY, String(value));
}
