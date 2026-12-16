import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class CanvasErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D viewport fallback:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
          <img
            src={`${import.meta.env.BASE_URL}og-kraft-09.png`}
            alt="Эспрессо-машина KRAFT 09"
            width={420}
            height={420}
            className="max-h-[70%] w-auto object-contain"
          />
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            Интерактивный WebGL-просмотр недоступен в этом браузере. Конфигурация цены и предзаказ
            работают в штатном режиме.
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}
