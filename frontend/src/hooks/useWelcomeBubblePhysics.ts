/**
 * useWelcomeBubblePhysics Hook
 *
 * 欢迎页引导泡泡的物理状态管理：
 * - 初始化 matter-js 引擎（零重力）
 * - 创建边界墙与圆形刚体
 * - 按帧同步 DOM 位置与随机冲量
 * - 监听容器尺寸变化并重建边界
 */

import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import { Bodies, Body, Engine, World, type Body as MatterBody } from 'matter-js';

const MATTER_MAX_DELTA_MS = 1000 / 60;
const MATTER_MAX_ACCUMULATED_MS = MATTER_MAX_DELTA_MS * 2;

export interface WelcomeBubblePhysicsConfig {
  playfieldHeightPx: number;
  safeInsetPx: number;
  wallThicknessPx: number;
  bubbleRadiiPx: readonly number[];
  restitution: number;
  friction: number;
  frictionAir: number;
  initialVelocity: number;
  maxSpeed: number;
  wanderForce: number;
  wanderJitterForce: number;
  wanderFrequencyHz: number;
  wanderEnvelopeHz: number;
  centerPullForce: number;
  visualLerp: number;
  softRepelDistancePx: number;
  softRepelForce: number;
  edgeSoftZonePx: number;
  edgeSoftForce: number;
  speedSoftLimitStartRatio: number;
  speedSoftDamping: number;
}

interface UseWelcomeBubblePhysicsOptions {
  enabled: boolean;
  questionsKey: string;
  physicsConfig: WelcomeBubblePhysicsConfig;
}

export interface UseWelcomeBubblePhysicsResult {
  playfieldRef: RefObject<HTMLDivElement | null>;
  setBubbleNodeRef: (index: number, node: HTMLDivElement | null) => void;
}

