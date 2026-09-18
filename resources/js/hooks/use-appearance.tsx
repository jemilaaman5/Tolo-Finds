import { useCallback, useEffect, useState } from 'react';

export type Appearance = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'appearance';

function applyAppearance(appearance: Appearance) {
  const root = document.documentElement;
  const isDark =
    appearance === 'dark' ||
    (appearance === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  root.classList.toggle('dark', isDark);
}

export function initializeTheme() {
  const stored = (localStorage.getItem(STORAGE_KEY) as Appearance) || 'system';
  applyAppearance(stored);
}

export function useAppearance() {
  const [appearance, setAppearance] = useState<Appearance>(() => {
    if (typeof window === 'undefined') return 'system';
    return (localStorage.getItem(STORAGE_KEY) as Appearance) || 'system';
  });

  const updateAppearance = useCallback((next: Appearance) => {
    localStorage.setItem(STORAGE_KEY, next);
    setAppearance(next);
    applyAppearance(next);
  }, []);

  useEffect(() => {
    if (appearance !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyAppearance('system');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [appearance]);

  return { appearance, updateAppearance };
}