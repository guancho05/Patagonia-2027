// Viento y motor suave, sintetizados en el navegador (sin archivos de terceros).
let au = null; const oyentes = [];
const crear = () => {
  const C = new AudioContext(), n = C.createBuffer(1, C.sampleRate * 4, C.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .985 + (Math.random() * 2 - 1) * .015; d[i] = b * 6 }
  const s = C.createBufferSource(); s.buffer = n; s.loop = true; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6; const g = C.createGain(); g.gain.value = .22; const lf = C.createOscillator(), lg = C.createGain(); lf.frequency.value = .09; lg.gain.value = 190; lf.connect(lg).connect(f.frequency); lf.start();
  const t = C.createGain(); t.gain.value = 0; s.connect(f).connect(g).connect(t).connect(C.destination); s.start();
  const o = C.createOscillator(), og = C.createGain(), of = C.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 46; of.type = 'lowpass'; of.frequency.value = 170; og.gain.value = 0; o.connect(of).connect(og).connect(t); o.start(); return { C, t, o, og, on: false };
};
export const sonido = {
  get on() { return !!au?.on },
  poner(si) { if (si && !au) try { au = crear() } catch { return } if (!au) return; au.on = si; au.C.resume(); au.t.gain.setTargetAtTime(si ? 1 : 0, au.C.currentTime, .25); oyentes.forEach(f => f(si)) },
  motor(v) { if (!au?.on) return; v = Math.min(1, v); au.og.gain.setTargetAtTime(.02 + v * .06, au.C.currentTime, .1); au.o.frequency.setTargetAtTime(44 + v * 46, au.C.currentTime, .15) },
  alCambiar(f) { oyentes.push(f) }
};
