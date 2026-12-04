
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// -----------------------------
// CONFIGURAÇÕES
// -----------------------------

// MODO DE TESTE
// true = duração curta para testar
// false = duração real de um ano

const TEST_MODE = false;

const TEST_DURATION_SECONDS = 15;

// TEMPO GLOBAL DO PROJETO
// Todos os visitantes compartilham as mesmas datas.

const MELT_START_DATE = new Date(
  '2027-01-01T00:00:00-03:00'
).getTime();

const MELT_END_DATE = new Date(
  '2028-01-01T00:00:00-03:00'
).getTime();
const MELT_DURATION = MELT_END_DATE - MELT_START_DATE;

// Referência inicial do modo de teste
const TEST_START_TIME = Date.now();

// Deformação global
const GLOBAL_SHRINK = 0.22;
const GLOBAL_WARP = 0.10;

// Intensidade do Bloom
const BLOOM_STRENGTH = 0.15;
const BLOOM_END_STRENGTH = 0.015;

const BLOOM_RADIUS = 0.65;
const BLOOM_THRESHOLD = 0.12;

// Materiais que receberão flickering
const flickerMaterials = [];

// -----------------------------
// CENA
// -----------------------------

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020509);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

camera.position.z = 3.5;

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 2)
);

renderer.setSize(
  window.innerWidth,
  window.innerHeight
);

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.domElement.style.position = 'fixed';
renderer.domElement.style.top = '0';
renderer.domElement.style.left = '0';
renderer.domElement.style.width = '100vw';
renderer.domElement.style.height = '100vh';
renderer.domElement.style.display = 'block';

document.body.appendChild(renderer.domElement);

// -----------------------------
// BLOOM / PÓS-PROCESSAMENTO
// -----------------------------

const composer = new EffectComposer(renderer);

composer.addPass(
  new RenderPass(scene, camera)
);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(
    window.innerWidth,
    window.innerHeight
  ),
  BLOOM_STRENGTH,
  BLOOM_RADIUS,
  BLOOM_THRESHOLD
);

composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// -----------------------------
// TIMER NA TELA
// -----------------------------

const timerElement = document.createElement('div');

timerElement.style.position = 'fixed';
timerElement.style.top = '25px';
timerElement.style.left = '50%';
timerElement.style.transform = 'translateX(-50%)';
timerElement.style.color = '#72dcff';
timerElement.style.fontFamily = 'monospace';
timerElement.style.fontSize = '22px';
timerElement.style.letterSpacing = '4px';
timerElement.style.textShadow = '0 0 12px #168bff';
timerElement.style.zIndex = '10';
timerElement.style.pointerEvents = 'none';

timerElement.textContent = '000:00:00:00';

document.body.appendChild(timerElement);

// -----------------------------
// CONTROLES
// -----------------------------

const controls = new OrbitControls(
  camera,
  renderer.domElement
);

controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enableZoom = true;
controls.minDistance = 1.5;
controls.maxDistance = 8;
controls.enableRotate = true;
controls.rotateSpeed = 0.7;
controls.enablePan = true;
controls.panSpeed = 0.7;
controls.minPolarAngle = 0.1;
controls.maxPolarAngle = Math.PI - 0.1;

// -----------------------------
// PLANETA
// -----------------------------

const earth = new THREE.Group();
scene.add(earth);

const sphereGeometry = new THREE.SphereGeometry(
  1,
  128,
  128
);

const deformTargets = [];

// Contornos 3D dos países
const countryLineMaterials = [];

// -----------------------------
// PARTÍCULAS DE DISSOLUÇÃO
// -----------------------------

const PARTICLE_COUNT = 900;
const PARTICLE_OPACITY = 0.55;

let meltParticles = null;
let meltParticlesMaterial = null;

let particleOriginalPositions = [];
let particleDrift = [];

