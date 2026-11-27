import { motion } from 'framer-motion';
import birthdayGirlPhoto from '../../assets/birthday-girl.jpg';

export type PortraitLightingMode = 'candlelight' | 'moonlight' | 'lantern';

export interface FramedPortraitProps {
  readonly lighting: PortraitLightingMode;
  readonly className?: string;
}

/**
 * Heirloom brass-and-ivory framed portrait standing on the twilight terrace table,
 * reflecting warm candlelight or saffron lantern light softly across its glass.
 */
export function FramedPortrait({ lighting, className = '' }: FramedPortraitProps) {
  const isWarm = lighting === 'candlelight' || lighting === 'lantern';

  const glowColor =
    lighting === 'lantern'
      ? 'rgba(248, 178, 66, 0.42)'
      : lighting === 'candlelight'
        ? 'rgba(246, 194, 96, 0.36)'
        : 'rgba(150, 180, 232, 0.18)';

  return (
    <motion.figure
      initial={{ opacity: 0, y: 14, rotate: -2.2 }}
      animate={{ opacity: 1, y: 0, rotate: -1.8 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      className={`relative flex flex-col items-center select-none ${className}`}
    >
      {/* Ambient brass/candlelight halo cast behind the portrait frame */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-3xl blur-2xl"
        animate={{
          backgroundColor: glowColor,
          opacity: isWarm ? [0.65, 0.92, 0.72] : 0.45,
        }}
        transition={
          isWarm
            ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.9 }
        }
      />

      {/* Outer Gilded Antique-Brass Frame */}
      <div className="relative z-10 rounded-[1.15rem] bg-gradient-to-br from-[#fae7b8] via-[#b98532] to-[#6b4413] p-[3px] shadow-[0_18px_38px_rgba(0,0,0,0.72),0_0_24px_rgba(212,166,84,0.28)]">
        {/* Inner Ivory-Parchment Mat */}
        <div className="relative rounded-[0.98rem] bg-gradient-to-b from-[#f6eedb] to-[#e4d5b6] p-2 sm:p-2.5">
          {/* Corner decorative brass pins */}
          <span
            className="pointer-events-none absolute left-1.5 top-1.5 h-1 w-1 rounded-full bg-brass-600/70"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute right-1.5 top-1.5 h-1 w-1 rounded-full bg-brass-600/70"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-1.5 left-1.5 h-1 w-1 rounded-full bg-brass-600/70"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-1.5 right-1.5 h-1 w-1 rounded-full bg-brass-600/70"
            aria-hidden="true"
          />

          {/* Recessed Portrait Window */}
          <div className="relative h-44 w-32 overflow-hidden rounded-[0.55rem] border border-brass-600/45 bg-twilight-950 shadow-[inset_0_2px_10px_rgba(0,0,0,0.55)] sm:h-52 sm:w-40">
            <img
              src={birthdayGirlPhoto}
              alt="Framed birthday portrait"
              className="h-full w-full object-cover object-top"
            />

            {/* Subtle warm candlelight reflection sweeping across the frame glass */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(125deg, rgba(255, 240, 200, 0.26) 0%, rgba(255, 214, 130, 0.08) 38%, transparent 62%)',
              }}
              animate={{
                opacity: isWarm ? [0.5, 0.88, 0.58] : 0.25,
              }}
              transition={
                isWarm
                  ? { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 0.8 }
              }
            />

            {/* Warm edge vignette to harmonize portrait with midnight terrace */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 shadow-[inset_0_0_22px_rgba(12,8,18,0.45)]"
            />
          </div>
        </div>
      </div>

      {/* Brass easel base shadow resting on the terrace table */}
      <div
        aria-hidden="true"
        className="mt-1.5 h-2.5 w-28 rounded-full bg-black/55 blur-sm sm:w-36"
      />
    </motion.figure>
  );
}
