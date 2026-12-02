export function ToastBanner({ message, type = 'success', onClose }) {
    if (!message) return null;

    const styles =
        type === 'error'
            ? 'bg-red-950/90 border-red-500/60 text-red-100'
            : 'bg-emerald-950/90 border-emerald-500/60 text-emerald-100';

    return (
        <div
            className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur ${styles}`}
        >
            <span>{message}</span>
            {onClose && (
                <button
                    type="button"
                    onClick={onClose}
                    className="text-xs opacity-75 hover:opacity-100"
                    aria-label="Cerrar notificación"
                >
                    ✕
                </button>
            )}
        </div>
    );
}