function createMeltParticles() {

  const positions = [];

  for (let i = 0; i < PARTICLE_COUNT; i++) {

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    const radius = 1.015 + Math.random() * 0.10;

    const x = radius * Math.sin(phi) * Math.cos(theta);
    const y = radius * Math.cos(phi);
    const z = radius * Math.sin(phi) * Math.sin(theta);

    positions.push(x, y, z);

    particleOriginalPositions.push(x, y, z);

    const driftStrength = 0.15 + Math.random() * 0.55;

    particleDrift.push(
      x * driftStrength + (Math.random() - 0.5) * 0.15,
      y * driftStrength + (Math.random() - 0.5) * 0.15,
      z * driftStrength + (Math.random() - 0.5) * 0.15
    );
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );

  meltParticlesMaterial = new THREE.PointsMaterial({
    color: 0x72dcff,
    size: 0.008,
    transparent: true,
    opacity: PARTICLE_OPACITY,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true
  });

  meltParticles = new THREE.Points(
    geometry,
    meltParticlesMaterial
  );

  earth.add(meltParticles);
}

// -----------------------------
// ANIMAÇÃO DAS PARTÍCULAS
// -----------------------------

function updateMeltParticles(progress) {

  if (!meltParticles) return;

  const position = meltParticles.geometry.attributes.position;

  const fade = 1 - smoothstep(0.10, 0.90, progress);

  meltParticlesMaterial.opacity =
    PARTICLE_OPACITY * fade;

  const dispersion = smoothstep(0.05, 1.0, progress);

  for (let i = 0; i < PARTICLE_COUNT; i++) {

    const index = i * 3;

    const x = particleOriginalPositions[index];
    const y = particleOriginalPositions[index + 1];
    const z = particleOriginalPositions[index + 2];

    const dx = particleDrift[index];
    const dy = particleDrift[index + 1];
    const dz = particleDrift[index + 2];

    position.setXYZ(
      i,
      x + dx * dispersion,
      y + dy * dispersion,
      z + dz * dispersion
    );
  }

  position.needsUpdate = true;
}

// -----------------------------
// REGISTRAR MATERIAIS PARA FLICKERING
// -----------------------------

function registerFlicker(material, baseOpacity) {

  flickerMaterials.push({
    material,
    baseOpacity
  });
}

// -----------------------------
// FLICKERING
// -----------------------------

function updateFlickering(elapsed, progress) {

  const flickerIn = smoothstep(0.45, 0.75, progress);

  const flickerOut = 1.0 - smoothstep(
    0.75,
    0.95,
    progress
  );

  const flickerAmount = flickerIn * flickerOut;

  const SLOW_FREQUENCY = 2.5;
  const FAST_FREQUENCY = 17.0;

  const SLOW_INTENSITY = 0.06 * flickerAmount;
  const FAST_INTENSITY = 0.04 * flickerAmount;

  const slowWave =
    Math.sin(elapsed * SLOW_FREQUENCY) * SLOW_INTENSITY;

  const fastWave =
    Math.sin(elapsed * FAST_FREQUENCY) * FAST_INTENSITY;

  let intensity = 1.0 + slowWave + fastWave;

  const GLITCH_CHANCE = 0.035 * flickerAmount;

  if (Math.random() < GLITCH_CHANCE) {
    intensity *= 0.25;
  }

  const LIGHT_FADE = 1.0 - smoothstep(
    0.55,
    1.0,
    progress
  );

  const MINIMUM_LIGHT = 0.025;

  const lightLevel = THREE.MathUtils.lerp(
    MINIMUM_LIGHT,
    1.0,
    LIGHT_FADE
  );

  flickerMaterials.forEach(item => {

    item.material.opacity = THREE.MathUtils.clamp(
      item.baseOpacity * intensity * lightLevel,
      0,
      1
    );
  });
}

// -----------------------------
// REGISTRAR GEOMETRIAS
// -----------------------------

function registerDeformable(
  geometry,
  updateNormals = true
) {

  const position = geometry.attributes.position;

  geometry.userData.originalPositions =
    position.array.slice();

  position.setUsage(THREE.DynamicDrawUsage);

  deformTargets.push({
    geometry,
    updateNormals
  });
}

// -----------------------------
// UTILITÁRIO
// -----------------------------

