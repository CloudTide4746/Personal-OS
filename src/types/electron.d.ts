export {};

declare global {
  interface Window {
    personalOS?: {
      app: {
        getVersion(): Promise<string>;
        openExternal(url: string): Promise<boolean>;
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
