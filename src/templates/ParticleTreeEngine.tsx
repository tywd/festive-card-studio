import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrnamentZoomModal } from '../components/OrnamentZoomModal';
import { PolaroidCard } from '../components/PolaroidCard';
import type { CardOrderConfig } from '../types/card';
import {
  fireCardFlipSparkle,
  fireCelebrationBurst,
  fireOpeningConfetti,
} from '../utils/confetti';
import {
  buildOrnamentMemories,
  createOrnamentTexture,
} from '../utils/ornamentPhotos';
import {
  generateHolidayFormation,
  generateNebulaFormation,
  getSculptureLabel,
} from './particleShapes';

export type ParticleWorldVariant =
  | 'stardust'
  | 'snowglobe'
  | 'aurora'
  | 'cyber'
  | 'sakura'
  | 'galaxy'
  | 'lantern';

export interface ParticleTreeEngineProps {
  variant: ParticleWorldVariant;
  order: CardOrderConfig;
  isOpened: boolean;
  autoplayMode: boolean;
  replayKey: number;
  onOrnamentTap?: () => void;
}

interface VariantVisualConfig {
  bgClass: string;
  particleCount: number;
  ambientCount: number;
  particleSize: number;
  cameraZ: number;
  treeScale: number;
  treeOffsetY: number;
  specialBtnLabel: string;
  tipLabel: string;
  colorTint?: [number, number, number];
  ornamentOrbitRadius: number;
}

const VARIANT_CONFIG: Record<ParticleWorldVariant, VariantVisualConfig> = {
  stardust: {
    bgClass: 'pw-bg--stardust',
    particleCount: 3800,
    ambientCount: 280,
    particleSize: 0.2,
    cameraZ: 9.2,
    treeScale: 1,
    treeOffsetY: -0.22,
    specialBtnLabel: '🎉 撒礼花',
    tipLabel: '拖动旋转 3D 树 · 点击树上照片卡片旋转放大',
    ornamentOrbitRadius: 1.48,
  },
  snowglobe: {
    bgClass: 'pw-bg--snowglobe',
    particleCount: 3200,
    ambientCount: 520,
    particleSize: 0.17,
    cameraZ: 10.2,
    treeScale: 0.72,
    treeOffsetY: -0.1,
    specialBtnLabel: '❄️ 摇一摇雪花球',
    tipLabel: '摇晃雪花球起暴雪 · 点击球内照片旋转放大',
    ornamentOrbitRadius: 1.32,
  },
  aurora: {
    bgClass: 'pw-bg--aurora',
    particleCount: 3600,
    ambientCount: 320,
    particleSize: 0.19,
    cameraZ: 9.6,
    treeScale: 0.96,
    treeOffsetY: -0.34,
    specialBtnLabel: '🌌 切换极光色系',
    tipLabel: '北欧极光夜空 · 点击环绕照片旋转放大',
    colorTint: [0.58, 0.98, 0.96],
    ornamentOrbitRadius: 1.68,
  },
  cyber: {
    bgClass: 'pw-bg--cyber',
    particleCount: 3900,
    ambientCount: 340,
    particleSize: 0.18,
    cameraZ: 9.5,
    treeScale: 0.98,
    treeOffsetY: -0.2,
    specialBtnLabel: '⚡ 能量脉冲波',
    tipLabel: '赛博全息树 · 点击悬浮全息照片旋转放大',
    colorTint: [0.42, 0.96, 1.0],
    ornamentOrbitRadius: 1.62,
  },
  sakura: {
    bgClass: 'pw-bg--sakura',
    particleCount: 3800,
    ambientCount: 420,
    particleSize: 0.21,
    cameraZ: 9.3,
    treeScale: 0.98,
    treeOffsetY: -0.22,
    specialBtnLabel: '🌹 浪漫花瓣星雨',
    tipLabel: '鎏金玫瑰雪树 · 点击树上照片卡片旋转放大',
    colorTint: [1.0, 0.74, 0.86],
    ornamentOrbitRadius: 1.54,
  },
  galaxy: {
    bgClass: 'pw-bg--galaxy',
    particleCount: 3600,
    ambientCount: 1600,
    particleSize: 0.19,
    cameraZ: 10.4,
    treeScale: 0.9,
    treeOffsetY: -0.1,
    specialBtnLabel: '🌠 绽放 3D 星穹烟花',
    tipLabel: '银河漩涡星穹 · 点击星轨照片旋转放大',
    ornamentOrbitRadius: 1.72,
  },
  lantern: {
    bgClass: 'pw-bg--lantern',
    particleCount: 3700,
    ambientCount: 320,
    particleSize: 0.21,
    cameraZ: 9.4,
    treeScale: 0.96,
    treeOffsetY: -0.24,
    specialBtnLabel: '🏮 放飞许愿星灯',
    tipLabel: '暖冬星灯树 · 点击枝头照片挂件旋转放大',
    colorTint: [1.0, 0.86, 0.62],
    ornamentOrbitRadius: 1.52,
  },
};

function createGlowTexture(innerHex = '#ffffff', midHex = 'rgba(255,220,150,0.45)'): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.32, midHex);
    grad.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const AURORA_SCHEMES: Array<{ c1: string; c2: string; label: string }> = [
  { c1: '#2ff5c8', c2: '#5f6bff', label: '北欧翡翠' },
  { c1: '#b76bff', c2: '#ff66b2', label: '冰岛紫霞' },
  { c1: '#ffd978', c2: '#53e6c8', label: '极昼流金' },
];

