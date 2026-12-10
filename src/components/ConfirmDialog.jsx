import { createContext, useCallback, useContext, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";

const ConfirmCtx = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null); // {message, title}
  const resolver = useRef(null);

  const confirm = useCallback((message, title = "Please confirm") => {
    setState({ message, title });
    return new Promise((resolve) => { resolver.current = resolve; });
  }, []);

  const close = (result) => {
    setState(null);
    if (resolver.current) resolver.current(result);
    resolver.current = null;
  };

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {state && (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
          <div className="modal-box max-w-sm">
            <div className="p-5">
              <div className="flex items-center gap-2 mb-2 text-amber-600">
                <AlertTriangle size={18} />
                <h3 className="font-semibold text-slate-800">{state.title}</h3>
              </div>
              <p className="text-sm text-slate-600 mb-5">{state.message}</p>
              <div className="flex gap-2 justify-end">
                <button className="btn-secondary" onClick={() => close(false)}>Cancel</button>
                <button className="btn-danger" onClick={() => close(true)}>Confirm</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  );
}

export function useConfirm() {
  return useContext(ConfirmCtx);
}
