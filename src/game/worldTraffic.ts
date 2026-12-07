export type ShipPhase = 'SAILING' | 'DOCKING' | 'DOCKED' | 'TURNING';

export interface ShipTrafficState {
  id: number;
  routeIdx: number;
  progress: number; // 0..1 along route
  dir: 1 | -1; // +1 outbound starboard lane, -1 inbound starboard lane
  laneSign: 1 | -1; // strictly locked to dir for IMO traffic separation
  speed: number;
  phase: ShipPhase;
  phaseTimer: number;
  dockDuration: number;
  bankCurrent: number;
}

export type AirlinerPhase = 'PARKED' | 'CLIMB' | 'CRUISE' | 'DESCENT';

export interface AirlinerTrafficState {
  id: number;
  routeIdx: number;
  progress: number; // 0..1 from airport A to airport B
  dir: 1 | -1; // +1 outbound lower flight level, -1 inbound higher flight level
  laneSign: 1 | -1;
  speed: number;
  phase: AirlinerPhase;
  phaseTimer: number;
  parkDuration: number;
  bankCurrent: number;
  baseCruiseAlt: number;
}

export function computeFlightAltitude(progress: number, dir: 1 | -1, baseCruiseAlt: number = 1.24): number {
  const clamped = Math.max(0, Math.min(1, progress));
  if (clamped <= 0 || clamped >= 1) return 0.055;
  // Outbound (+1) flies at lower RVSM level, Inbound (-1) flies +0.34 higher -> never collide head-on
  const rvsmCeiling = dir === 1 ? baseCruiseAlt : baseCruiseAlt + 0.34;
  // Smooth climb from runway surface (0.055) up to cruise and descent back down onto runway
  const envelope = Math.sin(clamped * Math.PI);
  return 0.055 + Math.pow(envelope, 0.52) * rvsmCeiling;
}

export function computeShipSpeedFactor(progress: number, phase: ShipPhase): number {
  if (phase === 'DOCKED' || phase === 'TURNING') return 0;
  // Smoothly decelerate in the final 10% approaching a port and accelerate departing
  const edgeDist = Math.min(progress, 1 - progress);
  if (edgeDist < 0.1) {
    return 0.25 + (edgeDist / 0.1) * 0.75;
  }
  return 1.0;
}

/**
 * Enforces headway spacing among vehicles sharing the exact same route and direction.
 * Prevents tail-end overlaps or overtaking collisions along a lane.
 */
export function enforceSameLaneSpacing<
  T extends { routeIdx: number; dir: 1 | -1; progress: number; phase?: string }
>(units: T[], minGap: number): void {
  const buckets = new Map<string, T[]>();
  for (const u of units) {
    const key = `${u.routeIdx}_${u.dir}`;
    const list = buckets.get(key);
    if (list) list.push(u);
    else buckets.set(key, [u]);
  }

  for (const group of buckets.values()) {
    if (group.length < 2) continue;
    // Sort in order of travel: leader first
    group.sort((a, b) => (a.dir === 1 ? b.progress - a.progress : a.progress - b.progress));
    for (let i = 1; i < group.length; i++) {
      const leader = group[i - 1];
      const follower = group[i];
      if (follower.dir === 1) {
        const maxAllowed = leader.progress - minGap;
        if (follower.progress > maxAllowed) {
          follower.progress = Math.max(0, maxAllowed);
        }
      } else {
        const minAllowed = leader.progress + minGap;
        if (follower.progress < minAllowed) {
          follower.progress = Math.min(1, minAllowed);
        }
      }
    }
  }
}

