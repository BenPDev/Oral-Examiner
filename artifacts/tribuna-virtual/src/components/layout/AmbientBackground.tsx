interface Props {
  variant?: 'login' | 'app';
}

export function AmbientBackground({ variant = 'app' }: Props) {
  const isLogin = variant === 'login';

  const blob1Style = {
    background: isLogin
      ? 'radial-gradient(circle, rgba(230,57,70,0.14) 0%, transparent 70%)'
      : 'radial-gradient(circle, rgba(230,57,70,0.07) 0%, transparent 70%)',
  };

  const blob2Style = {
    background: isLogin
      ? 'radial-gradient(circle, rgba(240,240,240,0.06) 0%, transparent 70%)'
      : 'radial-gradient(circle, rgba(240,240,240,0.03) 0%, transparent 70%)',
  };

  return (
    <>
      <div className={`platform-bg platform-bg--${variant}`} aria-hidden="true">
        <div className="mesh-blob blob-1" style={blob1Style} />
        <div className="mesh-blob blob-2" style={blob2Style} />
      </div>
      <div className="platform-noise" aria-hidden="true" />
    </>
  );
}
