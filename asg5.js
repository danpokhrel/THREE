import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';


const loadingManager = new THREE.LoadingManager();
const progressFill = document.getElementById('progress-fill');
const loadingScreen = document.getElementById('loading');
let assetsLoaded = 0;
const totalAssets = 3;

function markLoaded() {
    assetsLoaded++;
    progressFill.style.width = `${(assetsLoaded / totalAssets) * 100}%`;
    if (assetsLoaded === totalAssets) {
        setTimeout(() => loadingScreen.classList.add('hidden'), 300);
    }
}

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('canvas'), antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.5;
renderer.shadowMap.darkness = 0.8;

const scene = new THREE.Scene();
new RGBELoader(loadingManager).load('assets/sky.hdr', texture => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = texture;
    scene.environment = texture;
    markLoaded();
});

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 10000);
camera.position.set(8, 6, 8);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.update();

const ambientLight = new THREE.AmbientLight(0xffffff, 0.03);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
directionalLight.position.set(5, 10, 5);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.set(2048, 2048);
directionalLight.shadow.camera.near = 0.5;
directionalLight.shadow.camera.far = 50;
directionalLight.shadow.camera.left = -15;
directionalLight.shadow.camera.right = 15;
directionalLight.shadow.camera.top = 15;
directionalLight.shadow.bias = -0.001;
directionalLight.shadow.normalBias = 0.02;
scene.add(directionalLight);

const sphereGeo = new THREE.SphereGeometry(0.9, 32, 32);
const sphereTex = new THREE.TextureLoader(loadingManager).load('assets/BallTexture.jpg', markLoaded);
const sphereMat = new THREE.MeshStandardMaterial({ map: sphereTex, roughness: 0.4, metalness: 0.3 });
const sphere = new THREE.Mesh(sphereGeo, sphereMat);
sphere.position.set(2.5, 0.9, 0);
sphere.castShadow = true;
sphere.receiveShadow = true;
scene.add(sphere);

function createCar(bodyColor, cabinColor) {
    const group = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.6, 2.4),
        new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.5, metalness: 0.2 })
    );
    body.position.y = 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.5, 1.2),
        new THREE.MeshStandardMaterial({ color: cabinColor, roughness: 0.3, metalness: 0.1 })
    );
    cabin.position.set(0, 1.1, -0.2);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    group.add(cabin);

    const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
    for (const [wx, wy, wz] of [[0.7, 0.3, 0.7], [-0.7, 0.3, 0.7], [0.7, 0.3, -0.7], [-0.7, 0.3, -0.7]]) {
        const axle = new THREE.Group();
        axle.position.set(wx, wy, wz);
        axle.rotation.z = Math.PI / 2;
        group.add(axle);
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        axle.add(wheel);
        wheel.castShadow = true;
    }

    return group;
}

const staticCars = [
    { body: 0x457b9d, cabin: 0xf1faee, x: -6, z: 2, rot: 0.3 },
    { body: 0xf4a261, cabin: 0xffffff, x: 4, z: -3, rot: -0.8 },
    { body: 0x2a9d8f, cabin: 0xe9c46a, x: -2, z: -5, rot: 1.5 },
    { body: 0x6d4c41, cabin: 0xd4a373, x: 8, z: 4, rot: 0.1 },
    { body: 0x264653, cabin: 0xffffff, x: -9, z: -2, rot: 2.2 },
    { body: 0xe76f51, cabin: 0xf1faee, x: 3, z: 7, rot: -1.2 },
    { body: 0x8338ec, cabin: 0xffbe0b, x: -5, z: -6, rot: 0.6 },
    { body: 0x3a86ff, cabin: 0xffffff, x: 7, z: -7, rot: 2.8 },
];

for (const c of staticCars) {
    const car = createCar(c.body, c.cabin);
    car.position.set(c.x, 0, c.z);
    car.rotation.y = c.rot;
    scene.add(car);
}

const carGroup = createCar(0xe63946, 0xf1faee);

