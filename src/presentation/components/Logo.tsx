import { useId } from 'react';

interface LogoProps {
  compact?: boolean;
  inverted?: boolean;
}

export function Logo({ compact = false, inverted = false }: LogoProps) {
  const tintId = useId();

  return (
    <div className={`brand${compact ? ' brandCompact' : ''}${inverted ? ' brandInverted' : ''}`}>
      {inverted ? (
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
          <defs>
            <filter id={tintId} colorInterpolationFilters="sRGB">
              <feColorMatrix
                in="SourceGraphic"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.2126 -0.7152 -0.0722 0 1"
                result="ink"
              />
              <feComposite in="ink" in2="SourceAlpha" operator="in" result="mask" />
              <feFlood floodColor="var(--yellow)" />
              <feComposite in2="mask" operator="in" />
            </filter>
          </defs>
        </svg>
      ) : null}
      <img
        className="brandLogo"
        style={inverted ? { filter: `url(#${tintId})` } : undefined}
        src={`${import.meta.env.BASE_URL}images/utfpr-logo.png`}
        alt="UTFPR — Universidade Tecnológica Federal do Paraná"
        width={200}
        height={150}
      />
    </div>
  );
}
