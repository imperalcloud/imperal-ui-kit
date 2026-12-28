import { useImperalUI } from '../ImperalUIProvider';

export type WorkspaceLocale = 'ru' | 'en';

export function useWorkspaceLocale(): WorkspaceLocale {
  const { locale } = useImperalUI();
  return locale.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

export function wsPick(locale: WorkspaceLocale, en: string, ru: string): string {
  return locale === 'ru' ? ru : en;
}
