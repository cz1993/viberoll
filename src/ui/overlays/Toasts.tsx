import { useGame } from '../../game/store';

/** Show the most recent result without intercepting another prompt. */
export function Toasts() {
  const toast = useGame((s) => s.toasts.at(-1));
  if (!toast) return null;
  return (
    <div className="camp-notice" key={toast.key} role="status" style={{ borderColor: toast.color }}>
      <strong style={{ color: toast.color }}>{toast.title}</strong>
      <span>{toast.sub}</span>
    </div>
  );
}
