import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Cilad aan la filayn ayaa dhacday.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Shaqadoon UI Error:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FDFCFF] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-[#C5C6CF] bg-[#FFFFFF] p-6 flex flex-col gap-4 text-center items-center">
            <div className="w-12 h-12 rounded-lg bg-[#FFEEDE] text-[#472A00] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-headline text-xl font-bold text-[#0B1C30]">
              Cilad farsamo ayaa dhacday
            </h2>
            <p className="text-sm text-[#44474E]">
              Waan ka xunnahay, boggu wuxuu la kulmay cilad xog-gudbin ah. Fadlan dib u cusbooneysii bogga.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-10 rounded-lg bg-[#0F2547] text-white text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Isku day mar kale</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
