// Typing sounds played from bundled audio files in /public/sounds/.
// Swap the files (key1.wav, key2.wav, key3.wav) to change the sounds.

const KEY_FILES = ["/sounds/key1.wav", "/sounds/key2.wav", "/sounds/key3.wav"];

let enabled = (typeof localStorage !== "undefined" && localStorage.getItem("astra:typingSound") !== "off");

const keyAudios = KEY_FILES.map((src) => {
  const a = new Audio(src);
  a.preload = "auto";
  return a;
});

function variantFor(code) {
  let h = 0;
  for (let i = 0; i < code.length; i++) h = (h * 31 + code.charCodeAt(i)) | 0;
  return Math.abs(h) % keyAudios.length;
}

function playAudio(audio, rate = 1) {
  if (!enabled || !audio) return;
  try {
    const clone = audio.cloneNode();
    clone.volume = 0.02;
    clone.playbackRate = rate;
    const p = clone.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
    clone.addEventListener("ended", () => {
      clone.src = "";
    });
  } catch {
    // ignore playback errors (e.g. file not found)
  }
}

function canDelete(target) {
  if (!target) return false;
  const start = target.selectionStart ?? 0;
  const end = target.selectionEnd ?? 0;
  if (start !== end) return true;
  return start > 0;
}

export function playTypingSound(e) {
  if (!enabled) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  const key = e.key;

  if (key === "Backspace" || key === "Delete") {
    if (canDelete(e.target)) playAudio(keyAudios[0], 0.6);
    return;
  }

  if (key === " " || key.length === 1) {
    playAudio(keyAudios[variantFor(e.code || key)]);
  }
}

export function stopTypingSound() {
  // no-op: backspace no longer repeats
}

export function setTypingSoundEnabled(on) {
  enabled = !!on;
}

if (typeof window !== "undefined") {
  // keep hook points for callers; nothing to clean up
}
