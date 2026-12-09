export interface ToastMessage {
  id: number;
  text: string;
  ok: boolean;
}

/** Mensagem curtinha que some sozinha (controlada pela página). */
export function Toast({ toast }: { toast: ToastMessage | null }) {
  return (
    <div className="toast-area" aria-live="polite">
      {toast && (
        <div key={toast.id} className={`toast ${toast.ok ? '' : 'toast--soft'}`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}
