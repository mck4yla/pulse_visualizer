export let audioContext;
export let analyser;
export let dataArray;

let source;
let sourceBuffer;

export let isPlaying = false;
export let animationActive = false;

// ⏱ timing control
let startTime = 0;
let pausedAt = 0;

// ---------------- INIT ----------------
export function initAudio() {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioContext.createAnalyser();

    analyser.fftSize = 256;
    dataArray = new Uint8Array(analyser.frequencyBinCount);
}

// ---------------- LOAD ----------------
export function loadAudio(arrayBuffer, onReady) {
    if (!audioContext) initAudio();

    audioContext.decodeAudioData(arrayBuffer, (buffer) => {
        sourceBuffer = buffer;
        onReady();
    });
}

// ---------------- PLAY / RESUME ----------------
export function playAudio() {
    if (!sourceBuffer) return;

    // prevent double play
    if (isPlaying) return;

    const offset = pausedAt || 0;

    source = audioContext.createBufferSource();
    source.buffer = sourceBuffer;

    source.connect(analyser);
    analyser.connect(audioContext.destination);

    source.start(0, offset);

    startTime = audioContext.currentTime - offset;

    isPlaying = true;
    animationActive = true;
}

// ---------------- PAUSE ----------------
export function pauseAudio() {
    if (!isPlaying) return;

    source.stop();

    // store exact playback position
    pausedAt = audioContext.currentTime - startTime;

    isPlaying = false;
    animationActive = false;
}