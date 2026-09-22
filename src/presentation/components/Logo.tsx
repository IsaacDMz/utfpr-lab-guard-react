interface LogoProps {
  compact?: boolean;
  inverted?: boolean;
}

export function Logo({ compact = false, inverted = false }: LogoProps) {
  return (
    <div className={inverted ? 'brand brandInverted' : 'brand'}>
      <div className="mark">
        <span>UT</span>
      </div>
      <div className="brandText">
        <strong>UTFPR</strong>
        {!compact ? <span>Univ. Tecnológica Federal</span> : null}
      </div>
    </div>
  );
}
