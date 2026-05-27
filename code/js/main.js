import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160/build/three.module.js";

import {
    analyser,
    dataArray,
    animationActive,
    loadAudio,
    playAudio,
    pauseAudio,
    initAudio
} from "./audio.js";

// -------------------- SCENE --------------------
let scene, camera, renderer;
let cube, light;

// -------------------- AUDIO STATE --------------------
let bassSmooth = 0;
let midSmooth = 0;
let trebleSmooth = 0;

// -------------------- CAMERA PULSE --------------------
let baseZ = 5;
let zoomPulse = 0;

init();
animate();

// -------------------- INIT --------------------
function init() {
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );

    camera.position.z = baseZ;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    // -------------------- CUBE --------------------
    const geometry = new THREE.BoxGeometry();

    const material = new THREE.MeshStandardMaterial({
        color: "white",
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 1
    });

    cube = new THREE.Mesh(geometry, material);
    scene.add(cube);

    // -------------------- LIGHT --------------------
    light = new THREE.PointLight(0xffffff, 2, 50);
    light.position.set(3, 3, 3);
    scene.add(light);

    scene.add(new THREE.AmbientLight(0x111111));

    window.addEventListener("resize", onResize);

    setupUI();
}

// -------------------- UI --------------------
function setupUI() {
    const fileInput = document.getElementById("audioFile");
    const playBtn = document.getElementById("playBtn");
    const pauseBtn = document.getElementById("pauseBtn");

    fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();

        reader.onload = (ev) => {
            loadAudio(ev.target.result, () => {
                playBtn.disabled = false;
                pauseBtn.disabled = false;
            });
        };

        reader.readAsArrayBuffer(file);
    });

    playBtn.addEventListener("click", playAudio);
    pauseBtn.addEventListener("click", pauseAudio);

    initAudio();
}

// -------------------- RESIZE --------------------
function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// -------------------- AUDIO LOOP --------------------
function animate() {
    requestAnimationFrame(animate);

    let bass = 0, mid = 0, treble = 0;

    if (analyser && animationActive) {
        analyser.getByteFrequencyData(dataArray);

        // -------------------- FREQUENCY SPLIT --------------------
        for (let i = 0; i < 12; i++) bass += dataArray[i];
        for (let i = 12; i < 40; i++) mid += dataArray[i];
        for (let i = 40; i < dataArray.length; i++) treble += dataArray[i];

        bass = (bass / 12) / 255;
        mid = (mid / 28) / 255;
        treble = (treble / (dataArray.length - 40)) / 255;

        // -------------------- SMOOTHING --------------------
        bassSmooth = THREE.MathUtils.lerp(bassSmooth, bass, 0.2);
        midSmooth = THREE.MathUtils.lerp(midSmooth, mid, 0.15);
        trebleSmooth = THREE.MathUtils.lerp(trebleSmooth, treble, 0.15);
    }

    // -------------------- ENERGY MODEL --------------------
    const energy = (bassSmooth + midSmooth + trebleSmooth) / 3;

    // -------------------- PULSE ZOOM (camera) --------------------
    zoomPulse = THREE.MathUtils.lerp(zoomPulse, bassSmooth * 1.2, 0.15);
    camera.position.z = baseZ - zoomPulse;

    // -------------------- SCALE (bass impact) --------------------
    const scale = 1 + bassSmooth * 1.8 + energy * 0.8;
    cube.scale.set(scale, scale, scale);

    // -------------------- COLOR (mid) --------------------
    const hue = 0.6 - midSmooth * 0.5;
    cube.material.color.setHSL(hue, 0.9, 0.55);

    // -------------------- GLOW (treble + energy) --------------------
    const glow = trebleSmooth * 8 + energy * 3;
    cube.material.emissive.setHSL(hue, 1, 0.5);
    cube.material.emissiveIntensity = 1 + glow;

    // -------------------- BEAT FLASH (clear presentation moment) --------------------
    const beatFlash = bassSmooth > 0.6 ? 2.5 : 1;

    cube.material.emissiveIntensity *= beatFlash;

    // -------------------- LIGHT --------------------
    light.intensity = 1 + energy * 6;

    // -------------------- ROTATION --------------------
    cube.rotation.x += 0.005 + bassSmooth * 0.02;
    cube.rotation.y += 0.005 + midSmooth * 0.02;

    renderer.render(scene, camera);
}