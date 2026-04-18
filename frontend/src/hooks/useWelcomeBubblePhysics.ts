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

export interface WelcomeBubblePhysicsConfig {
  playfieldHeightPx: number;
  wallThicknessPx: number;
  bubbleRadiiPx: readonly number[];
  restitution: number;
  friction: number;
  frictionAir: number;
  initialVelocity: number;
  impulseIntervalMs: number;
  impulseForce: number;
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

    let containerWidth = Math.max(playfieldElement.clientWidth, 1);
    let containerHeight = Math.max(playfieldElement.clientHeight, 1);
    let wallBodies: MatterBody[] = [];
    let animationFrameId = 0;
    let previousImpulseAt = 0;

    const createWalls = (): MatterBody[] => {
      const halfWidth = containerWidth / 2;
      const halfHeight = containerHeight / 2;
      const wallThickness = physicsConfig.wallThicknessPx;

      return [
        Bodies.rectangle(halfWidth, -wallThickness / 2, containerWidth, wallThickness, { isStatic: true }),
        Bodies.rectangle(halfWidth, containerHeight + wallThickness / 2, containerWidth, wallThickness, { isStatic: true }),
        Bodies.rectangle(-wallThickness / 2, halfHeight, wallThickness, containerHeight, { isStatic: true }),
        Bodies.rectangle(containerWidth + wallThickness / 2, halfHeight, wallThickness, containerHeight, { isStatic: true }),
      ];
    };

    const bubbleBodies = radii.map((radius, index) => {
      const horizontalSeed = (index + 1) / (radii.length + 1);
      const verticalBand = index % 2 === 0 ? 0.36 : 0.64;
      const body = Bodies.circle(containerWidth * horizontalSeed, containerHeight * verticalBand, radius, {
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

    const syncBubblePositions = () => {
      bubbleBodies.forEach((body, index) => {
        const bubbleNode = bubbleNodeRefs.current[index];
        const radius = radii[index];
        if (!bubbleNode || !radius) {
          return;
        }
        bubbleNode.style.left = `${body.position.x - radius}px`;
        bubbleNode.style.top = `${body.position.y - radius}px`;
      });
    };

    const clampBubblePosition = (body: MatterBody, radius: number) => {
      const clampedX = Math.min(Math.max(body.position.x, radius), containerWidth - radius);
      const clampedY = Math.min(Math.max(body.position.y, radius), containerHeight - radius);
      if (clampedX !== body.position.x || clampedY !== body.position.y) {
        Body.setPosition(body, { x: clampedX, y: clampedY });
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
      });

      syncBubblePositions();
    };

    World.add(world, bubbleBodies);
    rebuildWalls();

    const tick = (now: number) => {
      if (previousImpulseAt === 0) {
        previousImpulseAt = now;
      }

      Engine.update(engine, 1000 / 60);

      if (now - previousImpulseAt >= physicsConfig.impulseIntervalMs) {
        previousImpulseAt = now;
        bubbleBodies.forEach((body) => {
          const angle = Math.random() * Math.PI * 2;
          Body.applyForce(body, body.position, {
            x: Math.cos(angle) * physicsConfig.impulseForce,
            y: Math.sin(angle) * physicsConfig.impulseForce,
          });
        });
      }

      syncBubblePositions();
      animationFrameId = requestAnimationFrame(tick);
    };

    const resizeObserver = new ResizeObserver(() => {
      containerWidth = Math.max(playfieldElement.clientWidth, 1);
      containerHeight = Math.max(playfieldElement.clientHeight, 1);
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
