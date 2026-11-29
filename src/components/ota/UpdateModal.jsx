import { useEffect, useId, useRef } from 'react';
import { AlertCircle, Download, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button.jsx';

export function UpdateModal({
  update,
  downloading,
  progress,
  error,
  onUpdateNow,
  onUpdateLater,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (update && !dialog.open) {
      dialog.showModal();
    } else if (!update && dialog.open) {
      dialog.close();
    }
  }, [update]);

  return (
    <dialog
      ref={dialogRef}
      closedby={downloading ? 'none' : 'closerequest'}
      aria-labelledby={titleId}
      onCancel={(e) => {
        if (downloading) {
          e.preventDefault();
          return;
        }
        onUpdateLater?.();
      }}
      className="studio-modal"
    >
      <div className="rounded-2xl bg-[#121215] border border-white/[0.08] border-t-white/[0.12] p-5 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#6366F1]/15 border border-[#6366F1]/30 text-[#818CF8] flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h1
                id={titleId}
                className="text-base font-semibold tracking-tight text-[#FAFAFA]"
              >
                Update Available
              </h1>
              {update?.version && (
                <p className="text-xs text-[#818CF8] font-medium tabular-nums">
                  v{update.version}
                </p>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-[#A1A1AA] leading-relaxed whitespace-pre-line">
          {update?.changelog}
        </p>

        {downloading && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A1A1AA]">Downloading update bundle…</span>
              <span className="text-[#818CF8] font-semibold tabular-nums">
                {progress}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#09090B] border border-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#6366F1] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3 py-2 text-xs text-[#F87171]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={downloading}
            onClick={onUpdateLater}
          >
            Update Later
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={downloading}
            onClick={onUpdateNow}
          >
            {!downloading && <Download className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{downloading ? 'Updating…' : 'Update Now'}</span>
          </Button>
        </div>
      </div>
    </dialog>
  );
}
