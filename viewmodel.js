import * as THREE from 'three';
import {GLTFLoader} from './vendor/three/loaders/GLTFLoader.js';
import {createThrowLayer} from './throw-models.js';

const canvas = document.getElementById('viewmodel');
const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true});
renderer.autoClear = false;
const renderThrows = createThrowLayer();
let visibleThrows = [];
export function showThrows(items) {
  visibleThrows = items;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, 1, .01, 20);
const light = new THREE.DirectionalLight(0xfff1df, 2.7);
light.position.set(.6, 1.3, -.2);
scene.add(light, new THREE.HemisphereLight(0xe4ecff, 0x675e54, 2.3));

const asset = await new GLTFLoader().loadAsync(new URL('./assets/pistol.glb', import.meta.url).href);
const model = asset.scene;
const anchor = model.getObjectByName('Head_Cam_014');
if (!anchor) throw new Error('Pistol camera anchor is missing');
model.traverse(node => { if (node.isSkinnedMesh) node.frustumCulled = false; });
scene.add(model);

const mixer = new THREE.AnimationMixer(model);
const clips = {idle:'Idle', fire:'Fire', tactical:'Reload_easy', empty:'Reload_full'};
const actions = Object.fromEntries(Object.entries(clips).map(([key, name]) => {
  const clip = asset.animations.find(clip => clip.name.endsWith('_' + name));
  if (!clip) throw new Error('Missing animation: ' + name);
  const action = mixer.clipAction(clip);
  if (key !== 'idle') action.setLoop(THREE.LoopOnce, 1);
  return [key, action];
}));
const position = new THREE.Vector3();
let active = actions.idle, lastFrame = 0, width = 0, height = 0, running = false;
function play(key, duration) {
  const next = actions[key];
  if (!running || !next) return;
  if (next !== active) active.fadeOut(.07);
  next.reset().setEffectiveWeight(1).setEffectiveTimeScale(
    duration ? next.getClip().duration * 1000 / duration : 1
  ).fadeIn(.04).play();
  active = next;
}
mixer.addEventListener('finished', event => {
  if (event.action === active) play('idle');
});

function render(time) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w !== width || h !== height) {
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.fov = w >= h ? 55 : 80;
    camera.updateProjectionMatrix();
  }
  mixer.update(lastFrame ? Math.min((time - lastFrame) / 1000, .05) : 0);
  lastFrame = time;
  anchor.getWorldPosition(position);
  camera.position.copy(position);
  camera.lookAt(position.x, position.y + .035, position.z + 1);
  renderer.clear();
  // Reserve the lower portion for the pistol. Incoming objects can cross the whole screen.
  renderer.setScissor(0, 0, w, Math.round(h * .46));
  renderer.setScissorTest(true);
  renderer.render(scene, camera);
  renderer.setScissorTest(false);
  renderThrows(renderer, w, h, visibleThrows);
}

export function setActive(value) {
  if (value === running) return;
  running = value;
  visibleThrows = [];
  canvas.hidden = !value;
  lastFrame = 0;
  if (value) {
    mixer.stopAllAction();
    play('idle');
  }
  renderer.setAnimationLoop(value ? render : null);
}

export {play};
