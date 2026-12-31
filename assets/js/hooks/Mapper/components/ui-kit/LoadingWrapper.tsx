import React, { useEffect, useState } from 'react';
import { ProgressSpinner } from 'primereact/progressspinner';

type LoadingWrapperProps = {
  loading?: boolean;
  /** How long loading has to last before the overlay shows, so quick refreshes don't flash. */
  delay?: number;
  children: React.ReactNode;
};

export const LoadingWrapper: React.FC<LoadingWrapperProps> = ({ loading, delay = 0, children }) => {
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    if (!loading || delay === 0) {
      return;
    }

    const timer = setTimeout(() => setWaited(true), delay);
    return () => {
      clearTimeout(timer);
      setWaited(false);
    };
  }, [loading, delay]);

  const visible = loading && (delay === 0 || waited);

  return (
    <div className="relative w-full h-full">
      {children}
      {visible && (
        <div className="absolute inset-0 bg-stone-950/50 flex items-center justify-center z-10">
          <ProgressSpinner
            style={{ width: '50px', height: '50px' }}
            strokeWidth="2"
            fill="transparent"
            animationDuration="2s"
          />
        </div>
      )}
    </div>
  );
};
