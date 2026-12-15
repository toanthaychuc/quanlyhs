import React from 'react';

export const DEFAULT_MASCOT_BREED = 'shiba';

export const MASCOT_BREEDS = [
  { id: 'shiba', name: 'Shiba vàng' },
  { id: 'husky-sprint', name: 'Husky đỏ cổ' },
  { id: 'alaska', name: 'Husky xám' },
  { id: 'husky-chubby', name: 'Husky khăn hồng' },
  { id: 'pug', name: 'Chó Pug' },
];

const INK = '#2f1e14';

const PALETTES = {
  shiba: {
    fur: '#f7a03c',
    furDark: '#de7c22',
    highlight: '#fcc26b',
    light: '#fff6df',
    earIn: '#ffd6a5',
    cheek: '#fca5a5',
    tongue: '#fb7185',
    collar: null,
    bandana: null,
    isPug: false,
    isHuskyMask: false,
    isSprintTail: false,
    isChubby: false,
  },
  'husky-sprint': {
    fur: '#626a73',
    furDark: '#4a5159',
    highlight: '#848d97',
    light: '#ffffff',
    earIn: '#f5b8c2',
    cheek: '#fda4af',
    tongue: '#f87185',
    collar: '#d9383a',
    bandana: null,
    isPug: false,
    isHuskyMask: true,
    isSprintTail: true,
    isChubby: false,
  },
  alaska: {
    fur: '#79828b',
    furDark: '#5e6770',
    highlight: '#9ca5ae',
    light: '#ffffff',
    earIn: '#f5b8c2',
    cheek: '#fda4af',
    tongue: '#fb7185',
    collar: null,
    bandana: null,
    isPug: false,
    isHuskyMask: true,
    isSprintTail: false,
    isChubby: false,
  },
  'husky-chubby': {
    fur: '#2f343c',
    furDark: '#1e2228',
    highlight: '#4b525e',
    light: '#ffffff',
    earIn: '#f9a8b8',
    cheek: '#fda4af',
    tongue: '#fb7185',
    collar: null,
    bandana: '#f28492',
    isPug: false,
    isHuskyMask: true,
    isSprintTail: false,
    isChubby: true,
  },
  pug: {
    fur: '#dcd0bc',
    furDark: '#c2b39b',
    highlight: '#ece3d3',
    light: '#e8decb',
    earIn: '#27262a',
    cheek: '#f5a5ad',
    tongue: '#f46d86',
    collar: null,
    bandana: null,
    isPug: true,
    isHuskyMask: false,
    isSprintTail: false,
    isChubby: false,
  },
};

function getPalette(breed) {
  return PALETTES[breed] || PALETTES.shiba;
}

/**
 * Shared cel-shaded head tailored per breed (Shiba, Husky variants, Pug).
 */
