import { useAppearance } from '@/hooks/use-appearance';
import { Sun, Moon, Monitor } from 'lucide-react';

export default function ThemeToggle() {
  const { appearance, updateAppearance } = useAppearance();

  const cycle = () => {
    const next =
      appearance === 'light' ? 'dark' : appearance === 'dark' ? 'system' : 'light';
    updateAppearance(next);
  };

  const Icon = appearance === 'light' ? Sun : appearance === 'dark' ? Moon : Monitor;

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label="Toggle theme"
      className="w-9 h-9 rounded-lg border border-tolo-border bg-tolo-surface hover:bg-tolo-bg-soft text-tolo-text flex items-center justify-center transition"
    >
      <Icon className="w-4 h-4" />
    </button>
  );
}