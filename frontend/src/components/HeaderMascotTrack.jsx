import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_MASCOT_BREED, MascotBreedSvg } from './HeaderMascotSprites';
import './HeaderMascotTrack.css';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;

const readStoredMascotBreed = () => {
  try {
    return localStorage.getItem('app_header_mascot') || DEFAULT_MASCOT_BREED;
  } catch {
    return DEFAULT_MASCOT_BREED;
  }
};

/**
 * Studio-quality 2D cartoon puppy patrolling the top header bar.
 * Grounded directly onto its SVG contact shadow (`y = 52`) with 5 switchable breeds
 * and fluid cel-style 3/4 turnaround (never paper-thin `scaleX` squishing).
 */
export const HeaderMascotTrack = React.memo(function HeaderMascotTrack() {
  const [breed, setBreed] = useState(readStoredMascotBreed);

  const trackRef = useRef(null);
  const walkerRef = useRef(null);
  const flipRef = useRef(null);
  const squashRef = useRef(null);
  const shadowRef = useRef(null);

  // Side pose joint refs (walk / run / jump)
  const sideBodyRef = useRef(null);
  const sideHeadRef = useRef(null);
  const sideEarLRef = useRef(null);
  const sideEarRRef = useRef(null);
  const sideTailRef = useRef(null);
  const legFLRef = useRef(null);
  const legFRRef = useRef(null);
  const legBLRef = useRef(null);
  const legBRRef = useRef(null);
  const sideEyeOpenRef = useRef(null);
  const sideEyeHappyRef = useRef(null);

  // Sit / 3/4 turnaround refs
  const sitHeadRef = useRef(null);
  const sitEarLRef = useRef(null);
  const sitEarRRef = useRef(null);
  const sitTailRef = useRef(null);
  const sitEyeOpenRef = useRef(null);
  const sitEyeHappyRef = useRef(null);

  // Lie pose refs
  const lieChestRef = useRef(null);
  const lieTailRef = useRef(null);

  const [poseMode, setPoseMode] = useState('side'); // 'side' | 'sit' | 'lie'
  const [petHearts, setPetHearts] = useState([]);
  const [tapRipple, setTapRipple] = useState(null);

  const simRef = useRef({
    trackW: 300,
    dogW: 54,
    x: 90,
    targetX: 200,
    dir: 1,
    pendingDir: null,
    turnTimer: 0,
    state: 'walk', // 'walk' | 'run' | 'jump' | 'sit' | 'lie' | 'pet' | 'turn'
    activeMode: 'side',
    stateTimer: 3.4,
    stridePhase: 0,
    idlePhase: 0,
    jumpPhase: 0,
    blinkTimer: 2.6,
    hasUserTarget: false,
    pose: {
      hopY: 0,
      scaleX: 1,
      scaleY: 1,
      bodyY: 0,
      bodyRot: 0,
      headY: 0,
      headRot: 0,
      earRot: 0,
      tailRot: 0,
      legFL: 0,
      legFR: 0,
      legBL: 0,
      legBR: 0,
    },
  });

  // Subscribe to breed changes from SettingsModal or another tab
  useEffect(() => {
    const onMascotUpdated = (e) => {
      const next = e?.detail?.breed || readStoredMascotBreed();
      setBreed(next);
    };
    const onStorage = (e) => {
      if (e.key === 'app_header_mascot') {
        setBreed(e.newValue || DEFAULT_MASCOT_BREED);
      }
    };
    window.addEventListener('app_header_mascot_updated', onMascotUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('app_header_mascot_updated', onMascotUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    if (breed === 'none') return undefined;
    const trackEl = trackRef.current;
    if (!trackEl) return undefined;

    const updateBounds = () => {
      const rect = trackEl.getBoundingClientRect();
      const sim = simRef.current;
      sim.trackW = rect.width;
      sim.dogW = window.innerWidth <= 768 ? 44 : 54;
      const maxX = Math.max(8, sim.trackW - sim.dogW - 8);
      sim.x = clamp(sim.x, 8, maxX);
      sim.targetX = clamp(sim.targetX, 8, maxX);
    };

    updateBounds();
    const ro = new ResizeObserver(updateBounds);
    ro.observe(trackEl);
    window.addEventListener('resize', updateBounds);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTime = performance.now();

    const syncPoseMode = (nextMode) => {
      const sim = simRef.current;
      if (sim.activeMode !== nextMode) {
        sim.activeMode = nextMode;
        setPoseMode(nextMode);
      }
    };

    const applyTransforms = (sim) => {
      const p = sim.pose;
      if (walkerRef.current) {
        walkerRef.current.style.transform = `translate3d(${sim.x.toFixed(2)}px, 0, 0)`;
      }
      // Crisp direction flip WITHOUT flat paper interpolation
      if (flipRef.current) {
        flipRef.current.style.transform = `scaleX(${sim.dir})`;
      }
      if (squashRef.current) {
        squashRef.current.style.transform = `translate3d(0, ${p.hopY.toFixed(2)}px, 0) scale(${p.scaleX.toFixed(3)}, ${p.scaleY.toFixed(3)})`;
      }
      if (shadowRef.current) {
        const lift = clamp(1 + p.hopY / 28, 0.55, 1.04);
        shadowRef.current.style.transform = `scaleX(${lift.toFixed(3)})`;
        shadowRef.current.style.opacity = (0.16 * lift).toFixed(3);
      }

      if (sim.activeMode === 'side') {
        if (sideBodyRef.current) sideBodyRef.current.style.transform = `translate3d(0, ${p.bodyY.toFixed(2)}px, 0) rotate(${p.bodyRot.toFixed(2)}deg)`;
        if (sideHeadRef.current) sideHeadRef.current.style.transform = `translate3d(0, ${p.headY.toFixed(2)}px, 0) rotate(${p.headRot.toFixed(2)}deg)`;
        if (sideEarLRef.current) sideEarLRef.current.style.transform = `rotate(${p.earRot.toFixed(2)}deg)`;
        if (sideEarRRef.current) sideEarRRef.current.style.transform = `rotate(${(-p.earRot * 0.65).toFixed(2)}deg)`;
        if (sideTailRef.current) sideTailRef.current.style.transform = `rotate(${p.tailRot.toFixed(2)}deg)`;
        if (legFLRef.current) legFLRef.current.style.transform = `rotate(${p.legFL.toFixed(2)}deg)`;
        if (legFRRef.current) legFRRef.current.style.transform = `rotate(${p.legFR.toFixed(2)}deg)`;
        if (legBLRef.current) legBLRef.current.style.transform = `rotate(${p.legBL.toFixed(2)}deg)`;
        if (legBRRef.current) legBRRef.current.style.transform = `rotate(${p.legBR.toFixed(2)}deg)`;
      } else if (sim.activeMode === 'sit') {
        if (sitHeadRef.current) sitHeadRef.current.style.transform = `translate3d(0, ${p.headY.toFixed(2)}px, 0) rotate(${p.headRot.toFixed(2)}deg)`;
        if (sitEarLRef.current) sitEarLRef.current.style.transform = `rotate(${p.earRot.toFixed(2)}deg)`;
        if (sitEarRRef.current) sitEarRRef.current.style.transform = `rotate(${(-p.earRot * 0.7).toFixed(2)}deg)`;
        if (sitTailRef.current) sitTailRef.current.style.transform = `rotate(${p.tailRot.toFixed(2)}deg)`;
      } else if (sim.activeMode === 'lie') {
        if (lieChestRef.current) lieChestRef.current.style.transform = `scaleY(${(1 + Math.sin(sim.idlePhase * 2.6) * 0.025).toFixed(3)})`;
        if (lieTailRef.current) lieTailRef.current.style.transform = `rotate(${p.tailRot.toFixed(2)}deg)`;
      }
    };

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const sim = simRef.current;
      const minX = 8;
      const maxX = Math.max(minX, sim.trackW - sim.dogW - 8);
      const canPatrol = maxX - minX > 12;

      if (reducedMotion) {
        sim.x = (minX + maxX) * 0.5;
        syncPoseMode('sit');
        applyTransforms(sim);
        return;
      }

      sim.idlePhase += dt;
      sim.stateTimer -= dt;

      // Natural blinking
      sim.blinkTimer -= dt;
      let isBlinking = false;
      if (sim.blinkTimer <= 0) {
        if (sim.blinkTimer > -0.14) isBlinking = true;
        else sim.blinkTimer = 2.5 + Math.random() * 3.0;
      }

      // Smooth 3/4 front turnaround
      if (sim.state === 'turn') {
        sim.turnTimer -= dt;
        const half = 0.09;
        if (sim.pendingDir !== null && sim.turnTimer <= half) {
          sim.dir = sim.pendingDir;
          sim.pendingDir = null;
        }
        if (sim.turnTimer <= 0) {
          sim.state = sim.hasUserTarget && Math.abs(sim.targetX - sim.x) > 55 ? 'run' : 'walk';
          sim.stateTimer = 4.2;
        }
      } else if (sim.stateTimer <= 0) {
        if (sim.state === 'pet') {
          sim.state = 'sit';
          sim.stateTimer = 2.0 + Math.random() * 1.4;
        } else if (sim.state === 'jump') {
          sim.state = canPatrol ? 'walk' : 'sit';
          sim.stateTimer = 3.4 + Math.random() * 2.0;
        } else if (sim.state === 'walk' || sim.state === 'run') {
          sim.hasUserTarget = false;
          const r = Math.random();
          if (r < 0.44) {
            sim.state = 'sit';
            sim.stateTimer = 2.6 + Math.random() * 2.0;
          } else if (r < 0.72) {
            sim.state = 'lie';
            sim.stateTimer = 3.2 + Math.random() * 2.2;
          } else if (r < 0.86) {
            sim.state = 'jump';
            sim.jumpPhase = 0;
            sim.stateTimer = 0.78;
          } else if (canPatrol) {
            const towardLeft = sim.x > (minX + maxX) * 0.5;
            const nextT = towardLeft
              ? minX + Math.random() * (maxX - minX) * 0.45
              : maxX - Math.random() * (maxX - minX) * 0.45;
            const nextDir = nextT >= sim.x ? 1 : -1;
            sim.targetX = nextT;
            if (nextDir !== sim.dir) {
              sim.pendingDir = nextDir;
              sim.state = 'turn';
              sim.turnTimer = 0.18;
            } else {
              sim.state = Math.random() < 0.28 ? 'run' : 'walk';
              sim.stateTimer = 4.2;
            }
          }
        } else {
          if (canPatrol) {
            const towardLeft = sim.x > (minX + maxX) * 0.5;
            let nextT = towardLeft
              ? minX + Math.random() * (maxX - minX) * 0.55
              : maxX - Math.random() * (maxX - minX) * 0.55;
            if (Math.abs(nextT - sim.x) < 28) nextT = towardLeft ? minX : maxX;
            const nextDir = nextT >= sim.x ? 1 : -1;
            sim.targetX = nextT;
            if (nextDir !== sim.dir) {
              sim.pendingDir = nextDir;
              sim.state = 'turn';
              sim.turnTimer = 0.18;
            } else {
              sim.state = Math.random() < 0.25 ? 'run' : 'walk';
              sim.stateTimer = 4.4;
            }
          } else {
            sim.state = 'sit';
            sim.stateTimer = 2.8;
          }
        }
      }

      // Compute pose targets + sprite mode
      let nextMode = 'side';
      let hopY = 0;
      let scaleX = 1;
      let scaleY = 1;
      let bodyY = 0;
      let bodyRot = 0;
      let headY = 0;
      let headRot = 0;
      let earRot = 0;
      let tailRot = 0;
      let legFL = 0;
      let legFR = 0;
      let legBL = 0;
      let legBR = 0;

      if (sim.state === 'turn') {
        nextMode = 'sit';
        const p = 1 - clamp(sim.turnTimer / 0.18, 0, 1);
        const hop = Math.sin(p * Math.PI);
        hopY = -hop * 3.8;
        scaleX = 0.94 + (1 - hop) * 0.06;
        scaleY = 1.06 - (1 - hop) * 0.06;
        headRot = (sim.pendingDir ?? sim.dir) * 8;
        tailRot = Math.sin(sim.idlePhase * 18) * 16;
      } else if (sim.state === 'walk' || sim.state === 'run') {
        nextMode = 'side';
        const isRun = sim.state === 'run';
        const dx = sim.targetX - sim.x;
        const desiredDir = dx >= 0 ? 1 : -1;

        if (Math.abs(dx) <= 2.5) {
          if (sim.hasUserTarget) {
            sim.hasUserTarget = false;
            sim.state = 'sit';
            sim.stateTimer = 2.8 + Math.random() * 1.4;
          } else if (canPatrol) {
            const nextT = sim.x >= (minX + maxX) * 0.5 ? minX : maxX;
            const nextDir = nextT >= sim.x ? 1 : -1;
            sim.targetX = nextT;
            if (nextDir !== sim.dir) {
              sim.pendingDir = nextDir;
              sim.state = 'turn';
              sim.turnTimer = 0.18;
            }
          }
        } else if (desiredDir !== sim.dir) {
          sim.pendingDir = desiredDir;
          sim.state = 'turn';
          sim.turnTimer = 0.18;
        } else {
          const speed = isRun
            ? (sim.trackW > 220 ? 132 : 84)
            : (sim.trackW > 220 ? 54 : 38);
          const step = Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
          sim.x = clamp(sim.x + step, minX, maxX);

          if ((sim.x <= minX + 0.5 && dx < 0) || (sim.x >= maxX - 0.5 && dx > 0)) {
            sim.targetX = sim.x <= minX + 0.5 ? maxX : minX;
            sim.pendingDir = sim.targetX >= sim.x ? 1 : -1;
            sim.state = 'turn';
            sim.turnTimer = 0.18;
          }

          sim.stridePhase += dt * (isRun ? 15.5 : 9.6);
          const s = Math.sin(sim.stridePhase);
          const c = Math.cos(sim.stridePhase);
          if (isRun) {
            // Bounding cartoon gallop
            legFL = -16 + s * 32;
            legFR = -10 + s * 28;
            legBL = 18 - s * 32;
            legBR = 12 - s * 28;
            hopY = -Math.max(0, c) * 6.8;
            scaleX = 1.04 + s * 0.045;
            scaleY = 0.96 - s * 0.045;
            bodyRot = -c * 8.5;
            headY = c * 1.4;
            headRot = c * 5;
            earRot = -8 + c * 6;
            tailRot = -10 + Math.sin(sim.idlePhase * 20) * 16;
          } else {
            // Grounded 4-beat trot: stance paws stay planted right on the shadow!
            legFL = s * 18;
            legBR = s * 18;
            legFR = -s * 18;
            legBL = -s * 18;
            hopY = 0;
            bodyY = -Math.abs(c) * 1.2;
            scaleX = 1 + c * 0.018;
            scaleY = 1 - c * 0.018;
            bodyRot = c * 2.2;
            headY = -Math.abs(c) * 0.9;
            headRot = s * 2;
            earRot = c * 4;
            tailRot = Math.sin(sim.idlePhase * 12) * 15;
          }
        }
      } else if (sim.state === 'jump') {
        nextMode = 'side';
        sim.jumpPhase += dt * 7.8;
        const arc = Math.max(0, Math.sin(sim.jumpPhase));
        hopY = -arc * 11;
        scaleX = arc > 0.18 ? 0.94 : 1.08;
        scaleY = arc > 0.18 ? 1.06 : 0.92;
        bodyRot = -arc * 12;
        headRot = -arc * 7;
        legFL = -26 * arc;
        legFR = -18 * arc;
        legBL = 28 * arc;
        legBR = 20 * arc;
        earRot = -11 * arc;
        tailRot = Math.sin(sim.idlePhase * 24) * 22;
      } else if (sim.state === 'sit') {
        nextMode = 'sit';
        const breath = Math.sin(sim.idlePhase * 3.1);
        const headTilt = Math.sin(sim.idlePhase * 1.45) * 6;
        scaleX = 1 + breath * 0.014;
        scaleY = 1 - breath * 0.014;
        headY = breath * 0.6;
        headRot = headTilt;
        earRot = Math.sin(sim.idlePhase * 3.1) * 3.5;
        tailRot = Math.sin(sim.idlePhase * 14) * 17;
      } else if (sim.state === 'lie') {
        nextMode = 'lie';
        const breath = Math.sin(sim.idlePhase * 2.2);
        scaleX = 1.01 + breath * 0.014;
        scaleY = 0.99 - breath * 0.014;
        tailRot = Math.sin(sim.idlePhase * 5.2) * 10;
      } else if (sim.state === 'pet') {
        nextMode = 'sit';
        const pWave = Math.abs(Math.sin(sim.idlePhase * 13));
        hopY = -pWave * 6.5;
        scaleX = 1 + (1 - pWave) * 0.07;
        scaleY = 1 - (1 - pWave) * 0.07;
        headRot = Math.sin(sim.idlePhase * 11) * 9;
        earRot = Math.sin(sim.idlePhase * 15) * 7;
        tailRot = Math.sin(sim.idlePhase * 26) * 22;
      }

      syncPoseMode(nextMode);

      const blend = clamp(dt * 15, 0, 1);
      const p = sim.pose;
      p.hopY = lerp(p.hopY, hopY, clamp(dt * 18, 0, 1));
      p.scaleX = lerp(p.scaleX, scaleX, blend);
      p.scaleY = lerp(p.scaleY, scaleY, blend);
      p.bodyY = lerp(p.bodyY, bodyY, blend);
      p.bodyRot = lerp(p.bodyRot, bodyRot, blend);
      p.headY = lerp(p.headY, headY, blend);
      p.headRot = lerp(p.headRot, headRot, blend);
      p.earRot = lerp(p.earRot, earRot, clamp(dt * 16, 0, 1));
      p.tailRot = lerp(p.tailRot, tailRot, clamp(dt * 20, 0, 1));
      p.legFL = lerp(p.legFL, legFL, clamp(dt * 18, 0, 1));
      p.legFR = lerp(p.legFR, legFR, clamp(dt * 18, 0, 1));
      p.legBL = lerp(p.legBL, legBL, clamp(dt * 18, 0, 1));
      p.legBR = lerp(p.legBR, legBR, clamp(dt * 18, 0, 1));

      const showHappyEyes = sim.state === 'pet' || sim.state === 'sit';
      if (sideEyeOpenRef.current && sideEyeHappyRef.current) {
        sideEyeOpenRef.current.style.opacity = isBlinking ? '0' : '1';
        sideEyeHappyRef.current.style.opacity = isBlinking ? '1' : '0';
      }
      if (sitEyeOpenRef.current && sitEyeHappyRef.current) {
        sitEyeOpenRef.current.style.opacity = showHappyEyes || isBlinking ? '0' : '1';
        sitEyeHappyRef.current.style.opacity = showHappyEyes || isBlinking ? '1' : '0';
      }

      applyTransforms(sim);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', updateBounds);
    };
  }, [breed]);

  const handleTrackClick = (e) => {
    const trackEl = trackRef.current;
    if (!trackEl) return;
    const rect = trackEl.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const sim = simRef.current;
    const minX = 8;
    const maxX = Math.max(minX, sim.trackW - sim.dogW - 8);
    const desiredX = clamp(clickX - sim.dogW * 0.5, minX, maxX);

    const nextDir = desiredX >= sim.x ? 1 : -1;
    sim.targetX = desiredX;
    sim.hasUserTarget = true;

    if (nextDir !== sim.dir && Math.abs(desiredX - sim.x) > 4) {
      sim.pendingDir = nextDir;
      sim.state = 'turn';
      sim.turnTimer = 0.16;
    } else {
      sim.state = Math.abs(desiredX - sim.x) > 46 ? 'run' : 'walk';
      sim.stateTimer = 4.5;
    }

    const rippleId = Date.now() + Math.random();
    setTapRipple({ id: rippleId, x: clamp(clickX, 12, rect.width - 12) });
    setTimeout(() => {
      setTapRipple((prev) => (prev?.id === rippleId ? null : prev));
    }, 520);
  };

  const handlePetDog = (e) => {
    e.stopPropagation();
    const sim = simRef.current;
    sim.state = 'pet';
    sim.stateTimer = 1.45;
    sim.hasUserTarget = false;

    const heartId = Date.now() + Math.random();
    const heartX = sim.x + sim.dogW * 0.52;
    setPetHearts((prev) => [...prev.slice(-3), { id: heartId, x: heartX }]);
    setTimeout(() => {
      setPetHearts((prev) => prev.filter((h) => h.id !== heartId));
    }, 850);
  };

  if (breed === 'none') {
    return <div className="header-mascot-track header-mascot-empty" aria-hidden="true" />;
  }

  return (
    <div
      ref={trackRef}
      className="header-mascot-track"
      onClick={handleTrackClick}
      aria-hidden="true"
    >
      {tapRipple && (
        <span
          key={tapRipple.id}
          className="header-mascot-tap-ripple"
          style={{ left: `${tapRipple.x}px` }}
        />
      )}

      {petHearts.map((h) => (
        <span
          key={h.id}
          className="header-mascot-heart"
          style={{ left: `${h.x}px` }}
        >
          <svg viewBox="0 0 16 16" width="13" height="13">
            <path
              d="M8 14.3S1.8 10.3 1.8 5.8A3.4 3.4 0 0 1 8 3.6a3.4 3.4 0 0 1 6.2 2.2c0 4.5-6.2 8.5-6.2 8.5Z"
              fill="#fb7185"
            />
          </svg>
        </span>
      ))}

      <div ref={walkerRef} className="header-mascot-walker">
        <div ref={flipRef} className="header-mascot-flip" onClick={handlePetDog}>
          <MascotBreedSvg
            breed={breed}
            poseMode={poseMode}
            shadowRef={shadowRef}
            squashRef={squashRef}
            sideBodyRef={sideBodyRef}
            sideHeadRef={sideHeadRef}
            sideEarLRef={sideEarLRef}
            sideEarRRef={sideEarRRef}
            sideTailRef={sideTailRef}
            legFLRef={legFLRef}
            legFRRef={legFRRef}
            legBLRef={legBLRef}
            legBRRef={legBRRef}
            sideEyeOpenRef={sideEyeOpenRef}
            sideEyeHappyRef={sideEyeHappyRef}
            sitHeadRef={sitHeadRef}
            sitEarLRef={sitEarLRef}
            sitEarRRef={sitEarRRef}
            sitTailRef={sitTailRef}
            sitEyeOpenRef={sitEyeOpenRef}
            sitEyeHappyRef={sitEyeHappyRef}
            lieChestRef={lieChestRef}
            lieTailRef={lieTailRef}
          />
        </div>
      </div>
    </div>
  );
});

export default HeaderMascotTrack;