function smoothstep(edge0, edge1, value) {

  const t = THREE.MathUtils.clamp(
    (value - edge0) / (edge1 - edge0),
    0,
    1
  );

  return t * t * (3 - 2 * t);
}

// -----------------------------
// CONTORNOS 3D DOS PAÍSES
// -----------------------------

function createCountryLines(geojson) {

  geojson.features.forEach(feature => {

    const geometry = feature.geometry;

    if (!geometry) return;

    let polygons = [];

    if (geometry.type === 'Polygon') {
      polygons = [geometry.coordinates];
    }

    if (geometry.type === 'MultiPolygon') {
      polygons = geometry.coordinates;
    }

    polygons.forEach(polygon => {

      polygon.forEach(ring => {

        const CHUNK_SIZE = 8;

        let chunk = [];

        function createChunk() {

          if (chunk.length < 2) return;

          const positions = [];

          chunk.forEach(coordinate => {

            const lon = coordinate[0];
            const lat = coordinate[1];

            const phi = (90 - lat) * Math.PI / 180;
            const theta = (lon + 180) * Math.PI / 180;

            const radius = 1.006;

            const x = -radius * Math.sin(phi) * Math.cos(theta);
            const y = radius * Math.cos(phi);
            const z = radius * Math.sin(phi) * Math.sin(theta);

            positions.push(x, y, z);
          });

          const lineGeometry = new THREE.BufferGeometry();

          lineGeometry.setAttribute(
            'position',
            new THREE.Float32BufferAttribute(positions, 3)
          );

          const lineMaterial = new THREE.LineBasicMaterial({
            color: 0x41d2ff,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          });

          const line = new THREE.Line(
            lineGeometry,
            lineMaterial
          );

          earth.add(line);

          registerDeformable(lineGeometry, false);

          countryLineMaterials.push({
            material: lineMaterial,
            start: 0.25 + Math.random() * 0.55
          });

          chunk = [];
        }

        ring.forEach((coordinate, index) => {

          if (index > 0) {

            const previous = ring[index - 1];

            if (
              Math.abs(coordinate[0] - previous[0]) > 180
            ) {
              createChunk();
            }
          }

          chunk.push(coordinate);

          if (chunk.length >= CHUNK_SIZE) {

            createChunk();

            chunk.push(coordinate);
          }
        });

        createChunk();
      });
    });
  });

  console.log('Contornos 3D dos países criados!');
}

// -----------------------------
// DISSOLUÇÃO DOS CONTORNOS
// -----------------------------

function updateCountryLines(progress) {

  countryLineMaterials.forEach(item => {

    const fadeDuration = 0.20;

    const fade = 1 - smoothstep(
      item.start,
      item.start + fadeDuration,
      progress
    );

    item.material.opacity = 0.9 * fade;
  });
}

// -----------------------------
// FLUXOS DE DERRETIMENTO
// -----------------------------

const drips = [

  { angle: -2.7, startY: 0.82, endY: -0.28, width: 0.075, length: 5.0, strength: 1.0, curve: 0.12 },
  { angle: -1.65, startY: 0.42, endY: -0.72, width: 0.095, length: 5.0, strength: 0.85, curve: -0.10 },
  { angle: -0.45, startY: 0.68, endY: -0.12, width: 0.065, length: 5.0, strength: 1.0, curve: 0.16 },
  { angle: 0.75, startY: 0.18, endY: -0.85, width: 0.10, length: 5.0, strength: 0.9, curve: -0.12 },
  { angle: 2.1, startY: 0.55, endY: -0.42, width: 0.075, length: 5.0, strength: 1.0, curve: 0.08 },
  { angle: -2.0, startY: -0.05, endY: -0.92, width: 0.085, length: 5.0, strength: 0.75, curve: -0.15 },
  { angle: 1.8, startY: 0.88, endY: 0.05, width: 0.06, length: 5.0, strength: 0.85, curve: 0.10 },
  { angle: 0.1, startY: 0.38, endY: -0.48, width: 0.09, length: 5.0, strength: 0.9, curve: -0.08 },
  { angle: -1.0, startY: 0.92, endY: 0.12, width: 0.055, length: 5.0, strength: 0.8, curve: 0.12 },
  { angle: 2.8, startY: 0.15, endY: -0.65, width: 0.08, length: 5.0, strength: 0.9, curve: -0.10 },

  { angle: -2.9, startY: -0.25, endY: -0.99, width: 0.09, length: 5.5, strength: 1.0, curve: 0.12 },
  { angle: -1.9, startY: -0.40, endY: -0.99, width: 0.07, length: 4.8, strength: 0.9, curve: -0.12 },
  { angle: -0.7, startY: -0.18, endY: -0.99, width: 0.11, length: 5.8, strength: 1.0, curve: 0.10 },
  { angle: 0.5, startY: -0.35, endY: -0.99, width: 0.08, length: 5.2, strength: 0.95, curve: -0.15 },
  { angle: 1.5, startY: -0.20, endY: -0.99, width: 0.075, length: 4.5, strength: 0.85, curve: 0.10 },
  { angle: 2.5, startY: -0.48, endY: -0.99, width: 0.10, length: 5.5, strength: 0.9, curve: -0.10 }
];

