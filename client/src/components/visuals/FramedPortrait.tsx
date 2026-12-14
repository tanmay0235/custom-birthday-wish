import birthdayGirlPhoto from '../../assets/birthday-girl.jpg';
import './FramedPortrait.css';

export type PortraitLightingMode = 'candlelight' | 'moonlight' | 'lantern';

export interface FramedPortraitProps {
  readonly lighting: PortraitLightingMode;
  readonly className?: string;
}

function CornerBotanicalFlourish({ className }: { readonly className: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={`easel-corner-flourish ${className}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Delicate vintage brass scrolled corner vine & tiny botanical rosette */}
      <path
        d="M 2 22 C 2 11, 6 4, 22 2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M 4 15 C 6 10, 10 6, 15 4"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeOpacity="0.82"
        strokeLinecap="round"
      />
      {/* Tiny corner floral rosette */}
      <circle cx="5.5" cy="5.5" r="2.2" fill="currentColor" />
      <circle cx="5.5" cy="5.5" r="0.9" fill="#8b5d1a" />
      {/* Tiny brass botanical leaves along both moldings */}
      <path
        d="M 11 4.5 C 13 2.5, 16.5 2.5, 18.5 4.2 C 16 5.8, 13 6, 11 4.5 Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
      <path
        d="M 4.5 11 C 2.5 13, 2.5 16.5, 4.2 18.5 C 5.8 16, 6 13, 4.5 11 Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
    </svg>
  );
}

/**
 * Ornate vintage-botanical antique brass tabletop easel frame standing beside
 * the floral birthday cake on the rustic camp table, angled slightly toward the
 * cake (-3deg) with engraved corner flourishes, a 4px cream linen mat, diagonal
 * glass sheen, and a visible rear brass easel kickstand and contact shadow.
 */
export function FramedPortrait({ lighting, className = '' }: FramedPortraitProps) {
  const isWarm = lighting === 'candlelight' || lighting === 'lantern';

  const glowColor =
    lighting === 'lantern'
      ? 'rgba(248, 178, 66, 0.36)'
      : lighting === 'candlelight'
        ? 'rgba(246, 194, 96, 0.32)'
        : 'rgba(150, 180, 232, 0.16)';

  return (
    <figure className={`easel-portrait-figure ${className}`}>
      {/* Ambient candlelight halo cast behind the antique brass frame */}
      <div
        aria-hidden="true"
        className={`easel-portrait-halo ${isWarm ? 'easel-portrait-halo--warm' : ''}`}
        style={{
          backgroundColor: glowColor,
          opacity: isWarm ? 0.78 : 0.42,
        }}
      />

      {/* Visible rear brass easel kickstand leg & backward tabletop shadow */}
      <div aria-hidden="true" className="easel-kickstand-leg" />
      <div aria-hidden="true" className="easel-kickstand-shadow" />

      {/* Outer burnished-gold & warm-bronze beveled molding */}
      <div className="easel-brass-molding">
        <CornerBotanicalFlourish className="easel-corner-flourish--tl" />
        <CornerBotanicalFlourish className="easel-corner-flourish--tr" />
        <CornerBotanicalFlourish className="easel-corner-flourish--bl" />
        <CornerBotanicalFlourish className="easel-corner-flourish--br" />

        <div className="easel-bronze-bevel">
          {/* Warm cream linen mat framing a widened, backlit portrait aperture */}
          <div className="easel-linen-mat">
            <div className="easel-photo-window">
              <img
                src={birthdayGirlPhoto}
                alt="Framed birthday portrait on the camp table"
                className="easel-photo-img"
              />
              <div aria-hidden="true" className="easel-photo-backlight-rim" />
            </div>
          </div>
        </div>
      </div>

      {/* Soft warm contact shadow beneath the easel frame */}
      <div aria-hidden="true" className="easel-contact-shadow" />
    </figure>
  );
}
