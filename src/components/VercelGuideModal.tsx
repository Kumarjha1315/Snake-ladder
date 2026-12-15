import { ExternalLink, X } from 'lucide-react';

interface VercelGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function VercelGuideModal({ isOpen, onClose }: VercelGuideModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vercel-guide-title"
    >
      <div
        className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center justify-between">
          <h2 id="vercel-guide-title" className="font-display text-xl font-bold">
            Deploy to Vercel
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Vercel deployment guide"
            className="flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          This project includes a preconfigured <code className="font-mono-num">vercel.json</code> for
          static Vite builds and SPA routing. Deploy it to your Vercel account using either method:
        </p>

        <div className="space-y-3 text-sm">
          <div className="rounded-xl border p-3.5 space-y-1" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="font-semibold">Option 1: Vercel CLI</div>
            <pre
              className="mt-1.5 overflow-x-auto rounded-lg p-2.5 font-mono-num text-xs"
              style={{ backgroundColor: 'var(--bg-surface-muted)' }}
            >
              npm install -g vercel{'\n'}npm run build{'\n'}vercel --prod
            </pre>
          </div>

          <div className="rounded-xl border p-3.5 space-y-1" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="font-semibold">Option 2: GitHub + Vercel Dashboard</div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Push this repository to GitHub, select <strong>Add New Project</strong> in Vercel, and
              import it. Vercel detects Vite automatically using{' '}
              <code className="font-mono-num">npm run build</code> and output directory{' '}
              <code className="font-mono-num">dist</code>.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
            }}
          >
            <ExternalLink size={14} />
            <span>Done</span>
          </button>
        </div>
      </div>
    </div>
  );
}
