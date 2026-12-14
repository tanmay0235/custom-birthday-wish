import { useId } from 'react';

interface DeepamSpec {
  readonly id: number;
  readonly angleDeg: number;
  readonly x: number;
  readonly y: number;
  readonly depthScale: number;
  readonly delaySec: number;
  readonly isFront: boolean;
}

const THALI_CENTER_X = 190;
const THALI_CENTER_Y = 114;
const THALI_PERSPECTIVE_Y = 0.42;
const DEEPAM_ORBIT_RADIUS = 148;

// 8 traditional clay/brass deepam evenly spaced in a circle around the thali perimeter:
// 4 rear lamps (behind cake stand, smaller) & 4 front lamps (in front of pedestal, slightly larger).
const THALI_DEEPAMS: readonly DeepamSpec[] = [
  22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5,
].map((angleDeg, idx) => {
  const rad = (angleDeg * Math.PI) / 180;
  const sinVal = Math.sin(rad);
  const cosVal = Math.cos(rad);
  return {
    id: idx + 1,
    angleDeg,
    x: THALI_CENTER_X + DEEPAM_ORBIT_RADIUS * cosVal,
    y: THALI_CENTER_Y + DEEPAM_ORBIT_RADIUS * sinVal * THALI_PERSPECTIVE_Y,
    depthScale: 0.8 + ((sinVal + 1) / 2) * 0.34,
    delaySec: (idx % 4) * -0.26,
    isFront: sinVal > 0,
  };
});

function TraditionalDeepam({
  spec,
  uid,
}: {
  readonly spec: DeepamSpec;
  readonly uid: string;
}) {
  return (
    <g transform={`translate(${spec.x.toFixed(1)} ${spec.y.toFixed(1)}) scale(${spec.depthScale.toFixed(3)})`}>
      {/* Soft radial amber halo cast over the nearby rangoli petals */}
      <ellipse cx="0" cy="-6" rx="28" ry="15" fill={`url(#deepam-halo-${uid})`} />

      {/* Grounded contact shadow under the clay/brass diya */}
      <ellipse cx="0" cy="4.2" rx="11.5" ry="4.2" fill="rgba(20, 9, 4, 0.48)" />

      {/* Traditional pointed terracotta-and-brass oil lamp bowl */}
      <path
        d="M -11 -1 C -10 6, 10 6, 11 -1 C 8 -3.5, 4 -5, 0 -6.5 C -4 -5, -8 -3.5, -11 -1 Z"
        fill={`url(#deepam-bowl-${uid})`}
        stroke="#e8bc68"
        strokeOpacity="0.65"
        strokeWidth="0.7"
      />
      {/* Glowing golden oil pool inside the diya bowl */}
      <ellipse cx="0" cy="-1.4" rx="8.2" ry="2.7" fill="#5e240c" />
      <ellipse cx="0" cy="-1.5" rx="6.6" ry="2" fill={`url(#deepam-oil-${uid})`} />

      {/* Tiny pure-CSS 60fps upright teardrop flame pinned strictly at (0, -3.5) */}
      <g transform="translate(0 -3.5)">
        <g
          className="camp-deepam-flame"
          style={{ animationDelay: `${spec.delaySec}s` }}
        >
          <path
            d="M 0 1 C -4.6 -3.2, -4.2 -11.5, 0 -17 C 4.2 -11.5, 4.6 -3.2, 0 1 Z"
            fill={`url(#deepam-flame-outer-${uid})`}
          />
          <path
            d="M 0 0 C -2.4 -2.8, -2.2 -8.2, 0 -12.5 C 2.2 -8.2, 2.4 -2.8, 0 0 Z"
            fill="#fde047"
          />
          <path
            d="M 0 -0.6 C -1.1 -2.2, -1 -5.2, 0 -7.6 C 1 -5.2, 1.1 -2.2, 0 -0.6 Z"
            fill="#fffef7"
          />
        </g>
      </g>
    </g>
  );
}

