import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Kawantra ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error) {
          friendlyMessage = `Akses data ditolak atau gagal (${parsed.operationType || 'operasi'}): ${parsed.error}`;
        }
      } catch {
        // Keep plain string message
      }

      return (
        <div className="min-h-screen bg-[#F7F6F2] text-[#171614] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#FDFCF9] border border-stone-200 rounded-xl p-8">
            <p className="text-xs font-mono uppercase tracking-widest text-[#114CB6] mb-3">
              Pemberitahuan Sistem
            </p>
            <h1 className="font-serif text-3xl font-semibold text-[#171614] mb-3">
              Terjadi Gangguan Memuat Halaman
            </h1>
            <p className="text-sm text-[#5C5852] leading-relaxed mb-6 break-words">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#114CB6] text-white rounded-lg hover:bg-[#0C3A8F] transition-colors whitespace-nowrap"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