export function useWelcomeBubblePhysics({
  enabled,
  questionsKey,
  physicsConfig,
}: UseWelcomeBubblePhysicsOptions): UseWelcomeBubblePhysicsResult {
  const playfieldRef = useRef<HTMLDivElement | null>(null);
  const bubbleNodeRefs = useRef<Array<HTMLDivElement | null>>([]);

  const questions = useMemo(
    () => (questionsKey.length > 0 ? questionsKey.split('\u0000') : []),
    [questionsKey],
  );

  const setBubbleNodeRef = useCallback((index: number, node: HTMLDivElement | null) => {
    bubbleNodeRefs.current[index] = node;
  }, []);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const playfieldElement = playfieldRef.current;
    if (!playfieldElement || questions.length === 0) {
      return;
    }

    const engine = Engine.create({
      gravity: { x: 0, y: 0 },
    });
    const { world } = engine;
    const radii = questions.map(
      (_, index) => physicsConfig.bubbleRadiiPx[index] ?? physicsConfig.bubbleRadiiPx[physicsConfig.bubbleRadiiPx.length - 1],
    );

    const safeInset = physicsConfig.safeInsetPx;
    let containerWidth = Math.max(playfieldElement.clientWidth, 1);
    let containerHeight = Math.max(playfieldElement.clientHeight, 1);
    let simulationWidth = Math.max(containerWidth - safeInset * 2, 1);
    let simulationHeight = Math.max(containerHeight - safeInset * 2, 1);
    let wallBodies: MatterBody[] = [];
    let animationFrameId = 0;
    let previousFrameAt = 0;
    let accumulatedDeltaMs = 0;

    const createWalls = (): MatterBody[] => {
      const halfWidth = simulationWidth / 2;
      const halfHeight = simulationHeight / 2;
      const wallThickness = physicsConfig.wallThicknessPx;

      return [
        Bodies.rectangle(halfWidth, -wallThickness / 2, simulationWidth, wallThickness, { isStatic: true }),
        Bodies.rectangle(halfWidth, simulationHeight + wallThickness / 2, simulationWidth, wallThickness, { isStatic: true }),
        Bodies.rectangle(-wallThickness / 2, halfHeight, wallThickness, simulationHeight, { isStatic: true }),
        Bodies.rectangle(simulationWidth + wallThickness / 2, halfHeight, wallThickness, simulationHeight, { isStatic: true }),
      ];
    };

    const bubbleBodies = radii.map((radius, index) => {
      const horizontalSeed = (index + 1) / (radii.length + 1);
      const verticalBand = index % 2 === 0 ? 0.36 : 0.64;
      const body = Bodies.circle(simulationWidth * horizontalSeed, simulationHeight * verticalBand, radius, {
        restitution: physicsConfig.restitution,
        friction: physicsConfig.friction,
        frictionAir: physicsConfig.frictionAir,
        inertia: Infinity,
      });

      Body.setVelocity(body, {
        x: (Math.random() * 2 - 1) * physicsConfig.initialVelocity,
        y: (Math.random() * 2 - 1) * physicsConfig.initialVelocity,
      });

      return body;
    });

    const visualPositions = bubbleBodies.map((body) => ({
      x: body.position.x,
      y: body.position.y,
    }));

    const wanderSeeds = bubbleBodies.map(() => ({
      phaseX: Math.random() * Math.PI * 2,
      phaseY: Math.random() * Math.PI * 2,
      phaseMix: Math.random() * Math.PI * 2,
    }));

    const syncBubblePositions = () => {
      bubbleBodies.forEach((body, index) => {
        const bubbleNode = bubbleNodeRefs.current[index];
        const radius = radii[index];
        if (!bubbleNode || !radius) {
          return;
        }
        const visual = visualPositions[index] ?? body.position;
        visual.x += (body.position.x - visual.x) * physicsConfig.visualLerp;
        visual.y += (body.position.y - visual.y) * physicsConfig.visualLerp;
        bubbleNode.style.transform = `translate3d(${safeInset + visual.x - radius}px, ${safeInset + visual.y - radius}px, 0)`;
      });
    };

    const clampBubblePosition = (body: MatterBody, radius: number) => {
      const clampedX = Math.min(Math.max(body.position.x, radius), simulationWidth - radius);
      const clampedY = Math.min(Math.max(body.position.y, radius), simulationHeight - radius);
      if (clampedX !== body.position.x || clampedY !== body.position.y) {
        Body.setPosition(body, { x: clampedX, y: clampedY });
      }
    };

    const limitBubbleSpeed = (body: MatterBody) => {
      const currentSpeed = Math.hypot(body.velocity.x, body.velocity.y);
      const softLimitStart = physicsConfig.maxSpeed * physicsConfig.speedSoftLimitStartRatio;
      if (currentSpeed === 0 || currentSpeed <= softLimitStart) {
        return;
      }

      const overspeedRatio = Math.min((currentSpeed - softLimitStart) / Math.max(physicsConfig.maxSpeed - softLimitStart, 0.001), 1);
      const targetSpeed = currentSpeed - (currentSpeed - physicsConfig.maxSpeed) * physicsConfig.speedSoftDamping * overspeedRatio;
      const ratio = Math.min(targetSpeed, physicsConfig.maxSpeed) / currentSpeed;
      Body.setVelocity(body, {
        x: body.velocity.x * ratio,
        y: body.velocity.y * ratio,
      });
    };

    const applySoftEdgeForce = (body: MatterBody) => {
      const zone = physicsConfig.edgeSoftZonePx;
      const force = physicsConfig.edgeSoftForce;
      const leftDepth = Math.max(zone - body.position.x, 0) / zone;
      const rightDepth = Math.max(body.position.x - (simulationWidth - zone), 0) / zone;
      const topDepth = Math.max(zone - body.position.y, 0) / zone;
      const bottomDepth = Math.max(body.position.y - (simulationHeight - zone), 0) / zone;

      const x = (leftDepth * leftDepth - rightDepth * rightDepth) * force;
      const y = (topDepth * topDepth - bottomDepth * bottomDepth) * force;

      if (x !== 0 || y !== 0) {
        Body.applyForce(body, body.position, { x, y });
      }
    };

    const applySoftBubbleRepulsion = () => {
      const repelDistance = physicsConfig.softRepelDistancePx;
      const repelForce = physicsConfig.softRepelForce;

      for (let i = 0; i < bubbleBodies.length; i += 1) {
        for (let j = i + 1; j < bubbleBodies.length; j += 1) {
          const bodyA = bubbleBodies[i];
          const bodyB = bubbleBodies[j];
          const radiusA = radii[i] ?? 0;
          const radiusB = radii[j] ?? 0;
          const dx = bodyB.position.x - bodyA.position.x;
          const dy = bodyB.position.y - bodyA.position.y;
          const distance = Math.hypot(dx, dy) || 1;
          const triggerDistance = radiusA + radiusB + repelDistance;

          if (distance >= triggerDistance) {
            continue;
          }

          const strength = ((triggerDistance - distance) / triggerDistance) ** 2 * repelForce;
          const nx = dx / distance;
          const ny = dy / distance;
          const force = { x: nx * strength, y: ny * strength };

          Body.applyForce(bodyA, bodyA.position, { x: -force.x, y: -force.y });
          Body.applyForce(bodyB, bodyB.position, force);
        }
      }
    };

    const applyWanderForce = (body: MatterBody, index: number, nowMs: number) => {
      const seed = wanderSeeds[index];
      if (!seed) {
        return;
      }

      const nowSeconds = nowMs / 1000;
      const baseOmega = Math.PI * 2 * physicsConfig.wanderFrequencyHz;
      const envelopeOmega = Math.PI * 2 * physicsConfig.wanderEnvelopeHz;
      const envelope = (Math.sin(nowSeconds * envelopeOmega + seed.phaseMix) + 1) / 2;
      const forceMagnitude = physicsConfig.wanderForce + envelope * physicsConfig.wanderJitterForce;

      const xWave =
        Math.sin(nowSeconds * baseOmega + seed.phaseX) +
        0.52 * Math.sin(nowSeconds * baseOmega * 1.7 + seed.phaseMix);
      const yWave =
        Math.cos(nowSeconds * baseOmega * 1.3 + seed.phaseY) +
        0.48 * Math.sin(nowSeconds * baseOmega * 1.9 + seed.phaseMix);
      const vectorLength = Math.hypot(xWave, yWave) || 1;

      Body.applyForce(body, body.position, {
        x: (xWave / vectorLength) * forceMagnitude,
        y: (yWave / vectorLength) * forceMagnitude,
      });

      const centerX = simulationWidth / 2;
      const centerY = simulationHeight / 2;
      const toCenterX = centerX - body.position.x;
      const toCenterY = centerY - body.position.y;
      const distanceToCenter = Math.hypot(toCenterX, toCenterY);

      if (distanceToCenter > 0) {
        const normalizedDistance = Math.min(distanceToCenter / Math.max(simulationWidth, simulationHeight), 1);
        const centerPullMagnitude = physicsConfig.centerPullForce * normalizedDistance;

        Body.applyForce(body, body.position, {
          x: (toCenterX / distanceToCenter) * centerPullMagnitude,
          y: (toCenterY / distanceToCenter) * centerPullMagnitude,
        });
      }
    };

    const rebuildWalls = () => {
      if (wallBodies.length > 0) {
        World.remove(world, wallBodies);
      }

      wallBodies = createWalls();
      World.add(world, wallBodies);

      bubbleBodies.forEach((body, index) => {
        const radius = radii[index];
        if (radius) {
          clampBubblePosition(body, radius);
        }
        limitBubbleSpeed(body);
      });

      syncBubblePositions();
    };

    World.add(world, bubbleBodies);
    rebuildWalls();

    const tick = (now: number) => {
      if (previousFrameAt === 0) {
        previousFrameAt = now;
      }

      const frameDeltaMs = Math.min(now - previousFrameAt, MATTER_MAX_ACCUMULATED_MS);
      previousFrameAt = now;
      accumulatedDeltaMs = Math.min(accumulatedDeltaMs + frameDeltaMs, MATTER_MAX_ACCUMULATED_MS);

      bubbleBodies.forEach((body, index) => {
        applySoftEdgeForce(body);
        applyWanderForce(body, index, now);
      });

      applySoftBubbleRepulsion();

      while (accumulatedDeltaMs >= MATTER_MAX_DELTA_MS) {
        Engine.update(engine, MATTER_MAX_DELTA_MS);
        accumulatedDeltaMs -= MATTER_MAX_DELTA_MS;
      }

      bubbleBodies.forEach((body) => {
        limitBubbleSpeed(body);
      });

      syncBubblePositions();
      animationFrameId = requestAnimationFrame(tick);
    };

    const resizeObserver = new ResizeObserver(() => {
      containerWidth = Math.max(playfieldElement.clientWidth, 1);
      containerHeight = Math.max(playfieldElement.clientHeight, 1);
      simulationWidth = Math.max(containerWidth - safeInset * 2, 1);
      simulationHeight = Math.max(containerHeight - safeInset * 2, 1);
      rebuildWalls();
    });

    resizeObserver.observe(playfieldElement);
    animationFrameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      World.clear(world, false);
      Engine.clear(engine);
      bubbleNodeRefs.current = [];
    };
  }, [enabled, physicsConfig, questions]);

  return {
    playfieldRef,
    setBubbleNodeRef,
  };
}
