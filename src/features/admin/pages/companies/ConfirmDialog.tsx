import { useEffect } from 'react';

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    tone?: 'default' | 'danger';
    loading?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export const ConfirmDialog = ({
    open,
    title,
    message,
    confirmLabel,
    tone = 'default',
    loading = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) => {
    useEffect(() => {
        if (!open || loading) return undefined;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onCancel();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, loading, onCancel]);

    if (!open) return null;

    const confirmClass =
        tone === 'danger'
            ? 'bg-[#d64558] hover:bg-[#c03b4d]'
            : 'bg-[#5b4bd6] hover:bg-[#4c3dc0]';

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#101b35]/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
        >
            <div className="w-full max-w-md rounded-2xl bg-[#ffffff] p-6 shadow-xl">
                <h3 id="confirm-dialog-title" className="text-base font-bold text-[#101b35]">
                    {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748b]">{message}</p>

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onCancel}
                        className="cursor-pointer rounded-lg border border-[#dce1eb] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#101b35] hover:bg-[#f3f5fa] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onConfirm}
                        className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold text-[#ffffff] disabled:cursor-not-allowed disabled:opacity-50 ${confirmClass}`}
                    >
                        {loading ? 'Processing…' : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
};
