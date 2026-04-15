import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { LogOut } from 'lucide-react';

export function LogoutAnimation({ onComplete }: { onComplete: () => void }) {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const t = setTimeout(() => {
      onComplete();
      setLocation('/login');
    }, 1200);
    return () => clearTimeout(t);
  }, [onComplete, setLocation]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'var(--bg)', backdropFilter: 'blur(4px)' }}>
      <div className="flex flex-col items-center gap-4">
        <div style={{
          width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'linear-gradient(135deg, var(--cyan), #0080ff)',
          clipPath: 'polygon(50% 0%,95% 25%,95% 75%,50% 100%,5% 75%,5% 25%)',
        }}>
          <LogOut className="h-5 w-5" style={{ color: '#000' }} />
        </div>
        <p style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, color: 'var(--text)',
          fontSize: 14, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Session Terminated
        </p>
        <p style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 10,
          color: 'var(--text3)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
          N0vapanel · Signing out...
        </p>
      </div>
    </div>
  );
}
