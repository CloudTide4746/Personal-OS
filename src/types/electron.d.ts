export {};

declare global {
  interface Window {
    personalOS?: {
      app: {
        getVersion(): Promise<string>;
        openExternal(url: string): Promise<boolean>;
        onNavigate(callback: (route: string) => void): () => void;
      };
      widget: {
        getEnabled(): Promise<boolean>;
        setEnabled(enabled: boolean): Promise<boolean>;
        openMain(): Promise<void>;
        showMenu(running: boolean): Promise<void>;
        dragStart(): void;
        dragMove(): void;
        dragEnd(): void;
        onVisibility(callback: (enabled: boolean) => void): () => void;
        onAction(callback: (action: string) => void): () => void;
      };
      window: {
        minimize(): Promise<void>;
        toggleMaximize(): Promise<boolean>;
        isMaximized(): Promise<boolean>;
        close(): Promise<void>;
      };
    };
  }
}