export function stepShipsTraffic(
  ships: ShipTrafficState[],
  dt: number,
  speedMult: number
): void {
  // Capture leader order BEFORE stepping so a faster follower cannot leapfrog ahead in one frame
  const ordered = [...ships].sort((a, b) =>
    a.routeIdx !== b.routeIdx
      ? a.routeIdx - b.routeIdx
      : a.dir !== b.dir
      ? a.dir - b.dir
      : a.dir === 1
      ? b.progress - a.progress
      : a.progress - b.progress
  );

  const minGap = 0.14;
  const lastProgressByLane = new Map<string, number>();

  for (const ship of ordered) {
    const laneKey = `${ship.routeIdx}_${ship.dir}`;
    const leaderProg = lastProgressByLane.get(laneKey);

    if (ship.phase === 'DOCKED') {
      ship.phaseTimer -= dt;
      if (ship.phaseTimer <= 0) {
        ship.phase = 'TURNING';
        ship.phaseTimer = 1.4;
      }
      lastProgressByLane.set(laneKey, ship.progress);
      continue;
    }

    if (ship.phase === 'TURNING') {
      ship.phaseTimer -= dt;
      if (ship.phaseTimer <= 0) {
        // Flip direction cleanly inside port turning basin and take opposite starboard lane
        ship.dir = ship.dir === 1 ? -1 : 1;
        ship.laneSign = ship.dir;
        ship.phase = 'SAILING';
      }
      continue;
    }

    const factor = computeShipSpeedFactor(ship.progress, ship.phase);
    let nextProg = ship.progress + ship.speed * ship.dir * speedMult * factor * dt;

    if (leaderProg !== undefined) {
      if (ship.dir === 1) {
        nextProg = Math.min(nextProg, Math.max(0, leaderProg - minGap));
      } else {
        nextProg = Math.max(nextProg, Math.min(1, leaderProg + minGap));
      }
    }

    ship.progress = nextProg;

    if (ship.dir === 1 && ship.progress >= 1) {
      ship.progress = 1;
      ship.phase = 'DOCKED';
      ship.phaseTimer = ship.dockDuration;
    } else if (ship.dir === -1 && ship.progress <= 0) {
      ship.progress = 0;
      ship.phase = 'DOCKED';
      ship.phaseTimer = ship.dockDuration;
    } else {
      const distToEnd = ship.dir === 1 ? 1 - ship.progress : ship.progress;
      ship.phase = distToEnd < 0.09 ? 'DOCKING' : 'SAILING';
    }

    lastProgressByLane.set(laneKey, ship.progress);
  }
}

export function stepAirlinersTraffic(
  planes: AirlinerTrafficState[],
  dt: number,
  speedMult: number
): void {
  const ordered = [...planes].sort((a, b) =>
    a.routeIdx !== b.routeIdx
      ? a.routeIdx - b.routeIdx
      : a.dir !== b.dir
      ? a.dir - b.dir
      : a.dir === 1
      ? b.progress - a.progress
      : a.progress - b.progress
  );

  const minGap = 0.18;
  const lastProgressByLane = new Map<string, number>();

  for (const plane of ordered) {
    const laneKey = `${plane.routeIdx}_${plane.dir}`;
    const leaderProg = lastProgressByLane.get(laneKey);

    if (plane.phase === 'PARKED') {
      plane.phaseTimer -= dt;
      if (plane.phaseTimer <= 0) {
        plane.dir = plane.dir === 1 ? -1 : 1;
        plane.laneSign = plane.dir;
        plane.phase = 'CLIMB';
      }
      lastProgressByLane.set(laneKey, plane.progress);
      continue;
    }

    // Taxi/climb speed smoothly ramps near runway ends
    const edgeDist = Math.min(plane.progress, 1 - plane.progress);
    const speedProfile = edgeDist < 0.08 ? 0.45 + (edgeDist / 0.08) * 0.55 : 1.0;

    let nextProg = plane.progress + plane.speed * plane.dir * speedMult * speedProfile * dt;
    if (leaderProg !== undefined) {
      if (plane.dir === 1) {
        nextProg = Math.min(nextProg, Math.max(0, leaderProg - minGap));
      } else {
        nextProg = Math.max(nextProg, Math.min(1, leaderProg + minGap));
      }
    }

    plane.progress = nextProg;

    if (plane.dir === 1 && plane.progress >= 1) {
      plane.progress = 1;
      plane.phase = 'PARKED';
      plane.phaseTimer = plane.parkDuration;
    } else if (plane.dir === -1 && plane.progress <= 0) {
      plane.progress = 0;
      plane.phase = 'PARKED';
      plane.phaseTimer = plane.parkDuration;
    } else if (edgeDist < 0.16) {
      const departing = (plane.dir === 1 && plane.progress < 0.5) || (plane.dir === -1 && plane.progress > 0.5);
      plane.phase = departing ? 'CLIMB' : 'DESCENT';
    } else {
      plane.phase = 'CRUISE';
    }

    lastProgressByLane.set(laneKey, plane.progress);
  }
}