/**
 * Modular 3D Particle World Engine powering 7 distinct 3D particle templates,
 * complete with clickable 3D hanging photo ornaments (raycast tap -> spin & zoom modal),
 * custom shaders/3D props per variant, and smooth Tree ↔ Stardust Nebula morphing.
 */
export function ParticleTreeEngine({
  variant,
  order,
  isOpened,
  autoplayMode,
  replayKey,
  onOrnamentTap,
}: ParticleTreeEngineProps) {
  const cfg = VARIANT_CONFIG[variant];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [cardExpanded, setCardExpanded] = useState(false);
  const [activeOrnamentIdx, setActiveOrnamentIdx] = useState<number | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [auroraSchemeIdx, setAuroraSchemeIdx] = useState(0);

  const memories = useMemo(() => buildOrnamentMemories(order), [order]);
  const sculptureLabel = useMemo(() => getSculptureLabel(order.holiday), [order.holiday]);

  // Live animation refs
  const targetModeRef = useRef<'nebula' | 'sculpture'>('nebula');
  const specialImpulseRef = useRef({
    shakePower: 0,
    pulseWave: -4,
    fireworkTrigger: 0,
    lanternBoost: 0,
    petalStorm: 0,
    auroraIdx: 0,
  });
  const dragRef = useRef({
    dragging: false,
    downX: 0,
    downY: 0,
    lastX: 0,
    lastY: 0,
    movedDist: 0,
    velocityX: 0,
    velocityY: 0,
    rotY: 0,
    rotX: 0.08,
  });
  const raycastHitRef = useRef<((clientX: number, clientY: number) => number | null) | null>(null);
  const onOrnamentTapRef = useRef(onOrnamentTap);
  onOrnamentTapRef.current = onOrnamentTap;

  useEffect(() => {
    targetModeRef.current = isOpened && !cardExpanded ? 'sculpture' : 'nebula';
  }, [isOpened, cardExpanded]);

  useEffect(() => {
    specialImpulseRef.current.auroraIdx = auroraSchemeIdx;
  }, [auroraSchemeIdx]);

  // Opening choreography & autoplay sequence
  useEffect(() => {
    if (!isOpened) {
      setCardExpanded(false);
      setActiveOrnamentIdx(null);
      return;
    }

    setCardExpanded(false);
    setActiveOrnamentIdx(null);
    const timers: number[] = [];

    timers.push(
      window.setTimeout(() => {
        fireOpeningConfetti(order.theme);
        if (variant === 'snowglobe') specialImpulseRef.current.shakePower = 1.4;
        if (variant === 'cyber') specialImpulseRef.current.pulseWave = -3.2;
        if (variant === 'galaxy') specialImpulseRef.current.fireworkTrigger += 1;
        if (variant === 'lantern') specialImpulseRef.current.lanternBoost = 1.2;
        if (variant === 'sakura') specialImpulseRef.current.petalStorm = 1.2;
      }, 260)
    );

    if (autoplayMode) {
      timers.push(
        window.setTimeout(() => {
          setActiveOrnamentIdx(0);
          fireCardFlipSparkle(order.theme);
        }, 3400)
      );
      timers.push(
        window.setTimeout(() => {
          setActiveOrnamentIdx(null);
          setCardExpanded(true);
          fireCelebrationBurst(order.theme);
        }, 6400)
      );
      timers.push(
        window.setTimeout(() => {
          setCardExpanded(false);
        }, 9200)
      );
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isOpened, autoplayMode, replayKey, order.theme, variant]);

  // Core Three.js scene setup
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    setWebglError(false);
    const width = container.clientWidth || 390;
    const height = container.clientHeight || 844;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 120);
    camera.position.set(0, variant === 'snowglobe' ? 0.15 : 0.25, cfg.cameraZ);

    const disposables: Array<{ dispose: () => void }> = [];
    const glowTex = createGlowTexture('#ffffff', 'rgba(255,228,170,0.48)');
    disposables.push(glowTex);

    // Master rotating showcase group (tree + hanging photo ornaments + variant rings)
    const worldGroup = new THREE.Group();
    worldGroup.position.y = cfg.treeOffsetY;
    scene.add(worldGroup);

    // 1. Primary morphing 3D Particle Sculpture
    const nebula = generateNebulaFormation(cfg.particleCount, order.theme);
    const sculpture = generateHolidayFormation(order.holiday, cfg.particleCount, order.theme);

    // Apply subtle variant signature tint so each of the 6 new worlds has an unmistakable palette
    if (cfg.colorTint) {
      const [tr, tg, tb] = cfg.colorTint;
      for (let i = 0; i < cfg.particleCount; i++) {
        const i3 = i * 3;
        sculpture.colors[i3] = Math.min(1, sculpture.colors[i3] * 0.45 + tr * 0.58);
        sculpture.colors[i3 + 1] = Math.min(1, sculpture.colors[i3 + 1] * 0.45 + tg * 0.58);
        sculpture.colors[i3 + 2] = Math.min(1, sculpture.colors[i3 + 2] * 0.45 + tb * 0.58);
      }
    }

    const curPos = new Float32Array(nebula.positions);
    const curCol = new Float32Array(nebula.colors);
    const baseCol = new Float32Array(sculpture.colors);

    const mainGeo = new THREE.BufferGeometry();
    const mainPosAttr = new THREE.BufferAttribute(curPos, 3);
    const mainColAttr = new THREE.BufferAttribute(curCol, 3);
    mainGeo.setAttribute('position', mainPosAttr);
    mainGeo.setAttribute('color', mainColAttr);

    const mainMat = new THREE.PointsMaterial({
      size: cfg.particleSize,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const mainPoints = new THREE.Points(mainGeo, mainMat);
    mainPoints.scale.setScalar(cfg.treeScale);
    worldGroup.add(mainPoints);
    disposables.push(mainGeo, mainMat);

    // 2. Clickable 3D Hanging Photo Ornaments suspended on golden strings around the tree
    const ornamentGroup = new THREE.Group();
    worldGroup.add(ornamentGroup);
    const ornamentMeshes: THREE.Mesh[] = [];
    const ornamentNodes: Array<{
      holder: THREE.Group;
      baseAngle: number;
      baseY: number;
      radius: number;
      swayOffset: number;
    }> = [];

    const cardGeo = new THREE.PlaneGeometry(0.66, 0.82);
    const rimGeo = new THREE.PlaneGeometry(0.71, 0.87);
    const stringGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.48, 6);
    const hookGeo = new THREE.TorusGeometry(0.045, 0.012, 8, 16);
    const rimMat = new THREE.MeshBasicMaterial({
      color: variant === 'cyber' ? 0x5ef8ff : variant === 'sakura' ? 0xffb3cf : 0xffdc88,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const stringMat = new THREE.MeshBasicMaterial({
      color: variant === 'cyber' ? 0x70f8ff : 0xffe09a,
      transparent: true,
      opacity: 0.75,
    });
    disposables.push(cardGeo, rimGeo, stringGeo, hookGeo, rimMat, stringMat);

    memories.forEach((mem, idx) => {
      const tex = createOrnamentTexture(mem);
      disposables.push(tex);
      const cardMat = new THREE.MeshBasicMaterial({
        map: tex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.96,
      });
      disposables.push(cardMat);

      const holder = new THREE.Group();
      const frac = idx / memories.length;
      const baseAngle = frac * Math.PI * 2 + 0.35;
      const tierRatio = 0.18 + (idx % 3) * 0.25; // staggered along lower/mid/upper branches
      const baseY = (-1.65 + tierRatio * 3.15) * cfg.treeScale;
      const coneScale = 1 - tierRatio * 0.48;
      const radius = cfg.ornamentOrbitRadius * coneScale;

      holder.position.set(
        Math.cos(baseAngle) * radius,
        baseY,
        Math.sin(baseAngle) * radius
      );

      // Golden hanging string & loop
      const stringMesh = new THREE.Mesh(stringGeo, stringMat);
      stringMesh.position.y = 0.62;
      holder.add(stringMesh);

      const hookMesh = new THREE.Mesh(hookGeo, stringMat);
      hookMesh.position.y = 0.42;
      holder.add(hookMesh);

      // Glowing back rim frame
      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      rimMesh.position.z = -0.012;
      holder.add(rimMesh);

      // Front Polaroid mesh (tagged with ornamentIndex for Raycaster)
      const cardMesh = new THREE.Mesh(cardGeo, cardMat);
      cardMesh.userData = { ornamentIndex: idx };
      holder.add(cardMesh);

      // Face outward radially from the tree center
      holder.lookAt(
        Math.cos(baseAngle) * (radius + 2),
        baseY,
        Math.sin(baseAngle) * (radius + 2)
      );

      ornamentGroup.add(holder);
      ornamentMeshes.push(cardMesh);
      ornamentNodes.push({
        holder,
        baseAngle,
        baseY,
        radius,
        swayOffset: idx * 1.15,
      });
    });

    // 3. Variant-Specific 3D WebGL Signature Features!
    let auroraMat: THREE.ShaderMaterial | null = null;
    const cyberRings: THREE.Mesh[] = [];
    const lanternSprites: Array<{
      sprite: THREE.Sprite;
      speed: number;
      angle: number;
      radius: number;
      baseY: number;
    }> = [];

    // 3A. Snowglobe: Translucent Fresnel glass dome + golden music-box pedestal
    if (variant === 'snowglobe') {
      const domeGeo = new THREE.SphereGeometry(2.75, 44, 32);
      const domeMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color('#c8ecff') },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPosition.xyz;
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float fresnel = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 2.8);
            float spec = pow(max(dot(reflect(-normalize(vec3(0.4, 0.8, 0.7)), vNormal), viewDir), 0.0), 24.0);
            float alpha = fresnel * 0.58 + spec * 0.45 + 0.04;
            vec3 col = mix(uColor, vec3(1.0, 0.97, 0.9), spec);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });
      const domeMesh = new THREE.Mesh(domeGeo, domeMat);
      domeMesh.position.y = 0.25;
      scene.add(domeMesh);

      const baseGeo = new THREE.CylinderGeometry(1.95, 2.35, 0.78, 40);
      const baseMat = new THREE.MeshBasicMaterial({
        color: 0x3b1f15,
        transparent: true,
        opacity: 0.92,
      });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = -2.42;
      scene.add(baseMesh);

      const goldRingGeo = new THREE.TorusGeometry(2.02, 0.06, 12, 48);
      const goldRingMat = new THREE.MeshBasicMaterial({ color: 0xffd780 });
      const goldRing = new THREE.Mesh(goldRingGeo, goldRingMat);
      goldRing.rotation.x = Math.PI / 2;
      goldRing.position.y = -2.04;
      scene.add(goldRing);

      disposables.push(domeGeo, domeMat, baseGeo, baseMat, goldRingGeo, goldRingMat);
    }

    // 3B. Aurora Pine: Animated 3D GLSL Aurora Borealis curtains shimmering in the sky
    if (variant === 'aurora') {
      const auroraGeo = new THREE.PlaneGeometry(14, 5.2, 48, 12);
      auroraMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color(AURORA_SCHEMES[0].c1) },
          uColorB: { value: new THREE.Color(AURORA_SCHEMES[0].c2) },
        },
        vertexShader: `
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 p = position;
            p.z += sin(p.x * 0.65 + uTime * 1.1) * 0.9 + cos(p.x * 1.2 - uTime * 0.7) * 0.45;
            p.y += sin(p.x * 0.4 + uTime * 0.6) * 0.3;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          varying vec2 vUv;
          void main() {
            float curtain = sin(vUv.x * 16.0 + uTime * 1.2) * 0.5 + 0.5;
            float bands = sin(vUv.x * 32.0 - uTime * 1.8) * 0.35 + 0.65;
            float vFade = smoothstep(0.0, 0.38, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
            float hFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
            vec3 col = mix(uColorA, uColorB, vUv.y * 0.75 + curtain * 0.25);
            float alpha = vFade * hFade * (0.28 + curtain * bands * 0.34);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });
      const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
      auroraMesh.position.set(0, 2.3, -4.5);
      auroraMesh.rotation.x = 0.14;
      scene.add(auroraMesh);
      disposables.push(auroraGeo, auroraMat);
    }

    // 3C. Cyber Holo Tree: Rotating neon holographic HUD orbit rings
    if (variant === 'cyber') {
      const ringSpecs = [
        { r: 2.35, y: -2.45, color: 0x3ef8ff, tiltX: Math.PI / 2, tiltZ: 0 },
        { r: 1.75, y: -0.9, color: 0xff4fd8, tiltX: Math.PI / 2 + 0.18, tiltZ: 0.12 },
        { r: 1.2, y: 0.7, color: 0xffd86b, tiltX: Math.PI / 2 - 0.16, tiltZ: -0.1 },
      ];
      ringSpecs.forEach((spec) => {
        const rg = new THREE.TorusGeometry(spec.r, 0.018, 8, 64);
        const rm = new THREE.MeshBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
        });
        const mesh = new THREE.Mesh(rg, rm);
        mesh.position.y = spec.y;
        mesh.rotation.x = spec.tiltX;
        mesh.rotation.z = spec.tiltZ;
        worldGroup.add(mesh);
        cyberRings.push(mesh);
        disposables.push(rg, rm);
      });
    }

    // 3D. Gingerbread Wish Lantern Tree: 22 floating warm glowing 3D sky-lantern sprites
    if (variant === 'lantern') {
      const lanternTex = createGlowTexture('#fff8dd', 'rgba(255, 166, 62, 0.78)');
      disposables.push(lanternTex);
      for (let i = 0; i < 22; i++) {
        const sm = new THREE.SpriteMaterial({
          map: lanternTex,
          color: i % 3 === 0 ? 0xffb357 : 0xffe094,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        disposables.push(sm);
        const sprite = new THREE.Sprite(sm);
        const s = 0.24 + (i % 4) * 0.08;
        sprite.scale.set(s, s * 1.28, 1);
        const angle = (i / 22) * Math.PI * 2;
        const radius = 2.0 + (i % 5) * 0.58;
        const baseY = -3.4 + (i / 22) * 7.2;
        sprite.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius - 0.4);
        scene.add(sprite);
        lanternSprites.push({
          sprite,
          speed: 0.008 + (i % 5) * 0.003,
          angle,
          radius,
          baseY,
        });
      }
    }

    // 4. Ambient Particle Layer (snow / galaxy spiral floor / sakura petals / 3D sky fireworks)
    const ambPositions = new Float32Array(cfg.ambientCount * 3);
    const ambColors = new Float32Array(cfg.ambientCount * 3);
    const ambMeta = new Float32Array(cfg.ambientCount * 3); // speed, angle, radius

    for (let i = 0; i < cfg.ambientCount; i++) {
      const i3 = i * 3;
      if (variant === 'galaxy') {
        // Rotating Milky Way spiral floor underneath the cosmic tree
        const arm = i % 4;
        const r = 1.2 + Math.pow(Math.random(), 0.72) * 5.8;
        const angle = arm * (Math.PI / 2) + r * 0.92 + (Math.random() - 0.5) * 0.55;
        ambPositions[i3] = Math.cos(angle) * r;
        ambPositions[i3 + 1] = -2.55 + (Math.random() - 0.5) * (0.45 + r * 0.06);
        ambPositions[i3 + 2] = Math.sin(angle) * r;
        ambMeta[i3] = 0.003 + (1 / (r + 1)) * 0.012;
        ambMeta[i3 + 1] = angle;
        ambMeta[i3 + 2] = r;

        const goldMix = Math.random();
        ambColors[i3] = 0.55 + goldMix * 0.45;
        ambColors[i3 + 1] = 0.68 + goldMix * 0.24;
        ambColors[i3 + 2] = 1.0 - goldMix * 0.45;
      } else if (variant === 'snowglobe') {
        // Swirling snow trapped inside the glass sphere (radius < 2.55)
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const r = Math.cbrt(Math.random()) * 2.5;
        ambPositions[i3] = r * Math.sin(phi) * Math.cos(theta);
        ambPositions[i3 + 1] = r * Math.cos(phi) + 0.25;
        ambPositions[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        ambMeta[i3] = 0.008 + Math.random() * 0.014;
        ambMeta[i3 + 1] = theta;
        ambMeta[i3 + 2] = r;
        ambColors[i3] = 0.92;
        ambColors[i3 + 1] = 0.97;
        ambColors[i3 + 2] = 1.0;
      } else {
        ambPositions[i3] = (Math.random() - 0.5) * 14;
        ambPositions[i3 + 1] = (Math.random() - 0.5) * 14;
        ambPositions[i3 + 2] = (Math.random() - 0.5) * 10 - 1;
        ambMeta[i3] = 0.008 + Math.random() * 0.016;
        ambMeta[i3 + 1] = Math.random() * Math.PI * 2;
        ambMeta[i3 + 2] = 0.4 + Math.random() * 1.4;

        if (variant === 'sakura') {
          ambColors[i3] = 1.0;
          ambColors[i3 + 1] = 0.72 + Math.random() * 0.22;
          ambColors[i3 + 2] = 0.84 + Math.random() * 0.14;
        } else if (variant === 'cyber') {
          const isCyan = i % 2 === 0;
          ambColors[i3] = isCyan ? 0.35 : 1.0;
          ambColors[i3 + 1] = isCyan ? 0.96 : 0.42;
          ambColors[i3 + 2] = 1.0;
        } else {
          ambColors[i3] = 1.0;
          ambColors[i3 + 1] = 0.95;
          ambColors[i3 + 2] = 0.85;
        }
      }
    }

    const ambGeo = new THREE.BufferGeometry();
    const ambPosAttr = new THREE.BufferAttribute(ambPositions, 3);
    const ambColAttr = new THREE.BufferAttribute(ambColors, 3);
    ambGeo.setAttribute('position', ambPosAttr);
    ambGeo.setAttribute('color', ambColAttr);
    const ambMat = new THREE.PointsMaterial({
      size: variant === 'sakura' ? 0.16 : variant === 'galaxy' ? 0.13 : 0.12,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: variant === 'galaxy' ? 0.85 : 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ambPoints = new THREE.Points(ambGeo, ambMat);
    scene.add(ambPoints);
    disposables.push(ambGeo, ambMat);

    // 5. Galaxy Variant: Live 3D WebGL Starburst Firework Pool inside the 3D scene!
    const fwCount = variant === 'galaxy' ? 240 : 0;
    const fwPositions = new Float32Array(fwCount * 3);
    const fwVelocities = new Float32Array(fwCount * 3);
    let fwLife = 0;
    let lastFwTrigger = specialImpulseRef.current.fireworkTrigger;
    let fwPoints: THREE.Points | null = null;
    let fwPosAttr: THREE.BufferAttribute | null = null;
    let fwMat: THREE.PointsMaterial | null = null;

    if (fwCount > 0) {
      const fwGeo = new THREE.BufferGeometry();
      fwPosAttr = new THREE.BufferAttribute(fwPositions, 3);
      fwGeo.setAttribute('position', fwPosAttr);
      fwMat = new THREE.PointsMaterial({
        size: 0.22,
        map: glowTex,
        color: 0xffd97d,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      fwPoints = new THREE.Points(fwGeo, fwMat);
      scene.add(fwPoints);
      disposables.push(fwGeo, fwMat);
    }

    const trigger3DFirework = () => {
      if (!fwPosAttr || !fwMat) return;
      const cx = (Math.random() - 0.5) * 3.8;
      const cy = 1.4 + Math.random() * 2.0;
      const cz = -1.5 + (Math.random() - 0.5) * 2.2;
      const hueColor = new THREE.Color().setHSL(Math.random(), 0.92, 0.72);
      fwMat.color.copy(hueColor);
      for (let i = 0; i < fwCount; i++) {
        const i3 = i * 3;
        fwPositions[i3] = cx;
        fwPositions[i3 + 1] = cy;
        fwPositions[i3 + 2] = cz;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 0.045 + Math.random() * 0.095;
        fwVelocities[i3] = Math.sin(phi) * Math.cos(theta) * spd;
        fwVelocities[i3 + 1] = Math.cos(phi) * spd;
        fwVelocities[i3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
      }
      fwLife = 1.0;
      fwPosAttr.needsUpdate = true;
    };

    // Raycaster for tapping any hanging photo ornament card on the 3D tree
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    raycastHitRef.current = (clientX: number, clientY: number): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(ornamentMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData?.ornamentIndex;
        if (typeof idx === 'number') return idx;
      }
      return null;
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 390;
      const h = container.clientHeight || 844;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let rafId = 0;
    let morph = targetModeRef.current === 'sculpture' ? 1 : 0;
    let autoFwCooldown = 2.6;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const imp = specialImpulseRef.current;

      const targetMorph = targetModeRef.current === 'sculpture' ? 1 : 0;
      morph += (targetMorph - morph) * 0.05;

      // Update cyber pulse wave
      if (variant === 'cyber' && imp.pulseWave < 4.5) {
        imp.pulseWave += dt * 4.4;
      }

      const posArr = mainPosAttr.array as Float32Array;
      const colArr = mainColAttr.array as Float32Array;
      const swirlStrength = Math.sin(morph * Math.PI) * 0.82;

      for (let i = 0; i < cfg.particleCount; i++) {
        const i3 = i * 3;
        const nx = nebula.positions[i3];
        const ny = nebula.positions[i3 + 1];
        const nz = nebula.positions[i3 + 2];

        const sx = sculpture.positions[i3];
        const sy = sculpture.positions[i3 + 1];
        const sz = sculpture.positions[i3 + 2];

        const breath = 1 + Math.sin(elapsed * 2.0 + i * 0.017) * 0.018 * morph;
        const bx = nx + (sx * breath - nx) * morph;
        const by = ny + (sy * breath - ny) * morph;
        const bz = nz + (sz * breath - nz) * morph;

        if (swirlStrength > 0.005) {
          const angle = swirlStrength * (0.4 + (i % 9) * 0.06);
          const ca = Math.cos(angle);
          const sa = Math.sin(angle);
          posArr[i3] = bx * ca - bz * sa;
          posArr[i3 + 1] = by + Math.sin(elapsed * 2 + i) * 0.02;
          posArr[i3 + 2] = bx * sa + bz * ca;
        } else {
          posArr[i3] = bx;
          posArr[i3 + 1] = by + Math.sin(elapsed * 1.6 + i * 0.03) * 0.014;
          posArr[i3 + 2] = bz;
        }

        let rCol = nebula.colors[i3] + (baseCol[i3] - nebula.colors[i3]) * morph;
        let gCol = nebula.colors[i3 + 1] + (baseCol[i3 + 1] - nebula.colors[i3 + 1]) * morph;
        let bCol = nebula.colors[i3 + 2] + (baseCol[i3 + 2] - nebula.colors[i3 + 2]) * morph;

        // Cyber wave flash surging vertically up the tree
        if (variant === 'cyber' && imp.pulseWave < 4.2) {
          const dist = Math.abs(by - imp.pulseWave);
          if (dist < 0.72) {
            const boost = (1 - dist / 0.72) * 0.85;
            rCol = Math.min(1, rCol + boost * 0.6);
            gCol = Math.min(1, gCol + boost);
            bCol = Math.min(1, bCol + boost);
          }
        }

        colArr[i3] = rCol;
        colArr[i3 + 1] = gCol;
        colArr[i3 + 2] = bCol;
      }
      mainPosAttr.needsUpdate = true;
      mainColAttr.needsUpdate = true;

      // Animate hanging photo ornaments: gently scale in when sculpture forms & sway like tree ornaments!
      const ornScale = Math.max(0.001, (morph - 0.15) / 0.85);
      ornamentGroup.visible = morph > 0.18;
      ornamentNodes.forEach((node) => {
        const swayZ = Math.sin(elapsed * 1.8 + node.swayOffset) * 0.075;
        const bobY = Math.sin(elapsed * 1.3 + node.swayOffset) * 0.045;
        node.holder.position.y = node.baseY + bobY;
        node.holder.scale.setScalar(ornScale);
        node.holder.rotation.z = swayZ;
      });

      // Animate variant-specific 3D props
      if (auroraMat) {
        auroraMat.uniforms.uTime.value = elapsed;
        const scheme = AURORA_SCHEMES[imp.auroraIdx % AURORA_SCHEMES.length];
        auroraMat.uniforms.uColorA.value.lerp(new THREE.Color(scheme.c1), 0.06);
        auroraMat.uniforms.uColorB.value.lerp(new THREE.Color(scheme.c2), 0.06);
      }

      cyberRings.forEach((ring, idx) => {
        ring.rotation.z += (idx % 2 === 0 ? 0.012 : -0.016) * (1 + (imp.pulseWave < 4 ? 1.5 : 0));
      });

      if (lanternSprites.length > 0) {
        const boost = 1 + imp.lanternBoost * 2.8;
        imp.lanternBoost *= 0.96;
        lanternSprites.forEach((item, idx) => {
          item.sprite.position.y += item.speed * boost;
          item.angle += 0.004;
          item.sprite.position.x = Math.cos(item.angle) * item.radius;
          item.sprite.position.z = Math.sin(item.angle) * item.radius - 0.4;
          const flicker = 0.72 + Math.sin(elapsed * 4.2 + idx) * 0.2;
          item.sprite.material.opacity = flicker;
          if (item.sprite.position.y > 4.2) {
            item.sprite.position.y = -3.4;
          }
        });
      }

      // Animate ambient particle layer
      const ambArr = ambPosAttr.array as Float32Array;
      if (variant === 'galaxy') {
        for (let i = 0; i < cfg.ambientCount; i++) {
          const i3 = i * 3;
          ambMeta[i3 + 1] += ambMeta[i3];
          const a = ambMeta[i3 + 1];
          const r = ambMeta[i3 + 2];
          ambArr[i3] = Math.cos(a) * r;
          ambArr[i3 + 2] = Math.sin(a) * r;
        }
        // Trigger 3D sky firework bursts periodically or on button press
        autoFwCooldown -= dt;
        if (imp.fireworkTrigger !== lastFwTrigger || (targetModeRef.current === 'sculpture' && autoFwCooldown <= 0)) {
          lastFwTrigger = imp.fireworkTrigger;
          autoFwCooldown = 3.2 + Math.random() * 2.2;
          trigger3DFirework();
        }
        if (fwLife > 0 && fwPosAttr && fwMat) {
          fwLife -= dt * 0.75;
          for (let i = 0; i < fwCount; i++) {
            const i3 = i * 3;
            fwPositions[i3] += fwVelocities[i3];
            fwPositions[i3 + 1] += fwVelocities[i3 + 1];
            fwPositions[i3 + 2] += fwVelocities[i3 + 2];
            fwVelocities[i3 + 1] -= 0.0016;
            fwVelocities[i3] *= 0.985;
            fwVelocities[i3 + 2] *= 0.985;
          }
          fwMat.opacity = Math.max(0, fwLife);
          fwPosAttr.needsUpdate = true;
        }
      } else if (variant === 'snowglobe') {
        const swirl = 0.006 + imp.shakePower * 0.065;
        imp.shakePower *= 0.972;
        for (let i = 0; i < cfg.ambientCount; i++) {
          const i3 = i * 3;
          const x = ambArr[i3];
          const z = ambArr[i3 + 2];
          const cosS = Math.cos(swirl);
          const sinS = Math.sin(swirl);
          ambArr[i3] = x * cosS - z * sinS;
          ambArr[i3 + 2] = x * sinS + z * cosS;
          ambArr[i3 + 1] -= ambMeta[i3] * (1 + imp.shakePower * 2.2) - imp.shakePower * 0.028 * Math.sin(i);
          const dx = ambArr[i3];
          const dy = ambArr[i3 + 1] - 0.25;
          const dz = ambArr[i3 + 2];
          if (dx * dx + dy * dy + dz * dz > 2.52 * 2.52 || ambArr[i3 + 1] < -2.0) {
            const ang = Math.random() * Math.PI * 2;
            const rad = Math.random() * 1.9;
            ambArr[i3] = Math.cos(ang) * rad;
            ambArr[i3 + 1] = 2.1 + Math.random() * 0.5;
            ambArr[i3 + 2] = Math.sin(ang) * rad;
          }
        }
      } else {
        const stormMul = variant === 'sakura' ? 1 + imp.petalStorm * 2.4 : 1;
        imp.petalStorm *= 0.97;
        for (let i = 0; i < cfg.ambientCount; i++) {
          const i3 = i * 3;
          const dir = variant === 'cyber' ? 1 : -1;
          ambArr[i3 + 1] += dir * ambMeta[i3] * stormMul;
          ambArr[i3] += Math.sin(elapsed * 0.9 + ambMeta[i3 + 1]) * (variant === 'sakura' ? 0.012 : 0.004);
          if (ambArr[i3 + 1] < -7) {
            ambArr[i3 + 1] = 7;
            ambArr[i3] = (Math.random() - 0.5) * 14;
          } else if (ambArr[i3 + 1] > 7) {
            ambArr[i3 + 1] = -7;
            ambArr[i3] = (Math.random() - 0.5) * 14;
          }
        }
      }
      ambPosAttr.needsUpdate = true;

      // Smooth inertial rotation
      const drag = dragRef.current;
      if (!drag.dragging) {
        drag.rotY += (targetModeRef.current === 'sculpture' ? 0.0044 : 0.0018) + drag.velocityX;
        drag.rotX += drag.velocityY;
        drag.velocityX *= 0.94;
        drag.velocityY *= 0.92;
        drag.rotX += (0.08 - drag.rotX) * 0.025;
      }

      worldGroup.rotation.y = drag.rotY;
      worldGroup.rotation.x = Math.max(-0.42, Math.min(0.42, drag.rotX));

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      raycastHitRef.current = null;
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [variant, order.holiday, order.theme, memories, cfg]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isOpened) return;
    const d = dragRef.current;
    d.dragging = true;
    d.downX = e.clientX;
    d.downY = e.clientY;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.movedDist = 0;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d.dragging) return;
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.movedDist += Math.hypot(dx, dy);
    d.rotY += dx * 0.0085;
    d.rotX = Math.max(-0.45, Math.min(0.45, d.rotX + dy * 0.004));
    d.velocityX = dx * 0.0018;
    d.velocityY = dy * 0.0008;
    if (variant === 'snowglobe' && Math.abs(dx) > 16) {
      specialImpulseRef.current.shakePower = Math.min(1.6, specialImpulseRef.current.shakePower + 0.2);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current;
    const wasTap = d.dragging && d.movedDist < 10;
    d.dragging = false;

    if (wasTap && isOpened && !cardExpanded && raycastHitRef.current) {
      const hitIdx = raycastHitRef.current(e.clientX, e.clientY);
      if (hitIdx !== null) {
        setActiveOrnamentIdx(hitIdx);
        onOrnamentTapRef.current?.();
        fireCardFlipSparkle(order.theme);
      }
    }
  };

  const handleSpecialAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (variant === 'snowglobe') {
      specialImpulseRef.current.shakePower = 1.65;
      fireCelebrationBurst('winter-pastel', { x: 0.5, y: 0.45 });
    } else if (variant === 'aurora') {
      setAuroraSchemeIdx((i) => (i + 1) % AURORA_SCHEMES.length);
      fireCardFlipSparkle('winter-pastel');
    } else if (variant === 'cyber') {
      specialImpulseRef.current.pulseWave = -3.2;
      fireCelebrationBurst('midnight-glow', { x: 0.5, y: 0.5 });
    } else if (variant === 'sakura') {
      specialImpulseRef.current.petalStorm = 1.6;
      fireCelebrationBurst('midnight-glow', { x: 0.5, y: 0.45 });
    } else if (variant === 'galaxy') {
      specialImpulseRef.current.fireworkTrigger += 1;
      fireCelebrationBurst(order.theme, { x: 0.5, y: 0.42 });
    } else if (variant === 'lantern') {
      specialImpulseRef.current.lanternBoost = 1.5;
      fireCelebrationBurst('warm-gold', { x: 0.5, y: 0.58 });
    } else {
      fireCelebrationBurst(order.theme);
    }
  };

  const handleToggleCard = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !cardExpanded;
    setCardExpanded(next);
    if (next) {
      fireCelebrationBurst(order.theme, { x: 0.5, y: 0.55 });
    }
  };

  return (
    <div
      className={`tpl-stardust-root ${cfg.bgClass} tpl-stardust-bg--${order.theme}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragRef.current.dragging = false;
      }}
    >
      <div className={`tpl-stardust-bg ${cfg.bgClass}`} />

      {/* Three.js 3D Particle + Hanging Photo Ornaments Canvas */}
      <div ref={mountRef} className="tpl-stardust-canvas" />

      {webglError && (
        <div className="tpl-webgl-fallback">
          <span>✨ 3D 粒子星海</span>
        </div>
      )}

      {/* Safe-zone framed overlay */}
      <div className="tpl-overlay-safe">
        <header className={`tpl-hero-title ${isOpened ? 'tpl-hero-title--visible' : ''}`}>
          <span className="tpl-hero-eyebrow">{order.dateStamp || '2026 · 12 · 24'}</span>
          <h1 className="tpl-hero-heading">
            <span>{order.titleTop}</span>
            <em>{order.titleBottom}</em>
          </h1>
        </header>

        <div className="tpl-center-stage">
          <article
            className={`stardust-letter-card ${
              isOpened && cardExpanded ? 'stardust-letter-card--open' : ''
            }`}
            aria-hidden={!cardExpanded}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="stardust-letter-badge">
              <span>{sculptureLabel.icon}</span>
              <span>TO {order.to}</span>
            </div>

            {order.photo?.url && (
              <div className="stardust-photo-wrap">
                <PolaroidCard photo={order.photo} visible={isOpened && cardExpanded} />
              </div>
            )}

            <p className="stardust-letter-blessing">{order.blessing}</p>
            <p className="stardust-letter-note">{order.note}</p>

            <div className="stardust-letter-footer">
              <span className="stardust-letter-from">— {order.from}</span>
              <button
                type="button"
                className="tpl-mini-action"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveOrnamentIdx(0);
                  onOrnamentTapRef.current?.();
                }}
              >
                🖼️ 看树上相册
              </button>
            </div>
          </article>
        </div>

        <footer className={`tpl-bottom-bar ${isOpened ? 'tpl-bottom-bar--visible' : ''}`}>
          {!cardExpanded && (
            <div className="stardust-caption-box">
              <p className="stardust-caption-main">{order.blessing}</p>
              <span className="stardust-drag-tip">{cfg.tipLabel}</span>
            </div>
          )}

          {!autoplayMode && (
            <div className="tpl-action-row">
              <button type="button" className="tpl-primary-pill" onClick={handleToggleCard}>
                {cardExpanded
                  ? `${sculptureLabel.icon} 聚回 3D ${sculptureLabel.name}`
                  : '💌 炸散星海 · 展开贺卡'}
              </button>
              <button type="button" className="tpl-ghost-pill" onClick={handleSpecialAction}>
                {variant === 'aurora'
                  ? `🌌 ${AURORA_SCHEMES[auroraSchemeIdx].label}`
                  : cfg.specialBtnLabel}
              </button>
              <button
                type="button"
                className="tpl-ghost-pill"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveOrnamentIdx(0);
                  onOrnamentTapRef.current?.();
                  fireCardFlipSparkle(order.theme);
                }}
                title="快速打开树上的照片挂件"
              >
                🖼️ 挂件照
              </button>
            </div>
          )}
        </footer>
      </div>

      {/* 3D Spin & Zoom Modal when clicking any hanging photo ornament on the tree */}
      <OrnamentZoomModal
        memories={memories}
        activeIndex={activeOrnamentIdx}
        to={order.to}
        from={order.from}
        onClose={() => setActiveOrnamentIdx(null)}
        onSelectIndex={(idx) => {
          setActiveOrnamentIdx(idx);
          onOrnamentTapRef.current?.();
        }}
      />
    </div>
  );
}
