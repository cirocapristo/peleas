/** Efectos sintetizados: no hace falta ningún archivo de audio. */
let ctx: AudioContext | null = null;

/** Los navegadores solo dejan sonar tras una acción del usuario. */
export function activarSonido() {
  ctx ??= new AudioContext();
  void ctx.resume();
}

function tono(desde: number, hasta: number, dur: number, vol: number, tipo: OscillatorType, retraso = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + retraso;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(desde, t);
  osc.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

function ruido(dur: number, vol: number, corte: number, retraso = 0) {
  if (!ctx) return;
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = corte;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(ctx.currentTime + retraso);
}

export const sonido = {
  punetazo() { ruido(0.1, 0.5, 1800); tono(190, 60, 0.12, 0.35, 'sine'); },
  patada() { ruido(0.16, 0.6, 1100); tono(140, 40, 0.2, 0.5, 'sine'); },
  bloqueo() { ruido(0.05, 0.25, 4000); tono(520, 300, 0.08, 0.15, 'triangle'); },
  ko() { ruido(0.5, 0.7, 700); tono(220, 30, 0.7, 0.5, 'sawtooth'); },
  gancho() { tono(300, 1400, 0.16, 0.12, 'triangle'); ruido(0.12, 0.2, 5000); },
  burbuja() { tono(260, 720, 0.25, 0.18, 'sine'); },
  estalla() { tono(900, 1500, 0.06, 0.2, 'sine'); ruido(0.05, 0.2, 6000); },
  sombra() { tono(170, 60, 0.4, 0.3, 'triangle'); ruido(0.35, 0.25, 900); },
  campanazo(vol = 0.3) {
    [196, 392, 523, 830].forEach((f, i) => tono(f, f * 0.985, 1.6 - i * 0.3, vol / (i + 1), 'sine'));
    ruido(0.08, vol, 2500);
  },
  susto() { tono(700, 1100, 0.12, 0.12, 'sine'); tono(1100, 500, 0.25, 0.12, 'sine', 0.12); },
  bostezo() { tono(150, 420, 0.45, 0.25, 'triangle'); tono(420, 110, 0.7, 0.25, 'triangle', 0.45); ruido(1, 0.3, 1200); },
  ronquido() { tono(70, 95, 0.6, 0.25, 'sawtooth'); tono(300, 520, 0.5, 0.05, 'sine', 0.7); },
  aplausos() { for (let i = 0; i < 45; i++) ruido(0.05, 0.12 + Math.random() * 0.12, 1800 + Math.random() * 2500, Math.random() * 2.2); },
  fuego() { ruido(0.5, 0.4, 1500); tono(180, 420, 0.35, 0.15, 'triangle'); },
  zumbido() { for (const [f, r] of [[210, 0], [236, 0.05], [188, 0.12]]) { tono(f, f * 1.25, 0.35, 0.09, 'sawtooth', r); tono(f * 1.25, f * 0.9, 0.35, 0.09, 'sawtooth', r + 0.35); } },
  picotazo() { tono(1300, 700, 0.06, 0.12, 'square'); },
  trago() { for (let i = 0; i < 3; i++) tono(180 + i * 60, 340 + i * 80, 0.12, 0.3, 'sine', i * 0.14); tono(70, 190, 0.6, 0.35, 'triangle', 0.4); },
  eructo() { tono(130, 60, 0.55, 0.3, 'sawtooth'); tono(95, 45, 0.55, 0.25, 'square', 0.03); ruido(0.4, 0.2, 500); },
  voltea() { tono(120, 900, 0.5, 0.3, 'sine'); tono(90, 700, 0.5, 0.2, 'triangle'); },
  aplasta() { tono(90, 30, 0.35, 0.7, 'triangle'); ruido(0.25, 0.7, 500); },
  traga() { tono(260, 40, 1.1, 0.4, 'sine'); ruido(1.1, 0.35, 600); },
  pausa() { tono(880, 880, 0.08, 0.2, 'square'); tono(587, 587, 0.14, 0.2, 'square', 0.1); },
  borra() { [1400, 700, 1900, 500].forEach((f, i) => tono(f, f, 0.03, 0.12, 'square', i * 0.03)); },
  cristal() { ruido(0.5, 0.6, 7000); [2100, 3100, 2600, 3900].forEach((f, i) => tono(f, f * 0.9, 0.25, 0.1, 'triangle', i * 0.05)); },
  continuar() { [523, 392, 330, 262].forEach((f, i) => tono(f, f, 0.2, 0.18, 'square', i * 0.22)); },
  apagar() { tono(1200, 40, 0.4, 0.3, 'sawtooth'); ruido(0.3, 0.3, 3000); },
  pium() { tono(1500, 300, 0.14, 0.22, 'square'); },
  lava() { ruido(0.9, 0.4, 500); [90, 130, 80].forEach((f, i) => tono(f, f * 1.6, 0.2, 0.25, 'sine', i * 0.2)); },
  quema() { ruido(0.3, 0.45, 5000); tono(500, 900, 0.15, 0.15, 'triangle'); },
  novale() { [330, 262, 196].forEach((f, i) => tono(f, f * 0.95, 0.13, 0.25, 'square', i * 0.12)); },
  jefe() { [[65, 0], [78, 0.28], [65, 0.56], [92, 0.84], [87, 1.12], [65, 1.4]].forEach(([f, r]) => { tono(f, f, 0.5, 0.26, 'sawtooth', r); tono(f * 2, f * 2, 0.5, 0.14, 'square', r); tono(f * 3, f * 2.98, 0.6, 0.09, 'sawtooth', r); }); [0, 0.56, 1.12, 1.4].forEach((r) => ruido(0.25, 0.6, 300, r)); },
  mama() { tono(520, 780, 0.25, 0.25, 'sawtooth'); tono(780, 560, 0.8, 0.25, 'sawtooth', 0.25); [0.35, 0.8, 1.25].forEach((t) => tono(70, 35, 0.2, 0.8, 'triangle', t)); },
  ganoyo() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tono(f, f, 0.12, 0.2, 'square', i * 0.11)); },
  achis() { tono(500, 900, 0.09, 0.15, 'sine'); ruido(0.22, 0.5, 3500, 0.09); },
  canica() { tono(2400, 1900, 0.05, 0.16, 'sine'); },
  volado() { [1800, 2300, 1900, 2400, 2000, 2600].forEach((f, i) => tono(f, f, 0.07, 0.09, 'triangle', i * 0.1)); },
  cara() { [784, 988, 1319].forEach((f, i) => tono(f, f, 0.14, 0.18, 'triangle', i * 0.08)); },
  palomas() { [0, 0.1, 0.2, 0.3, 0.4].forEach((t) => ruido(0.06, 0.25, 1800, t)); tono(420, 340, 0.2, 0.12, 'sine'); },
  piano() { [65, 98, 139, 185, 277, 370, 554].forEach((f, i) => tono(f, f * 0.98, 1.1, 0.13, 'triangle', i * 0.012)); ruido(0.3, 0.6, 600); },
  maceta() { ruido(0.2, 0.5, 4500); tono(300, 90, 0.15, 0.3, 'triangle'); },
  rayo() { ruido(0.7, 0.8, 1500); tono(120, 30, 0.6, 0.5, 'sawtooth'); },
  resbala() { tono(400, 1500, 0.25, 0.2, 'sine'); },
  meteorito() { ruido(1.1, 0.9, 350); tono(80, 22, 1, 0.8, 'triangle'); },
  miau() { tono(520, 900, 0.18, 0.2, 'sawtooth'); tono(900, 480, 0.4, 0.2, 'sawtooth', 0.17); },
  nota() { ruido(0.05, 0.25, 4200); tono(900, 1100, 0.05, 0.1, 'triangle', 0.03); },
  rasga() { ruido(0.12, 0.45, 5200); ruido(0.08, 0.3, 3200, 0.07); },
  vence() { tono(220, 90, 0.3, 0.35, 'sawtooth'); ruido(0.1, 0.4, 900); },
  despertador() { for (let i = 0; i < 12; i++) tono(i % 2 ? 1750 : 2100, i % 2 ? 1750 : 2100, 0.05, 0.16, 'square', i * 0.055); },
  tictac() { tono(1900, 1500, 0.03, 0.14, 'square'); },
  flash() { ruido(0.05, 0.5, 6000); tono(3200, 1200, 0.12, 0.14, 'triangle', 0.03); },
  carrete() { for (let i = 0; i < 8; i++) ruido(0.03, 0.3, 3000, i * 0.06); tono(500, 1600, 0.5, 0.1, 'triangle'); },
  hilo() { [660, 830, 990].forEach((f, i) => tono(f, f * 1.02, 0.18, 0.13, 'triangle', i * 0.06)); },
  mengua() { tono(1400, 250, 0.7, 0.25, 'sine'); tono(1420, 260, 0.7, 0.15, 'square', 0.05); },
  iman() { tono(90, 260, 0.55, 0.3, 'sawtooth'); [0.1, 0.25, 0.4].forEach((t) => ruido(0.05, 0.4, 3500, t)); },
  repele() { tono(500, 70, 0.3, 0.4, 'square'); ruido(0.15, 0.4, 1200); },
  brota() { tono(160, 620, 0.22, 0.25, 'triangle'); ruido(0.18, 0.3, 1500); },
  relincha() { tono(900, 1400, 0.12, 0.2, 'sawtooth'); [0.12, 0.2, 0.28, 0.36].forEach((t, i) => tono(1300 - i * 170, 1100 - i * 170, 0.08, 0.18, 'sawtooth', t)); },
  ficha() { tono(520, 300, 0.07, 0.4, 'triangle'); ruido(0.04, 0.4, 1500); },
  sopla() { ruido(0.45, 0.5, 2600); },
  alud() { ruido(2.2, 0.7, 300); tono(60, 35, 2, 0.5, 'triangle'); },
  tropa() { for (let i = 0; i < 26; i++) ruido(0.05, 0.4, 500 + (i % 3) * 200, i * 0.09); [392, 523, 659, 784].forEach((f, i) => tono(f, f, 0.2, 0.18, 'square', i * 0.12)); },
  /** Cada mascota, con su voz. */
  mascota(voz: number) { tono(voz, voz * 1.35, 0.12, 0.2, 'triangle'); tono(voz * 1.35, voz * 0.9, 0.16, 0.18, 'triangle', 0.12); },
  toctoc() { for (const r of [0, 0.13]) { tono(190, 120, 0.07, 0.5, 'triangle', r); ruido(0.03, 0.5, 900, r); } },
  portazo() { tono(120, 45, 0.22, 0.6, 'triangle'); ruido(0.16, 0.7, 700); ruido(0.12, 0.2, 4500, 0.05); },
  llaves() { [2600, 3300, 2900].forEach((f, i) => tono(f, f * 0.95, 0.06, 0.07, 'triangle', i * 0.03)); },
  graba() { tono(880, 880, 0.07, 0.2, 'square'); ruido(0.05, 0.4, 2200, 0.09); },
  cintaLista() { tono(660, 660, 0.06, 0.15, 'square'); tono(990, 990, 0.09, 0.15, 'square', 0.08); },
  eco() { tono(300, 900, 0.22, 0.2, 'triangle'); tono(300, 900, 0.22, 0.1, 'triangle', 0.12); },
  rebobina() { for (let i = 0; i < 9; i++) tono(500 + i * 130, 900 + i * 170, 0.12, 0.09, 'sawtooth', i * 0.14); ruido(1.2, 0.25, 4200); },
  chispas() { ruido(0.35, 0.35, 6500); tono(1100, 500, 0.12, 0.1, 'square'); },
  hielo() { tono(1800, 900, 0.18, 0.12, 'triangle'); ruido(0.2, 0.25, 5500); },
  noam() { ruido(0.07, 0.35, 1600); ruido(0.07, 0.35, 1400, 0.13); tono(500, 900, 0.15, 0.12, 'sine', 0.24); },
  averia() { [900, 500, 900, 500].forEach((f, i) => tono(f, f, 0.13, 0.12, 'square', i * 0.15)); ruido(0.5, 0.3, 3000); },
  palmada() { ruido(0.06, 0.7, 3500); tono(300, 180, 0.07, 0.25, 'triangle'); },
  cuenta() { tono(660, 640, 0.14, 0.25, 'triangle'); ruido(0.04, 0.2, 2500); },
  tampon() { ruido(0.07, 0.6, 900); tono(120, 55, 0.14, 0.5, 'sine'); ruido(0.05, 0.15, 5000, 0.09); },
  rueda() { ruido(0.55, 0.35, 500); tono(80, 210, 0.5, 0.25, 'triangle'); },
  tomate() { ruido(0.12, 0.6, 700); tono(240, 70, 0.14, 0.3, 'sine'); },
  monedas() { [1500, 1900, 1700, 2300].forEach((f, i) => tono(f, f * 0.98, 0.14, 0.12, 'triangle', i * 0.07)); },
  clonc() { tono(420, 400, 0.35, 0.3, 'triangle'); tono(1130, 1090, 0.25, 0.15, 'sine'); ruido(0.05, 0.4, 3000); },
  trueno() { ruido(0.9, 0.8, 900); ruido(0.12, 0.6, 7000); tono(90, 35, 0.7, 0.5, 'sine'); },
  grito() { tono(500, 1500, 0.7, 0.25, 'sawtooth'); tono(530, 1420, 0.7, 0.2, 'square'); ruido(0.6, 0.3, 4000); },
  marea() { ruido(1.8, 0.5, 600); tono(90, 160, 1.5, 0.3, 'sine'); },
  picado() { ruido(0.3, 0.6, 500); tono(130, 40, 0.3, 0.5, 'sine'); },
  campana() { tono(880, 860, 0.5, 0.18, 'triangle'); tono(1320, 1290, 0.4, 0.08, 'sine'); },
  victoria() { [523, 659, 784, 1047].forEach((f, i) => tono(f, f, 0.25, 0.15, 'square', i * 0.12)); },
};

export type Sonido = Exclude<keyof typeof sonido, 'mascota'>;