// -----------------------------
// DEFORMAÇÃO DIGITAL GLOBAL
// -----------------------------

function updateDeformation(progress) {

  deformTargets.forEach(target => {

    const geometry = target.geometry;
    const position = geometry.attributes.position;
    const original = geometry.userData.originalPositions;

    for (let i = 0; i < position.count; i++) {

      const index = i * 3;

      const x = original[index];
      const y = original[index + 1];
      const z = original[index + 2];

      const radius = Math.sqrt(
        x * x + y * y + z * z
      );

      const nx = x / radius;
      const ny = y / radius;
      const nz = z / radius;

      const angle = Math.atan2(nz, nx);

      const noise =
        Math.sin(nx * 11 + nz * 7) *
        Math.cos(ny * 9 + nx * 4);

      const secondaryNoise =
        Math.sin(nz * 17 + ny * 13) *
        Math.cos(nx * 12);

      const broadNoise =
        Math.sin(nx * 4.0 + ny * 3.0) *
        Math.cos(nz * 5.0 - ny * 2.0);

      let displacementY = 0;
      let displacementSide = 0;
      let localBulge = 0;

      drips.forEach(drip => {

        const centerAngle =
          drip.angle + drip.curve * (drip.startY - ny);

        const distance = Math.atan2(
          Math.sin(angle - centerAngle),
          Math.cos(angle - centerAngle)
        );

        const horizontal = Math.exp(
          -(distance * distance) /
          (drip.width * drip.width)
        );

        const fade = 0.12;

        const startMask =
          1 - smoothstep(
            drip.startY - fade,
            drip.startY,
            ny
          );

        const endMask =
          smoothstep(
            drip.endY,
            drip.endY + fade,
            ny
          );

        const verticalMask = startMask * endMask;

        const flowProgress = smoothstep(
          drip.startY,
          drip.endY,
          ny
        );

        const influence =
          horizontal *
          verticalMask *
          drip.strength;

        displacementY -=
          progress *
          influence *
          flowProgress *
          drip.length;

        displacementSide +=
          noise *
          progress *
          influence *
          0.07;

        localBulge +=
          influence *
          progress *
          0.025;
      });

      const globalDistortion =
        noise * progress * 0.055 +
        secondaryNoise * progress * 0.035 +
        broadNoise * progress * GLOBAL_WARP;

      const asymmetry =
        Math.sin(angle * 2.3 + ny * 3.1) *
        Math.cos(ny * 4.0 + nx * 2.0) *
        progress * 0.10;

      const collapse =
        Math.pow(
          Math.max(0, Math.sin(angle * 2.0 + ny * 3.0)),
          3
        ) * progress * 0.12;

      const globalShrink = progress * GLOBAL_SHRINK;

      const bottomMask = smoothstep(
        -0.20,
        -0.95,
        ny
      );

      const bottomVariation =
        0.65 + 0.35 * Math.pow(
          Math.sin(angle * 4.0 + noise * 2.0),
          2
        );

      const bottomMelt =
        progress *
        bottomMask *
        bottomVariation *
        0.75;

      displacementY -= bottomMelt;

      const newRadius =
        radius * (1 - globalShrink) +
        globalDistortion +
        asymmetry -
        collapse +
        localBulge;

      const tangentX = -nz;
      const tangentZ = nx;

      const globalX =
        Math.sin(ny * 5.0 + nz * 3.0) *
        progress * 0.07;

      const globalZ =
        Math.cos(nx * 4.0 + ny * 6.0) *
        progress * 0.07;

      const newX =
        nx * newRadius +
        tangentX * displacementSide +
        globalX;

      const newY =
        ny * newRadius +
        displacementY;

      const newZ =
        nz * newRadius +
        tangentZ * displacementSide +
        globalZ;

      position.setXYZ(i, newX, newY, newZ);
    }

    position.needsUpdate = true;

    if (target.updateNormals) {
      geometry.computeVertexNormals();
    }
  });
}

