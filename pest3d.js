/**
 * 3D rat-and-cage animation, played in a random screen corner.
 * three.js and the rat model load only when the first play is due,
 * and never for visitors who prefer reduced motion.
 */

const RAT_URL = "models/rat.glb";
const RAT_LENGTH = 1.5;
const RAT_HEADING = Math.PI / 2;
const RUN_SECONDS = 2.2;
const DROP_START = 2.4;
const DROP_END = 2.8;
const PULL_START = 3.6;
const PULL_END = 5.4;
const PULL_DISTANCE = 4.5;
const FADE_OUT = 6;
const PLAY_SECONDS = 7;
const CORNERS = ["top-left", "top-right", "bottom-left", "bottom-right"];

const motionToggle = document.getElementById("motion-toggle");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let animationOn = localStorage.getItem("animation") !== "off";
let stagePromise = null;
let stage = null;
let playing = false;

/** Label the motion button with the action it will take. */
function updateMotionLabel() {
  motionToggle.textContent = animationOn ? "Stop animation" : "Play animation";
}

/** Build a metal cage with an open bottom, sized to fit over the rat. */
function buildCage(THREE) {
  const cage = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x7d838c, metalness: 1, roughness: 0.25 });
  const width = 1.2;
  const depth = 0.7;
  const height = 0.55;
  const barRadius = 0.01;
  const spacing = 0.08;

  const addBar = (length, x, y, z, rotation) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(barRadius, barRadius, length, 8), metal);
    bar.position.set(x, y, z);
    bar.rotation.set(...rotation);
    bar.castShadow = true;
    cage.add(bar);
  };

  for (let x = -width / 2; x <= width / 2 + 0.001; x += spacing) {
    addBar(height, x, height / 2, -depth / 2, [0, 0, 0]);
    addBar(height, x, height / 2, depth / 2, [0, 0, 0]);
    addBar(depth, x, height, 0, [Math.PI / 2, 0, 0]);
  }
  for (let z = -depth / 2 + spacing; z < depth / 2; z += spacing) {
    addBar(height, -width / 2, height / 2, z, [0, 0, 0]);
    addBar(height, width / 2, height / 2, z, [0, 0, 0]);
  }
  for (const y of [0.01, height]) {
    for (const z of [-depth / 2, depth / 2]) addBar(width, 0, y, z, [0, 0, Math.PI / 2]);
    for (const x of [-width / 2, width / 2]) addBar(depth, x, y, 0, [Math.PI / 2, 0, 0]);
  }

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.014, 8, 24, Math.PI), metal);
  handle.position.y = height;
  handle.castShadow = true;
  cage.add(handle);
  return cage;
}

/** Scale the rat to RAT_LENGTH, stand it on the ground and wrap it in a group for moving. */
function placeRat(THREE, rat) {
  rat.traverse((part) => {
    if (part.isMesh) part.castShadow = true;
  });
  const size = new THREE.Box3().setFromObject(rat).getSize(new THREE.Vector3());
  rat.scale.setScalar(RAT_LENGTH / Math.max(size.x, size.z));
  rat.rotation.y = RAT_HEADING;
  const box = new THREE.Box3().setFromObject(rat);
  const center = box.getCenter(new THREE.Vector3());
  rat.position.set(-center.x, -box.min.y, -center.z);
  const rig = new THREE.Group();
  rig.add(rat);
  return rig;
}

/** Load three.js and the rat, then build the scene. Returns the stage object. */
async function createStage() {
  const THREE = await import("three");
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const { MeshoptDecoder } = await import("three/addons/libs/meshopt_decoder.module.js");
  const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(RAT_URL);

  const canvas = document.createElement("canvas");
  canvas.className = "pest-stage";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 50);
  camera.position.set(0, 0.9, 3.3);
  camera.lookAt(0, 0.25, 0);

  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(2, 5, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x444444, 0.6));

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.35 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const rat = placeRat(THREE, gltf.scene);
  scene.add(rat);

  const mixer = new THREE.AnimationMixer(gltf.scene);
  const clip = (name) => mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, name));
  const run = clip("Mammals|run_A1");
  const idle = clip("Mammals|idle_A1");

  const cage = buildCage(THREE);
  scene.add(cage);

  const timer = new THREE.Timer();
  let elapsed = 0;
  let direction = 1;

  /** Advance the chase by one frame and draw it. */
  function frame(timestamp) {
    timer.update(timestamp);
    const delta = timer.getDelta();
    elapsed += delta;
    mixer.update(delta);

    const runDone = Math.min(elapsed / RUN_SECONDS, 1);
    const eased = 1 - (1 - runDone) ** 2;
    const pullDone = Math.min(Math.max((elapsed - PULL_START) / (PULL_END - PULL_START), 0), 1);
    rat.position.x = direction * (-3.4 + 3.4 * eased - PULL_DISTANCE * pullDone ** 2);

    if (runDone === 1 && run.isRunning() && !idle.isRunning()) {
      idle.reset().play();
      run.crossFadeTo(idle, 0.3, false);
    }

    const dropDone = Math.min(Math.max((elapsed - DROP_START) / (DROP_END - DROP_START), 0), 1);
    cage.visible = elapsed >= DROP_START;
    cage.position.set(rat.position.x, 2.6 * (1 - dropDone ** 2), 0);

    canvas.classList.toggle("visible", elapsed < FADE_OUT);
    renderer.render(scene, camera);
    if (elapsed >= PLAY_SECONDS) stop();
  }

  /** Stop playing and hide the canvas. */
  function stop() {
    playing = false;
    renderer.setAnimationLoop(null);
    canvas.classList.remove("visible");
  }

  /** Play the chase once in the given corner. */
  function play(corner) {
    playing = true;
    canvas.className = `pest-stage ${corner}`;
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();

    direction = corner.endsWith("left") ? 1 : -1;
    rat.rotation.y = direction === 1 ? 0 : Math.PI;
    elapsed = 0;
    cage.visible = false;
    mixer.stopAllAction();
    run.reset().play();
    timer.update();
    renderer.setAnimationLoop(frame);
  }

  return { play, stop };
}

/** Play the chase in a random corner, loading the scene on first use. */
async function playPestChase() {
  if (!animationOn || playing) return;
  stagePromise ??= createStage().catch((error) => {
    stagePromise = null;
    throw error;
  });
  stage = await stagePromise;
  if (!animationOn || playing) return;
  stage.play(CORNERS[Math.floor(Math.random() * CORNERS.length)]);
}

motionToggle.addEventListener("click", () => {
  animationOn = !animationOn;
  localStorage.setItem("animation", animationOn ? "on" : "off");
  if (!animationOn) stage?.stop();
  if (animationOn && !reducedMotion) playPestChase();
  updateMotionLabel();
});

updateMotionLabel();

if (!reducedMotion) {
  setTimeout(playPestChase, 3000);
  setInterval(playPestChase, 30000);
}