function DogHead({ breed, headRef, earLRef, earRRef, eyeOpenRef, eyeHappyRef, isFront = false, sleeping = false }) {
  const pal = getPalette(breed);

  // Pug has distinctive folded floppy dark ears, dark velvety muzzle & forehead wrinkles
  if (pal.isPug) {
    const cx = isFront ? 36 : 45;
    const cy = isFront ? 22 : 21;
    return (
      <g ref={headRef} className="dog-head-joint">
        {/* Far floppy ear */}
        <g ref={earRRef} className="dog-ear-r">
          <path
            d={`M${cx + 8} ${cy - 10} C${cx + 16} ${cy - 10}, ${cx + 19} ${cy - 3}, ${cx + 15.5} ${cy + 2} C${cx + 13} ${cy + 3}, ${cx + 11} ${cy - 2}, ${cx + 9} ${cy - 6} Z`}
            fill="#2b292e"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>

        {/* Rounded pug head */}
        <ellipse cx={cx} cy={cy} rx={isFront ? 14.5 : 13.5} ry={isFront ? 12.2 : 11.4} fill={pal.fur} stroke={INK} strokeWidth="2.1" />

        {/* Forehead wrinkles */}
        <path d={`M${cx - 4.5} ${cy - 7} Q${cx} ${cy - 8.5} ${cx + 4.5} ${cy - 7}`} stroke="#7c6e5b" strokeWidth="1.25" strokeLinecap="round" fill="none" />
        <path d={`M${cx - 3.2} ${cy - 4.8} Q${cx} ${cy - 6} ${cx + 3.2} ${cy - 4.8}`} stroke="#7c6e5b" strokeWidth="1.1" strokeLinecap="round" fill="none" />

        {/* Near floppy ear */}
        <g ref={earLRef} className="dog-ear-l">
          <path
            d={`M${cx - 8} ${cy - 10} C${cx - 16} ${cy - 10}, ${cx - 19} ${cy - 2.5}, ${cx - 15} ${cy + 2.5} C${cx - 12.2} ${cy + 3.5}, ${cx - 11} ${cy - 2}, ${cx - 9} ${cy - 6} Z`}
            fill="#2b292e"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>

        {/* Dark pug muzzle mask */}
        <path
          d={`M${cx - 9} ${cy + 3} C${cx - 8} ${cy - 2}, ${cx + 8} ${cy - 2}, ${cx + 9} ${cy + 3} C${cx + 10} ${cy + 8.5}, ${cx + 5} ${cy + 11}, ${cx} ${cy + 10.6} C${cx - 5} ${cy + 11}, ${cx - 10} ${cy + 8.5}, ${cx - 9} ${cy + 3} Z`}
          fill="#2d2b30"
          stroke={INK}
          strokeWidth="1.6"
        />

        {/* Big glossy pug eyes */}
        {sleeping ? (
          <>
            <path d={`M${cx - 9.2} ${cy - 0.5} Q${cx - 6.5} ${cy + 2.2} ${cx - 3.8} ${cy - 0.5}`} stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
            <path d={`M${cx + 3.8} ${cy - 0.5} Q${cx + 6.5} ${cy + 2.2} ${cx + 9.2} ${cy - 0.5}`} stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
          </>
        ) : (
          <>
            <g ref={eyeOpenRef} style={{ transition: 'opacity 0.08s ease' }}>
              <circle cx={cx - 6.6} cy={cy - 1} r="3.2" fill="#18171a" stroke={INK} strokeWidth="1" />
              <circle cx={cx - 5.6} cy={cy - 2.1} r="1.15" fill="#ffffff" />
              <circle cx={cx - 7.4} cy={cy + 0.2} r="0.5" fill="#ffffff" />
              <circle cx={cx + 6.6} cy={cy - 1} r="3.2" fill="#18171a" stroke={INK} strokeWidth="1" />
              <circle cx={cx + 7.6} cy={cy - 2.1} r="1.15" fill="#ffffff" />
              <circle cx={cx + 5.8} cy={cy + 0.2} r="0.5" fill="#ffffff" />
            </g>
            <g ref={eyeHappyRef} style={{ opacity: 0, transition: 'opacity 0.08s ease' }}>
              <path d={`M${cx - 9.2} ${cy + 0.2} Q${cx - 6.6} ${cy - 3.2} ${cx - 4} ${cy + 0.2}`} stroke={INK} strokeWidth="2.1" strokeLinecap="round" fill="none" />
              <path d={`M${cx + 4} ${cy + 0.2} Q${cx + 6.6} ${cy - 3.2} ${cx + 9.2} ${cy + 0.2}`} stroke={INK} strokeWidth="2.1" strokeLinecap="round" fill="none" />
            </g>
          </>
        )}

        {/* Pug nose & happy pink tongue */}
        <ellipse cx={cx} cy={cy + 1.6} rx="2.6" ry="1.7" fill="#141316" />
        <ellipse cx={cx - 0.7} cy={cy + 1.1} rx="0.7" ry="0.4" fill="#ffffff" opacity="0.45" />
        <path d={`M${cx - 4.2} ${cy + 5.2} Q${cx} ${cy + 7.2} ${cx + 4.2} ${cy + 5.2}`} stroke="#141316" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        {!sleeping && (
          <path d={`M${cx - 2.4} ${cy + 5.8} C${cx - 2.5} ${cy + 9.8}, ${cx + 2.5} ${cy + 9.8}, ${cx + 2.4} ${cy + 5.8} Z`} fill={pal.tongue} stroke={INK} strokeWidth="1.2" />
        )}
      </g>
    );
  }

  // Pointed-ear breeds: Shiba, Husky Sprint, Alaska, Chubby Husky
  const chubbyRx = pal.isChubby ? 16.5 : 15;
  const chubbyRy = pal.isChubby ? 13.2 : 11.4;
  const cx = isFront ? 36 : 44.5;
  const cy = isFront ? 22 : 20.5;

  return (
    <g ref={headRef} className="dog-head-joint">
      {/* Far ear */}
      <g ref={earRRef} className="dog-ear-r">
        <path
          d={`M${cx + 5} ${cy - 8} C${cx + 7.5} ${cy - 17}, ${cx + 12.5} ${cy - 18.5}, ${cx + 15} ${cy - 14.5} C${cx + 16.8} ${cy - 11.2}, ${cx + 14.5} ${cy - 4.5}, ${cx + 10.5} ${cy - 2.5} Z`}
          fill={pal.furDark}
          stroke={INK}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d={`M${cx + 7.4} ${cy - 7.5} C${cx + 9.2} ${cy - 13.5}, ${cx + 11.8} ${cy - 14.5}, ${cx + 13.2} ${cy - 12.4} C${cx + 14} ${cy - 10.5}, ${cx + 12.8} ${cy - 6.5}, ${cx + 10.2} ${cy - 5} Z`}
          fill={pal.earIn}
        />
      </g>

      {/* Plump organic head */}
      <path
        d={`M${cx - chubbyRx} ${cy + 1} C${cx - chubbyRx - 0.5} ${cy - chubbyRy * 0.9}, ${cx - chubbyRx * 0.55} ${cy - chubbyRy}, ${cx} ${cy - chubbyRy} C${cx + chubbyRx * 0.55} ${cy - chubbyRy}, ${cx + chubbyRx + 0.5} ${cy - chubbyRy * 0.9}, ${cx + chubbyRx} ${cy + 1} C${cx + chubbyRx + 1.5} ${cy + 5.5}, ${cx + chubbyRx * 0.72} ${cy + chubbyRy * 0.98}, ${cx} ${cy + chubbyRy * 1.02} C${cx - chubbyRx * 0.72} ${cy + chubbyRy * 0.98}, ${cx - chubbyRx - 1.5} ${cy + 5.5}, ${cx - chubbyRx} ${cy + 1} Z`}
        fill={pal.fur}
        stroke={INK}
        strokeWidth="2.15"
        strokeLinejoin="round"
      />

      {/* Top highlight */}
      <path
        d={`M${cx - 7.5} ${cy - chubbyRy + 3.2} Q${cx} ${cy - chubbyRy + 1.2} ${cx + 6.5} ${cy - chubbyRy + 3}`}
        stroke={pal.highlight}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.6"
      />

      {/* Facial mask: Husky widow's peak vs Shiba cream cheeks */}
      {pal.isHuskyMask ? (
        <path
          d={`M${cx - chubbyRx + 1.4} ${cy + 1.5} C${cx - chubbyRx + 1.2} ${cy - 4.8}, ${cx - 6.5} ${cy - 6.2}, ${cx - 2.2} ${cy - 2.6} L${cx} ${cy - 0.2} L${cx + 2.2} ${cy - 2.6} C${cx + 6.5} ${cy - 6.2}, ${cx + chubbyRx - 1.2} ${cy - 4.8}, ${cx + chubbyRx - 1.4} ${cy + 1.5} C${cx + chubbyRx - 0.2} ${cy + 6.5}, ${cx + chubbyRx * 0.6} ${cy + chubbyRy - 1}, ${cx} ${cy + chubbyRy - 0.6} C${cx - chubbyRx * 0.6} ${cy + chubbyRy - 1}, ${cx - chubbyRx + 0.2} ${cy + 6.5}, ${cx - chubbyRx + 1.4} ${cy + 1.5} Z`}
          fill={pal.light}
        />
      ) : (
        <path
          d={`M${cx - chubbyRx + 1.3} ${cy + 2.6} C${cx - 11} ${cy - 0.5}, ${cx - 6} ${cy - 0.2}, ${cx - 3.2} ${cy + 1.2} C${cx - 1} ${cy - 1.4}, ${cx + 2} ${cy - 1.4}, ${cx + 4.2} ${cy + 1.2} C${cx + 7.2} ${cy - 0.2}, ${cx + 12} ${cy - 0.2}, ${cx + chubbyRx - 1.2} ${cy + 2.6} C${cx + chubbyRx - 0.4} ${cy + 6.8}, ${cx + 10} ${cy + chubbyRy - 0.8}, ${cx} ${cy + chubbyRy - 0.6} C${cx - 10} ${cy + chubbyRy - 0.8}, ${cx - chubbyRx + 0.4} ${cy + 6.8}, ${cx - chubbyRx + 1.3} ${cy + 2.6} Z`}
          fill={pal.light}
        />
      )}

      {/* Eyebrow dots */}
      <ellipse cx={cx - 5.6} cy={cy - 5.2} rx="1.9" ry="1.05" transform={`rotate(-12 ${cx - 5.6} ${cy - 5.2})`} fill={pal.light} />
      <ellipse cx={cx + 5.6} cy={cy - 5.2} rx="1.9" ry="1.05" transform={`rotate(12 ${cx + 5.6} ${cy - 5.2})`} fill={pal.light} />

      {/* Near ear — seamless base with open-bottom ink outline */}
      <g ref={earLRef} className="dog-ear-l">
        <path
          d={`M${cx - 14.2} ${cy - 4.8} C${cx - 16.5} ${cy - 13}, ${cx - 14.5} ${cy - 18.2}, ${cx - 10.6} ${cy - 17.4} C${cx - 7.5} ${cy - 16.6}, ${cx - 5.6} ${cy - 11.5}, ${cx - 5.8} ${cy - 7.2} Z`}
          fill={pal.fur}
        />
        <path
          d={`M${cx - 12.6} ${cy - 6.8} C${cx - 13.8} ${cy - 11.8}, ${cx - 12.5} ${cy - 14.5}, ${cx - 10.4} ${cy - 14} C${cx - 8.6} ${cy - 13.5}, ${cx - 7.6} ${cy - 10.2}, ${cx - 7.8} ${cy - 7.8} Z`}
          fill={pal.earIn}
        />
        <path
          d={`M${cx - 14.2} ${cy - 5.2} C${cx - 16.5} ${cy - 13}, ${cx - 14.5} ${cy - 18.2}, ${cx - 10.6} ${cy - 17.4} C${cx - 7.5} ${cy - 16.6}, ${cx - 5.6} ${cy - 11.5}, ${cx - 5.8} ${cy - 7.8}`}
          stroke={INK}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>

      {/* Eyes */}
      {sleeping ? (
        <>
          <path d={`M${cx - 8.2} ${cy - 0.5} Q${cx - 5.6} ${cy + 2} ${cx - 3.2} ${cy - 0.5}`} stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d={`M${cx + 3.2} ${cy - 0.5} Q${cx + 5.6} ${cy + 2} ${cx + 8.2} ${cy - 0.5}`} stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <g ref={eyeOpenRef} style={{ transition: 'opacity 0.08s ease' }}>
            <ellipse cx={isFront ? cx - 6 : cx - 3.5} cy={cy - 1.2} rx="2.15" ry="2.45" fill={INK} />
            <circle cx={(isFront ? cx - 6 : cx - 3.5) + 0.7} cy={cy - 2.1} r="0.85" fill="#ffffff" />
            <ellipse cx={isFront ? cx + 6 : cx + 6.2} cy={cy - 1.2} rx="2.05" ry="2.35" fill={INK} />
            <circle cx={(isFront ? cx + 6 : cx + 6.2) + 0.7} cy={cy - 2.1} r="0.82" fill="#ffffff" />
          </g>
          <g ref={eyeHappyRef} style={{ opacity: 0, transition: 'opacity 0.08s ease' }}>
            <path d={`M${(isFront ? cx - 6 : cx - 3.5) - 2.6} ${cy - 0.4} Q${isFront ? cx - 6 : cx - 3.5} ${cy - 3.6} ${(isFront ? cx - 6 : cx - 3.5) + 2.6} ${cy - 0.4}`} stroke={INK} strokeWidth="2.05" strokeLinecap="round" fill="none" />
            <path d={`M${(isFront ? cx + 6 : cx + 6.2) - 2.5} ${cy - 0.4} Q${isFront ? cx + 6 : cx + 6.2} ${cy - 3.6} ${(isFront ? cx + 6 : cx + 6.2) + 2.5} ${cy - 0.4}`} stroke={INK} strokeWidth="2.05" strokeLinecap="round" fill="none" />
          </g>
        </>
      )}

      {/* Rosy cheeks */}
      <ellipse cx={isFront ? cx - 10 : cx - 8} cy={cy + 2.5} rx="2.4" ry="1.25" fill={pal.cheek} opacity="0.65" />
      <ellipse cx={isFront ? cx + 10 : cx + 9.2} cy={cy + 2.5} rx="2.2" ry="1.15" fill={pal.cheek} opacity="0.6" />

      {/* Nose + smile + tongue */}
      <ellipse cx={isFront ? cx : cx + 2.2} cy={cy + 1.4} rx="2.2" ry="1.5" fill={INK} />
      <ellipse cx={(isFront ? cx : cx + 2.2) - 0.6} cy={cy + 0.9} rx="0.65" ry="0.38" fill="#ffffff" opacity="0.55" />
      <path
        d={`M${(isFront ? cx : cx + 2.2) - 3.8} ${cy + 4} Q${(isFront ? cx : cx + 2.2) - 1.9} ${cy + 5.8} ${isFront ? cx : cx + 2.2} ${cy + 3.8} Q${(isFront ? cx : cx + 2.2) + 1.9} ${cy + 5.8} ${(isFront ? cx : cx + 2.2) + 3.8} ${cy + 4}`}
        stroke={INK}
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      {!sleeping && (
        pal.isChubby ? (
          /* Cute cheeky side blep for Chubby Husky #4 */
          <path
            d={`M${(isFront ? cx : cx + 2.2) + 1.2} ${cy + 4.4} C${(isFront ? cx : cx + 2.2) + 1.4} ${cy + 8.4}, ${(isFront ? cx : cx + 2.2) + 5.2} ${cy + 8.2}, ${(isFront ? cx : cx + 2.2) + 4.6} ${cy + 4.2} Z`}
            fill={pal.tongue}
            stroke={INK}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d={`M${(isFront ? cx : cx + 2.2) - 2} ${cy + 4.8} C${(isFront ? cx : cx + 2.2) - 2.1} ${cy + 8.6}, ${(isFront ? cx : cx + 2.2) + 2.1} ${cy + 8.6}, ${(isFront ? cx : cx + 2.2) + 2} ${cy + 4.8} Z`}
            fill={pal.tongue}
            stroke={INK}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        )
      )}
    </g>
  );
}