// -----------------------------
// TEXTURA GEOGRÁFICA
// -----------------------------

async function createEarth() {

  const response = await fetch(
  `${import.meta.env.BASE_URL}countries.geojson`
  );  
  
  if (!response.ok) {
    throw new Error('Erro ao carregar countries.geojson');
  }

  const geojson = await response.json();

  createCountryLines(geojson);

  const canvas = document.createElement('canvas');

  canvas.width = 2048;
  canvas.height = 1024;

  const ctx = canvas.getContext('2d');

  ctx.clearRect(
    0,
    0,
    canvas.width,
    canvas.height
  );

  function project(lon, lat) {

    return {
      x: ((lon + 180) / 360) * canvas.width,
      y: ((90 - lat) / 180) * canvas.height
    };
  }

  geojson.features.forEach(feature => {

    const geometry = feature.geometry;

    if (!geometry) return;

    let polygons = [];

    if (geometry.type === 'Polygon') {
      polygons = [geometry.coordinates];
    }

    if (geometry.type === 'MultiPolygon') {
      polygons = geometry.coordinates;
    }

    polygons.forEach(polygon => {

      polygon.forEach(ring => {

        ctx.beginPath();

        ring.forEach((coordinate, index) => {

          const point = project(
            coordinate[0],
            coordinate[1]
          );

          if (index === 0) {
            ctx.moveTo(point.x, point.y);
          } else {
            ctx.lineTo(point.x, point.y);
          }
        });

        ctx.closePath();

        ctx.fillStyle = 'rgba(30, 180, 255, 0.30)';
        ctx.fill();
      });
    });
  });

  // -----------------------------
  // SUPERFÍCIE DO PLANETA
  // -----------------------------

  const texture = new THREE.CanvasTexture(canvas);

  texture.colorSpace = THREE.SRGBColorSpace;

  texture.anisotropy =
    renderer.capabilities.getMaxAnisotropy();

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 1.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  registerFlicker(material, 1.0);

  const planet = new THREE.Mesh(
    sphereGeometry,
    material
  );

  earth.add(planet);

  registerDeformable(sphereGeometry);

  // -----------------------------
  // GRADE EXTERNA
  // -----------------------------

  const atmosphereGeometry = new THREE.SphereGeometry(
    1.008,
    128,
    128
  );

  const atmosphereMaterial = new THREE.MeshBasicMaterial({
    color: 0x168bff,
    wireframe: true,
    transparent: true,
    opacity: 0.10
  });

  registerFlicker(atmosphereMaterial, 0.10);

  const atmosphere = new THREE.Mesh(
    atmosphereGeometry,
    atmosphereMaterial
  );

  earth.add(atmosphere);

  registerDeformable(atmosphereGeometry);

  // -----------------------------
  // PONTOS LUMINOSOS
  // -----------------------------

  const positions = [];

  for (let i = 0; i < 3000; i++) {

    const lat = Math.random() * 180 - 90;
    const lon = Math.random() * 360 - 180;

    const phi = (90 - lat) * Math.PI / 180;
    const theta = (lon + 180) * Math.PI / 180;

    const radius = 1.012;

    const x = -radius * Math.sin(phi) * Math.cos(theta);
    const y = radius * Math.cos(phi);
    const z = radius * Math.sin(phi) * Math.sin(theta);

    positions.push(x, y, z);
  }

  const pointsGeometry = new THREE.BufferGeometry();

  pointsGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );

  const pointsMaterial = new THREE.PointsMaterial({
    color: 0x72dcff,
    size: 0.006,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  registerFlicker(pointsMaterial, 0.65);

  const points = new THREE.Points(
    pointsGeometry,
    pointsMaterial
  );

  earth.add(points);

  registerDeformable(pointsGeometry, false);

  // -----------------------------
  // PARTÍCULAS DE DISSOLUÇÃO
  // -----------------------------

  createMeltParticles();

  console.log('Planeta Terra carregado com sucesso!');
}

// -----------------------------
// CARREGAMENTO
// -----------------------------

createEarth().catch(error => {
  console.error('Erro ao criar o planeta:', error);
});

// -----------------------------
// ANIMAÇÃO
// -----------------------------

function animate() {

  requestAnimationFrame(animate);

  const now = Date.now();

  let elapsed;
  let remaining;
  let meltProgress;

  // -----------------------------
  // MODO DE TESTE
  // -----------------------------

  if (TEST_MODE) {

    elapsed = Math.max(
      (now - TEST_START_TIME) / 1000,
      0
    );

    remaining = Math.max(
      TEST_DURATION_SECONDS - elapsed,
      0
    );

    meltProgress = THREE.MathUtils.clamp(
      elapsed / TEST_DURATION_SECONDS,
      0,
      1
    );

  } else {

    // -----------------------------
    // TEMPO GLOBAL
    // -----------------------------

    elapsed = Math.max(
      (now - MELT_START_DATE) / 1000,
      0
    );

    remaining = Math.max(
      (MELT_END_DATE - now) / 1000,
      0
    );

    meltProgress = THREE.MathUtils.clamp(
      (now - MELT_START_DATE) / MELT_DURATION,
      0,
      1
    );
  }

  // -----------------------------
  // ATUALIZAÇÃO DO TIMER
  // -----------------------------

  const days = Math.floor(remaining / 86400);

  const hours = Math.floor(
    (remaining % 86400) / 3600
  );

  const minutes = Math.floor(
    (remaining % 3600) / 60
  );

  const seconds = Math.floor(
    remaining % 60
  );

  timerElement.textContent =
    `${String(days).padStart(3, '0')}:` +
    `${String(hours).padStart(2, '0')}:` +
    `${String(minutes).padStart(2, '0')}:` +
    `${String(seconds).padStart(2, '0')}`;

  // -----------------------------
  // DEFORMAÇÃO
  // -----------------------------

  updateDeformation(meltProgress);

  updateCountryLines(meltProgress);

  // -----------------------------
  // REDUÇÃO DO BLOOM
  // -----------------------------

  const bloomProgress = Math.pow(
    meltProgress,
    0.20
  );

  bloomPass.strength = THREE.MathUtils.lerp(
    BLOOM_STRENGTH,
    BLOOM_END_STRENGTH,
    bloomProgress
  );

  // -----------------------------
  // PARTÍCULAS
  // -----------------------------

  updateMeltParticles(meltProgress);

  // -----------------------------
  // FLICKERING
  // -----------------------------

  updateFlickering(
    elapsed,
    meltProgress
  );

  // -----------------------------
  // ROTAÇÃO AUTOMÁTICA
  // -----------------------------

  earth.rotation.y += 0.001;

  // -----------------------------
  // RENDERIZAÇÃO
  // -----------------------------

  controls.update();

  composer.render();
}

animate();

// -----------------------------
// RESPONSIVIDADE
// -----------------------------

window.addEventListener('resize', () => {

  camera.aspect =
    window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );

  composer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  bloomPass.resolution.set(
    window.innerWidth,
    window.innerHeight
  );
});