export interface FlowerRangoliSvgProps {
  /**
   * 'back': renders the foreshortened brass-and-cream thali platter, flower rangoli,
   *         and the 4 rear deepam behind the cake stand pedestal.
   * 'front': renders the 4 front deepam cleanly in front of the cake stand pedestal
   *          for authentic 3D depth layering.
   */
  readonly layer?: 'back' | 'front';
}

/**
 * Grounded decorative brass-and-cream platter (`thali`) containing a colorful
 * flower rangoli and a circular ring of 8 lit traditional clay/brass deepam
 * (4 rear behind the cake stand, 4 front in front of the cake stand).
 *
 * Only the flat platter & rangoli are foreshortened (`scale(1, 0.42)`); the 8
 * deepam sit on the exact perspective ellipse while remaining upright at 1:1
 * vertical proportion so every flame burns naturally upward at 60fps.
 */
export function FlowerRangoliSvg({ layer = 'back' }: FlowerRangoliSvgProps) {
  const uid = useId().replace(/:/g, '');

  const leafCount = 16;
  const marigoldCount = 20;
  const innerCount = 14;

  const leaves = Array.from({ length: leafCount }, (_, i) => (i * 360) / leafCount);
  const marigolds = Array.from({ length: marigoldCount }, (_, i) => (i * 360) / marigoldCount);
  const innerPetals = Array.from({ length: innerCount }, (_, i) => (i * 360) / innerCount);

  const layerDeepams = THALI_DEEPAMS.filter((d) =>
    layer === 'front' ? d.isFront : !d.isFront,
  );

  return (
    <svg
      viewBox="0 0 380 228"
      className="camp-flower-rangoli-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`thali-brass-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f2d694" />
          <stop offset="28%" stopColor="#c9953e" />
          <stop offset="56%" stopColor="#8f611e" />
          <stop offset="82%" stopColor="#e5be6d" />
          <stop offset="100%" stopColor="#6e4812" />
        </linearGradient>

        <radialGradient id={`thali-cream-floor-${uid}`} cx="48%" cy="44%" r="54%">
          <stop offset="0%" stopColor="#fcf7eb" />
          <stop offset="68%" stopColor="#efe4cf" />
          <stop offset="92%" stopColor="#d9c6a5" />
          <stop offset="100%" stopColor="#bfa47c" />
        </radialGradient>

        <radialGradient id={`thali-wood-shadow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="62%" stopColor="rgba(6, 3, 2, 0.82)" />
          <stop offset="88%" stopColor="rgba(10, 5, 3, 0.45)" />
          <stop offset="100%" stopColor="rgba(10, 5, 3, 0)" />
        </radialGradient>

        <linearGradient id={`deepam-bowl-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d98943" />
          <stop offset="45%" stopColor="#9d461d" />
          <stop offset="100%" stopColor="#5e240e" />
        </linearGradient>

        <radialGradient id={`deepam-oil-${uid}`} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>

        <radialGradient id={`deepam-halo-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(255, 224, 130, 0.65)" />
          <stop offset="48%" stopColor="rgba(245, 158, 11, 0.25)" />
          <stop offset="100%" stopColor="rgba(245, 158, 11, 0)" />
        </radialGradient>

        <linearGradient id={`deepam-flame-outer-${uid}`} x1="50%" y1="100%" x2="50%" y2="0%">
          <stop offset="0%" stopColor="#ea580c" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
      </defs>

      {layer === 'back' && (
        <g transform={`translate(${THALI_CENTER_X} ${THALI_CENTER_Y}) scale(1 ${THALI_PERSPECTIVE_Y})`}>
          {/* Grounded dark contact shadow resting on the wood grain */}
          <circle cx="0" cy="14" r="184" fill={`url(#thali-wood-shadow-${uid})`} />

          {/* Lower 3D metallic underside lip of the raised brass platter */}
          <circle cx="0" cy="8" r="176" fill="#54360d" />

          {/* Raised antique-brass metallic thali rim */}
          <circle
            cx="0"
            cy="0"
            r="176"
            fill={`url(#thali-brass-rim-${uid})`}
            stroke="#fae5b2"
            strokeOpacity="0.65"
            strokeWidth="2"
          />

          {/* Inner dark recessed bevel lip inside the brass rim */}
          <circle cx="0" cy="0" r="165" fill="#7c541a" />

          {/* Warm cream-ivory platter floor */}
          <circle
            cx="0"
            cy="0"
            r="161"
            fill={`url(#thali-cream-floor-${uid})`}
            stroke="rgba(196, 152, 74, 0.55)"
            strokeWidth="1.5"
          />

          {/* Delicate chased brass ring engraved along the platter floor */}
          <circle
            cx="0"
            cy="0"
            r="155"
            fill="none"
            stroke="#c89a45"
            strokeOpacity="0.52"
            strokeWidth="1.3"
            strokeDasharray="6 4"
          />

          {/* 1. Outer Ring: Tiny Deep-Green Leaf Accents */}
          {leaves.map((deg) => (
            <g key={`leaf-${deg}`} transform={`rotate(${deg}) translate(128 0)`}>
              <path
                d="M -8 0 C -2 -9, 8 -8.5, 16 0 C 8 8.5, -2 9, -8 0 Z"
                fill="#2f6f3e"
                stroke="#4e9a5d"
                strokeWidth="1.2"
              />
            </g>
          ))}

          {/* 2. Marigold Orange Outer Petal Ring */}
          {marigolds.map((deg) => (
            <g key={`orange-${deg}`} transform={`rotate(${deg}) translate(111 0)`}>
              <circle cx="0" cy="0" r="16" fill="#ea580c" />
              <circle cx="-2.4" cy="-2.4" r="10.8" fill="#f97316" />
            </g>
          ))}

          {/* 3. White Jasmine Accent Dots Nesting Between Orange & Yellow Rings */}
          {marigolds.map((deg) => (
            <g key={`jasmine-outer-${deg}`} transform={`rotate(${deg + 9}) translate(99 0)`}>
              <circle cx="0" cy="0" r="5.4" fill="#fffdf7" />
            </g>
          ))}

          {/* 4. Bright Saffron-Yellow Petal Ring */}
          {marigolds.map((deg) => (
            <g key={`yellow-${deg}`} transform={`rotate(${deg + 9}) translate(86 0)`}>
              <circle cx="0" cy="0" r="13.5" fill="#eab308" />
              <circle cx="-1.8" cy="-1.8" r="9" fill="#fde047" />
            </g>
          ))}

          {/* 5. Deep Rose-Pink Inner Floral Ring */}
          {innerPetals.map((deg) => (
            <g key={`rose-${deg}`} transform={`rotate(${deg}) translate(66 0)`}>
              <circle cx="0" cy="0" r="12.5" fill="#be123c" />
              <circle cx="-1.8" cy="-1.8" r="8.2" fill="#f43f5e" />
            </g>
          ))}

          {/* 6. Delicate White Jasmine Inner Garland Framing the Cake Stand Foot */}
          {innerPetals.map((deg) => (
            <g key={`jasmine-inner-${deg}`} transform={`rotate(${deg + 13}) translate(52 0)`}>
              <circle cx="0" cy="0" r="4.8" fill="#fffef9" />
              <circle cx="0" cy="0" r="1.8" fill="#fde047" />
            </g>
          ))}

          {/* Grounded central contact shadow directly under the ceramic cake stand pedestal */}
          <circle cx="0" cy="2" r="44" fill="rgba(54, 34, 18, 0.24)" />
        </g>
      )}

      {/* Upright, depth-scaled traditional clay/brass deepam on the thali perimeter */}
      <g>
        {layerDeepams.map((spec) => (
          <TraditionalDeepam key={spec.id} spec={spec} uid={uid} />
        ))}
      </g>
    </svg>
  );
}
