import { useState, useCallback, useRef } from "react";

interface ToastState {
  message: string;
  visible: boolean;
}

export function useToast() {
  const [state, setState] = useState<ToastState>({ message: "", visible: false });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, durationMs = 2200) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setState({ message, visible: true });
    timerRef.current = setTimeout(() => {
      setState((prev) => ({ ...prev, visible: false }));
    }, durationMs);
  }, []);

  return { toastMessage: state.message, toastVisible: state.visible, showToast };
}