while (carGroup.children.length > 2) carGroup.remove(carGroup.children[2]);

const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16);
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
const wheels = [];
const frontPivots = [];
const wheelPositions = [
    [0.7, 0.3, 0.7, true],
    [-0.7, 0.3, 0.7, true],
    [0.7, 0.3, -0.7, false],
    [-0.7, 0.3, -0.7, false]
];
for (const [wx, wy, wz, isFront] of wheelPositions) {
    let parent = carGroup;
    if (isFront) {
        const steer = new THREE.Group();
        steer.position.set(wx, wy, wz);
        carGroup.add(steer);
        frontPivots.push(steer);
        parent = steer;
    }

    const axle = new THREE.Group();
    if (!isFront) axle.position.set(wx, wy, wz);
    axle.rotation.z = Math.PI / 2;
    parent.add(axle);

    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    axle.add(wheel);
    wheel.castShadow = true;
    wheels.push(wheel);
}

carGroup.position.set(0, 0, 0);
scene.add(carGroup);

const headlightL = new THREE.SpotLight(0xffffcc, 80, 30, Math.PI / 6, 0.5, 2);
headlightL.position.set(0.4, 0.5, 1.2);
headlightL.target.position.set(0.4, 0, 6);
headlightL.castShadow = true;
headlightL.shadow.mapSize.set(1024, 1024);
carGroup.add(headlightL);
carGroup.add(headlightL.target);

const headlightR = new THREE.SpotLight(0xffffcc, 80, 30, Math.PI / 6, 0.5, 2);
headlightR.position.set(-0.4, 0.5, 1.2);
headlightR.target.position.set(-0.4, 0, 6);
headlightR.castShadow = true;
headlightR.shadow.mapSize.set(1024, 1024);
carGroup.add(headlightR);
carGroup.add(headlightR.target);

new GLTFLoader(loadingManager).load('assets/city.glb', gltf => {
    gltf.scene.scale.setScalar(2);
    gltf.scene.position.y -= 0;
    gltf.scene.traverse(child => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
        }
    });
    scene.add(gltf.scene);
    markLoaded();
});

let carSpeed = 0;
const maxSpeed = 6;
const accel = 4;
const brakeForce = 8;
const friction = 2;
const turnRate = 2;
const keys = {};

window.addEventListener('keydown', e => keys[e.key] = true);
window.addEventListener('keyup', e => keys[e.key] = false);

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();

    sphere.position.y = 0.9 + Math.abs(Math.sin(t * 3)) * 2;

    if (keys['w'] || keys['ArrowUp']) carSpeed = Math.min(carSpeed + accel * dt, maxSpeed);
    else if (keys['s'] || keys['ArrowDown']) carSpeed = Math.max(carSpeed - brakeForce * dt, -maxSpeed * 0.3);
    else {
        if (carSpeed > 0) carSpeed = Math.max(0, carSpeed - friction * dt);
        else carSpeed = Math.min(0, carSpeed + friction * dt);
    }

    if (Math.abs(carSpeed) > 0.01) {
        const turn = turnRate * dt * (carSpeed > 0 ? 1 : -1);
        if (keys['a'] || keys['ArrowLeft']) carGroup.rotation.y += turn;
        if (keys['d'] || keys['ArrowRight']) carGroup.rotation.y -= turn;
    }

    carGroup.position.x += Math.sin(carGroup.rotation.y) * carSpeed * dt;
    carGroup.position.z += Math.cos(carGroup.rotation.y) * carSpeed * dt;

    const maxSteer = 0.4;
    let steerAngle = 0;
    if (keys['a'] || keys['ArrowLeft']) steerAngle = maxSteer;
    if (keys['d'] || keys['ArrowRight']) steerAngle = -maxSteer;

    for (const pivot of frontPivots) {
        pivot.rotation.y = steerAngle;
    }

    for (const wheel of wheels) {
        wheel.rotation.y += carSpeed * dt / 0.3;
    }

    controls.target.copy(carGroup.position);
    controls.update();
    renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
