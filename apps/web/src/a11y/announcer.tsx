// inclusive-ui R3.6 (task 6.1): the one polite live region of the shell. It starts empty, so nothing is read on page
// load. It is clip-hidden (not display none), so screen readers still read it. Errors use their own Notice and are
// not repeated here.
import { createContext, useContext, useState, type ReactNode } from 'react';

const AnnounceContext = createContext<(text: string) => void>(() => undefined);

export function AnnouncerProvider({ children }: { readonly children?: ReactNode }) {
  const [text, setText] = useState('');
  return (
    <AnnounceContext.Provider value={setText}>
      {children}
      <div className="visually-hidden" role="status" aria-live="polite">
        {text}
      </div>
    </AnnounceContext.Provider>
  );
}

/** Returns the function that writes a message into the live region. Outside the provider it does nothing. */
export function useAnnounce(): (text: string) => void {
  return useContext(AnnounceContext);
}
