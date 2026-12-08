import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class FirestoreErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F1] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DED4C4] rounded-xl p-6 space-y-4 text-center">
            <h1 className="text-lg font-bold text-[#141413]">MIPS STORE</h1>
            <p className="text-sm text-[#5C574F]">
              حدث خطأ غير متوقع أثناء الاتصال بالمتجر. يرجى تحديث الصفحة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              تحديث الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