/**
 * Renders the grounded SVG mascot (`viewBox="0 0 72 56"`).
 * Ground contact line is strictly y = 52 so paws ALWAYS touch the ground shadow directly!
 */
export function MascotBreedSvg({
  breed = DEFAULT_MASCOT_BREED,
  poseMode = 'sit', // 'side' | 'sit' | 'lie'
  shadowRef,
  squashRef,
  sideBodyRef,
  sideHeadRef,
  sideEarLRef,
  sideEarRRef,
  sideTailRef,
  legFLRef,
  legFRRef,
  legBLRef,
  legBRRef,
  sideEyeOpenRef,
  sideEyeHappyRef,
  sitHeadRef,
  sitEarLRef,
  sitEarRRef,
  sitTailRef,
  sitEyeOpenRef,
  sitEyeHappyRef,
  lieChestRef,
  lieTailRef,
}) {
  const pal = getPalette(breed);

  return (
    <svg className="header-mascot-svg" viewBox="0 0 72 56" fill="none">
      {/* Ground contact shadow anchored strictly at y = 52 right beneath the paws */}
      <ellipse
        ref={shadowRef}
        cx="36"
        cy="52"
        rx={poseMode === 'lie' ? 21 : 17.5}
        ry="2.9"
        fill="#0f172a"
        opacity="0.15"
        className="dog-shadow-svg"
      />

      <g ref={squashRef} className="dog-squash-svg">
        {/* ================= POSE A: SIDE WALK / RUN / JUMP ================= */}
        {poseMode === 'side' && (
          <g>
            {/* Tail */}
            <g ref={sideTailRef} className="dog-tail-joint">
              {pal.isSprintTail ? (
                /* Sleek fluffy wolf tail (Husky #2) */
                <>
                  <path
                    d="M19 34 C11 33, 5 26, 4 21 C8 21, 13.5 23.5, 19.5 28.5 Z"
                    fill={pal.fur}
                    stroke={INK}
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                  />
                  <path d="M5.6 22.8 C8.5 24, 12.5 26.5, 16.5 31 C11.5 31.2, 7 27, 5.6 22.8 Z" fill={pal.light} />
                </>
              ) : pal.isPug ? (
                /* Tight short curly Pug tail */
                <path
                  d="M19.5 34.5 C13.5 34, 12 27.5, 16 26.5 C19 25.8, 20.5 29.2, 18.2 31.2"
                  fill={pal.fur}
                  stroke={INK}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : (
                /* Plump curled Shiba/Husky tail */
                <>
                  <path
                    d="M18.5 35 C11 31.5, 8.5 21, 14.5 19 C19 17.5, 22.2 22, 20.2 26.8 C19 29.5, 20.4 32, 21.2 33.4 Z"
                    fill={pal.fur}
                    stroke={INK}
                    strokeWidth="2.15"
                    strokeLinejoin="round"
                  />
                  <path d="M12.6 22 C14.5 19.4, 17.8 19.4, 19.4 21.8 C17.2 21.8, 15 23.2, 13.8 25.4 Z" fill={pal.light} />
                </>
              )}
            </g>

            {/* Far hind leg — open top seam, paw planted strictly at y = 52 */}
            <g ref={legBLRef} className="dog-leg dog-leg-bl">
              <path
                d="M21 35 C19.5 40, 20 46, 21.2 50.6 C22 52.2, 26.2 52.2, 26.8 50.4 C27 48.6, 25.5 46.8, 25.3 43.2 C25.2 39.8, 26 36.8, 25.6 35 Z"
                fill={pal.furDark}
              />
              <path d="M21.2 48.8 C22.5 48.2, 25.2 48.4, 26.5 49.5 C26.6 51.6, 22 52.1, 21.2 50.4 Z" fill={pal.light} />
              <path
                d="M20.6 38 C19.8 42.2, 20.2 47, 21.2 50.6 C22 52.2, 26.2 52.2, 26.8 50.4 C27 48.6, 25.5 46.8, 25.3 43.2 C25.2 41, 25.6 39, 25.6 37.5"
                stroke={INK}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </g>

            {/* Far front leg — paw planted strictly at y = 52 */}
            <g ref={legFRRef} className="dog-leg dog-leg-fr">
              <path
                d="M39.2 35 C39.6 40.5, 40.4 46, 41.4 50.6 C42.2 52.2, 46.2 52.2, 46.8 50.4 C47 48.6, 45.2 46.8, 44.6 43.2 C44 39.8, 43.8 36.8, 43.4 35 Z"
                fill={pal.furDark}
              />
              <path d="M41.2 48.8 C42.6 48.2, 45.2 48.4, 46.5 49.5 C46.6 51.6, 42.2 52.1, 41.2 50.4 Z" fill={pal.light} />
              <path
                d="M39.5 38 C40 42.5, 40.6 47, 41.4 50.6 C42.2 52.2, 46.2 52.2, 46.8 50.4 C47 48.6, 45.2 46.8, 44.6 43.2 C44.2 41, 43.9 39, 43.6 37.5"
                stroke={INK}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </g>

            {/* Organic flowing torso */}
            <g ref={sideBodyRef} className="dog-body-joint">
              <path
                d="M17.5 33.8 C17.2 27.6, 22.8 25, 30.2 25.8 C35 26.4, 39.5 25.4, 44 26.8 C48 28, 49.8 33.8, 47.2 38.6 C44.4 43.2, 36.6 44, 29 43 C22.5 42.2, 17.8 39.2, 17.5 33.8 Z"
                fill={pal.fur}
                stroke={INK}
                strokeWidth="2.15"
                strokeLinejoin="round"
              />
              {/* Soft belly/chest */}
              <path
                d="M24 41.8 C30 43.4, 38.8 43.2, 44.8 39.6 C47.6 36.8, 48 31.8, 45 29 C41.2 32.5, 36.5 35.6, 29.6 36.4 C25.6 36.8, 23.2 39.2, 24 41.8 Z"
                fill={pal.light}
              />
              {/* Optional red collar (Husky #2) or pink bandana (Chubby Husky #4) */}
              {pal.collar && (
                <path d="M36.5 26.8 C39.5 29.8, 43.8 31.6, 47.5 30.8" stroke={pal.collar} strokeWidth="3.2" strokeLinecap="round" />
              )}
              {pal.bandana && (
                <path d="M36 27.5 L47.5 30.2 L42.5 36.5 Z" fill={pal.bandana} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
              )}
            </g>

            {/* Near hind leg — seamless top (NO black bar across thigh!), paw touching y = 52 */}
            <g ref={legBRRef} className="dog-leg dog-leg-br">
              <path
                d="M18.6 34.8 C16.6 38.4, 17 44.2, 18.4 50.6 C19.2 52.3, 23.5 52.3, 24.2 50.4 C24.5 48.6, 22.7 46.8, 22.8 43.4 C22.8 40.2, 24.5 37.6, 24 34.8 Z"
                fill={pal.fur}
              />
              <path d="M18.2 48.8 C19.8 48.2, 22.6 48.4, 24 49.5 C24.1 51.7, 19.4 52.2, 18.2 50.4 Z" fill={pal.light} />
              <path
                d="M17.8 37.5 C16.8 41.2, 17.2 45.8, 18.4 50.6 C19.2 52.3, 23.5 52.3, 24.2 50.4 C24.5 48.6, 22.7 46.8, 22.8 43.4 C22.8 41.6, 23.5 39.8, 23.8 38.5"
                stroke={INK}
                strokeWidth="2.05"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </g>

            {/* Near front leg — seamless rounded shoulder, paw touching y = 52 */}
            <g ref={legFLRef} className="dog-leg dog-leg-fl">
              <path
                d="M35.5 38.2 Q37.8 36.8 40.2 38.2 C40.4 40.2, 40.6 42.2, 40.8 43.6 C41.4 46.8, 43.2 48.6, 43 50.4 C42.3 52.3, 38 52.3, 37.2 50.6 C36.2 46.2, 35.4 41.8, 35.5 38.2 Z"
                fill={pal.fur}
              />
              <path d="M37 48.8 C38.6 48.2, 41.4 48.4, 42.8 49.5 C42.9 51.7, 38.2 52.2, 37 50.4 Z" fill={pal.light} />
              <path
                d="M35.5 38.2 C35.5 42.2, 36.4 46.8, 37.2 50.6 C38 52.3, 42.3 52.3, 43 50.4 C43.2 48.6, 41.4 46.8, 40.8 43.4 C40.5 41.4, 40.4 39.6, 40.2 38.2"
                stroke={INK}
                strokeWidth="2.05"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </g>

            <DogHead
              breed={breed}
              headRef={sideHeadRef}
              earLRef={sideEarLRef}
              earRRef={sideEarRRef}
              eyeOpenRef={sideEyeOpenRef}
              eyeHappyRef={sideEyeHappyRef}
            />
          </g>
        )}

        {/* ================= POSE B: 3/4 SITTING DOG (paws strictly at y = 52) ================= */}
        {poseMode === 'sit' && (
          <g>
            {/* Curled tail peeking on the left */}
            <g ref={sitTailRef} className="dog-tail-joint">
              {pal.isPug ? (
                <path
                  d="M21 44.5 C15 44, 13.5 37.5, 17.5 36.5 C20.2 36, 21.5 39, 19.5 41"
                  fill={pal.fur}
                  stroke={INK}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : (
                <>
                  <path
                    d="M20.5 45 C13.5 43, 12 34.5, 17 32.8 C20.8 31.6, 23.6 35.5, 22.2 39.8 Z"
                    fill={pal.fur}
                    stroke={INK}
                    strokeWidth="2.15"
                    strokeLinejoin="round"
                  />
                  <path d="M15.2 36 C16.6 33.8, 19.6 33.8, 21 36 C19 36.2, 17 37.6, 16 39.2 Z" fill={pal.light} />
                </>
              )}
            </g>

            {/* Plump sitting body resting right onto y = 51.5 */}
            <path
              d={
                pal.isChubby
                  ? 'M20 42 C19.5 33.5, 26.5 29.2, 36 29.2 C45.5 29.2, 52.5 33.5, 52 42 C51.6 48.2, 46 51.4, 36 51.4 C26 51.4, 20.4 48.2, 20 42 Z'
                  : 'M21 40.5 C20.5 33, 27 28.8, 36.5 29 C45.2 29.2, 50.8 34.2, 50.6 42.2 C50.4 48.4, 45.2 51.4, 36.2 51.4 C26.2 51.4, 21.4 47.6, 21 40.5 Z'
              }
              fill={pal.fur}
              stroke={INK}
              strokeWidth="2.15"
              strokeLinejoin="round"
            />

            {/* Cream/white chest */}
            <path
              d="M30.2 32.8 C34.8 30.8, 43.2 31.4, 47.2 36.5 C49 40.5, 48.2 47.6, 42.2 50 C36.2 50.8, 30.8 48.6, 29.5 43.6 C28.5 39.6, 28.8 34.8, 30.2 32.8 Z"
              fill={pal.light}
            />

            {/* Tucked thigh crease & side paw touching y = 52 */}
            <path d="M23.5 42.8 C24.8 39.2, 29 39, 30.8 42.8 C31.6 45.4, 30 49.4, 26.8 50.2" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
            <ellipse cx="27.2" cy="50.6" rx="3.8" ry="2" fill={pal.light} stroke={INK} strokeWidth="1.9" />
            {pal.isChubby && <ellipse cx="27.2" cy="50.8" rx="1.5" ry="0.9" fill={pal.cheek} />}

            {/* Two front paws planted strictly on y = 52 */}
            <path
              d="M33.2 40.5 C33 44.5, 33.2 48.6, 33.6 50.8 C34.4 52.4, 38.4 52.4, 38.8 50.6 C39.2 48.4, 38.8 44.5, 38.4 40.8"
              fill={pal.fur}
            />
            <path d="M33.6 48.8 C35.2 48.2, 37.4 48.2, 38.6 49.4 C38.8 51.6, 33.8 52, 33.6 50 Z" fill={pal.light} />
            <path
              d="M33.2 41.2 C33 45, 33.2 48.6, 33.6 50.8 C34.4 52.4, 38.4 52.4, 38.8 50.6 C39.2 48.4, 38.8 45, 38.4 41.5"
              stroke={INK}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />

            <path
              d="M42 40.2 C42.2 44.2, 42.6 48.4, 43 50.6 C43.6 52.2, 47.6 52.2, 48 50.4 C48.2 48.2, 47.6 44.2, 47 40.2"
              fill={pal.fur}
            />
            <path d="M43 48.8 C44.5 48.2, 46.6 48.2, 47.8 49.4 C47.9 51.5, 43.2 51.8, 43 49.8 Z" fill={pal.light} />
            <path
              d="M42.2 41 C42.4 44.8, 42.6 48.4, 43 50.6 C43.6 52.2, 47.6 52.2, 48 50.4 C48.2 48.2, 47.6 44.8, 47.1 41"
              stroke={INK}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />

            {/* Optional collar or pink bandana */}
            {pal.collar && (
              <path d="M28 31.8 C34.5 34.8, 42.5 34.5, 47.2 31.4" stroke={pal.collar} strokeWidth="3.2" strokeLinecap="round" />
            )}
            {pal.bandana && (
              <path d="M25 32 Q36 36.2 47 32 L36 44 Z" fill={pal.bandana} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
            )}

            <DogHead
              breed={breed}
              headRef={sitHeadRef}
              earLRef={sitEarLRef}
              earRRef={sitEarRRef}
              eyeOpenRef={sitEyeOpenRef}
              eyeHappyRef={sitEyeHappyRef}
              isFront
            />
          </g>
        )}

        {/* ================= POSE C: COZY LYING DOWN (belly & paws at y = 52) ================= */}
        {poseMode === 'lie' && (
          <g>
            {/* Relaxed tail resting on floor */}
            <g ref={lieTailRef} className="dog-tail-joint">
              <path
                d="M15.5 45.8 C9.5 45.8, 6.8 39.2, 11.2 36.4 C14.5 34.4, 18.2 37.6, 17 42 Z"
                fill={pal.fur}
                stroke={INK}
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <path d="M10.4 38.6 C12 36.6, 15 36.8, 16 39 C14.2 39.4, 12 40.4, 11 41.8 Z" fill={pal.light} />
            </g>

            {/* Tucked hind paw touching y = 52 */}
            <ellipse cx="19.8" cy="50.4" rx="4.2" ry="2.2" fill={pal.light} stroke={INK} strokeWidth="2" />

            {/* Cozy low torso resting right on y = 51.6 */}
            <g ref={lieChestRef} className="dog-body-joint">
              <path
                d="M15.5 45.8 C15.5 38.5, 23 35.8, 34 36.5 C42.5 37, 48.5 40, 49.5 46 C50 49.4, 46.5 51.6, 34 51.6 C21.5 51.6, 15.5 49.8, 15.5 45.8 Z"
                fill={pal.fur}
                stroke={INK}
                strokeWidth="2.15"
                strokeLinejoin="round"
              />
              <path
                d="M25.5 50.6 C32.5 51.4, 41 51, 46.2 49 C48.2 47.2, 48 43.4, 44.5 41.4 C39.5 44, 32 45.8, 26.2 46 C24.8 47.4, 24.5 49.4, 25.5 50.6 Z"
                fill={pal.light}
              />
              {pal.bandana && (
                <path d="M37 37.8 L48 40.5 L42.5 46.5 Z" fill={pal.bandana} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
              )}
              {pal.collar && (
                <path d="M37 37.8 C40.5 40.5, 44.5 41.8, 48 41" stroke={pal.collar} strokeWidth="3" strokeLinecap="round" />
              )}
            </g>

            {/* Stretched front paw resting strictly on y = 52 */}
            <path
              d="M44.5 47.5 C49.2 47.2, 53.6 47.8, 54.4 49.8 C54.8 51.2, 51.2 52.2, 44.8 51.8 Z"
              fill={pal.light}
              stroke={INK}
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* Cozy sleeping head lowered to rest */}
            <g transform="translate(0, 15.5)">
              <DogHead breed={breed} sleeping />
            </g>
          </g>
        )}
      </g>
    </svg>
  );
}

/**
 * Clean static preview icon used inside SettingsModal ("Chọn kiểu").
 */
export function MascotPreviewIcon({ breed, size = 56 }) {
  const isSprint = breed === 'husky-sprint';
  return (
    <div style={{ width: size, height: Math.round(size * 0.8), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <MascotBreedSvg breed={breed} poseMode={isSprint ? 'side' : 'sit'} />
    </div>
  );
}
