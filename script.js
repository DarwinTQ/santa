const $ = s => document.querySelector(s);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const espera = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Sonido ---------- */
let audio, conSonido = true;

function tono(desde, hasta, dura, volumen, tipo = 'sine') {
  if (!conSonido) return;
  audio ??= new AudioContext();
  audio.resume();
  const t = audio.currentTime, osc = audio.createOscillator(), vol = audio.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(desde, t);
  osc.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  vol.gain.setValueAtTime(volumen, t);
  vol.gain.exponentialRampToValueAtTime(.0001, t + dura);
  osc.connect(vol).connect(audio.destination);
  osc.start(t);
  osc.stop(t + dura);
}
const campana = hz => { tono(hz, hz, 1.1, .16); tono(hz * 2.76, hz * 2.76, .35, .05); };

$('.sonido').onclick = e => {
  conSonido = !conSonido;
  e.currentTarget.setAttribute('aria-pressed', conSonido);
  e.currentTarget.textContent = `Sonido: ${conSonido ? 'sí' : 'no'}`;
};

/* ---------- Foquitos ---------- */
const NOTAS = [['do', 523.25], ['re', 587.33], ['mi', 659.25], ['fa', 698.46], ['sol', 783.99], ['la', 880], ['si', 987.77], ['do agudo', 1046.5]];
const COLORES = ['#e8383d', '#f2b632', '#fff6df', '#f3a9a0'];

const focos = NOTAS.map(([nombre, hz], i) => {
  const b = document.createElement('button');
  const x = (i + .5) / NOTAS.length;
  b.type = 'button';
  b.className = 'foco';
  b.setAttribute('aria-label', `Foco, nota ${nombre}`);
  b.style.setProperty('--y', 4 * x * (1 - x)); // misma parábola que el cable
  b.style.setProperty('--color', COLORES[i % COLORES.length]);
  b.innerHTML = `<svg viewBox="0 0 30 60"><circle class="halo" cx="15" cy="32" r="22"/><path class="vidrio" d="M9 15c-12 14-6 32 6 36 12-4 18-22 6-36z"/><path d="M9 2h12v14H9z" fill="#08332d"/></svg>`;
  b.onclick = () => tocar(i);
  $('.luces').append(b);
  return b;
});

function tocar(i) {
  campana(NOTAS[i][1]);
  focos[i].classList.remove('suena');
  focos[i].offsetWidth; // reinicia la animación si se repite la nota
  focos[i].classList.add('suena');
  clearTimeout(focos[i].apagar);
  focos[i].apagar = setTimeout(() => focos[i].classList.remove('suena'), 600);
}

// Jingle Bells: [foco, pulsos]
const MELODIA = [[2, 1], [2, 1], [2, 2], [2, 1], [2, 1], [2, 2], [2, 1], [4, 1], [0, 1.5], [1, .5], [2, 4]];
async function villancico() {
  for (const [i, pulsos] of MELODIA) { tocar(i); await espera(pulsos * 210); }
}

/* ---------- Nieve ---------- */
const lienzo = $('canvas'), pincel = lienzo.getContext('2d');
const mouse = { x: -999, y: -999, vx: 0, vy: 0 };
let copos = [], papelitos = [];

function medir() {
  const d = Math.min(devicePixelRatio, 2);
  lienzo.width = innerWidth * d;
  lienzo.height = innerHeight * d;
  pincel.scale(d, d);
  copos = Array.from({ length: Math.min(150, innerWidth / 7) }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    r: 1 + Math.random() * 3, vx: 0, vy: 0, fase: Math.random() * 6,
  }));
}

function nevar(t) {
  pincel.clearRect(0, 0, lienzo.width, lienzo.height);
  pincel.fillStyle = '#fff';
  pincel.beginPath();
  for (const c of copos) {
    if (Math.hypot(c.x - mouse.x, c.y - mouse.y) < 110) { c.vx += mouse.vx * .05; c.vy += mouse.vy * .05; }
    c.vx *= .95; c.vy *= .95;
    c.x += c.vx + Math.sin(t / 1400 + c.fase) * .4;
    c.y += c.vy + .3 + c.r * .28;
    if (c.y > innerHeight + 5) { c.y = -5; c.x = Math.random() * innerWidth; }
    if (c.x < -5) c.x = innerWidth + 5; else if (c.x > innerWidth + 5) c.x = -5;
    pincel.moveTo(c.x + c.r, c.y);
    pincel.arc(c.x, c.y, c.r, 0, 7);
  }
  pincel.fill();
  mouse.vx *= .8; mouse.vy *= .8;

  papelitos = papelitos.filter(p => p.y < innerHeight + 20);
  for (const p of papelitos) {
    p.vx *= .985; p.vy += .22; p.x += p.vx; p.y += p.vy; p.a += p.va;
    pincel.save();
    pincel.translate(p.x, p.y);
    pincel.rotate(p.a);
    pincel.scale(1, Math.cos(p.a * 2));
    pincel.fillStyle = p.color;
    pincel.fillRect(-p.l / 2, -3, p.l, 6);
    pincel.restore();
  }
  requestAnimationFrame(nevar);
}

function estallar() {
  if (quieto) return;
  const caja = $('.regalo').getBoundingClientRect();
  papelitos = Array.from({ length: 90 }, () => ({
    x: caja.x + caja.width / 2, y: caja.y + caja.height * .4,
    vx: (Math.random() - .5) * 16, vy: -5 - Math.random() * 12,
    a: Math.random() * 6, va: (Math.random() - .5) * .3, l: 6 + Math.random() * 10,
    color: COLORES[Math.floor(Math.random() * COLORES.length)],
  }));
}

if (!quieto) {
  medir();
  let ancho = innerWidth;
  // en móvil la barra del navegador cambia solo el alto: no vale la pena regenerar la nieve
  addEventListener('resize', () => { if (innerWidth !== ancho) { ancho = innerWidth; medir(); } });
  requestAnimationFrame(nevar);
}

/* ---------- Santa te mira ---------- */
addEventListener('pointermove', e => {
  mouse.vx = e.clientX - mouse.x; mouse.vy = e.clientY - mouse.y;
  if (mouse.x === -999) mouse.vx = mouse.vy = 0;
  mouse.x = e.clientX; mouse.y = e.clientY;
  const ojos = $('.ojos').getBoundingClientRect();
  const dx = e.clientX - ojos.x - ojos.width / 2, dy = e.clientY - ojos.y - ojos.height / 2;
  const n = Math.max(Math.hypot(dx, dy), 60) / 6;
  $('.pupilas').style.setProperty('--ojo-x', `${dx / n}px`);
  $('.pupilas').style.setProperty('--ojo-y', `${dy / n}px`);
});

/* ---------- El regalo ---------- */
const DIBUJOS = ['reno', 'nieve', 'arbol'];
const POSICIONES = {
  1: [{ x: 150, y: 338, giro: -4, escala: 1.12 }],
  2: [{ x: 18, y: 354, giro: -6, escala: 1.06 }, { x: 290, y: 336, giro: 5, escala: 1.06 }],
};

const dibujarSello = (dibujo, pos, i, fecha) => `
  <g class="sello" style="--x:${pos.x}px;--y:${pos.y}px;--giro:${pos.giro}deg;--escala:${pos.escala};--golpe:${1.2 + i * .3}s;animation-delay:${i * .12}s">
    <g transform="translate(5 7)" opacity=".3"><path d="M0 0h196v252H0z" fill="#12332e" mask="url(#perforado)"/></g>
    <g mask="url(#perforado)">
      <path d="M0 0h196v252H0z" fill="#fff6df"/>
      <use href="#${dibujo}"/>
      <text x="16" y="232" font-size="34">1 SELLO</text>
      <text x="180" y="218" font-size="13" text-anchor="end">NAVIDAD</text>
      <text x="180" y="232" font-size="13" text-anchor="end">${fecha.getFullYear()}</text>
      <g transform="translate(138 182) rotate(-14)"><g class="matasellos" fill="none" stroke="#12332e" stroke-width="2.5">
        <circle r="46"/><circle r="27"/>
        <path d="M-50-14q-12-7-24 0t-24 0-24 0M-52 0q-12-7-24 0t-24 0-24 0M-50 14q-12-7-24 0t-24 0-24 0"/>
        <g stroke="none"><text><textPath href="#arco" startOffset="50%">POLO NORTE</textPath></text>
        <text y="0" font-size="16">${fecha.getDate()}</text>
        <text y="14">${fecha.toLocaleDateString('es', { month: 'short' }).slice(0, 3).toUpperCase()}</text></g>
      </g></g>
    </g>
  </g>`;

let abierto = false;
async function abrir() {
  if (abierto) return;
  abierto = true;

  const cantidad = Math.random() < .5 ? 1 : 2;
  const primero = Math.floor(Math.random() * DIBUJOS.length);
  const fecha = new Date();

  document.body.classList.add('abriendo');
  for (let i = 0; i < 4; i++) { tono(2400 + i * 300, 2400, .12, .05, 'triangle'); await espera(170); }

  document.body.classList.add('abierto');
  $('#sellos').innerHTML = POSICIONES[cantidad]
    .map((pos, i) => dibujarSello(DIBUJOS[(primero + i) % DIBUJOS.length], pos, i, fecha)).join('');
  estallar();
  villancico();

  const titulo = $('h1');
  titulo.textContent = cantidad === 1 ? '¡Te tocó 1 sello!' : '¡Te tocaron 2 sellos!';
  $('.texto p').innerHTML = `Feliz Navidad.<br>Abierto el ${fecha.toLocaleDateString('es', { day: 'numeric', month: 'long' })} a las ${fecha.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}.`;
  titulo.focus({ preventScroll: true });
  $('.abrir').style.visibility = 'hidden';

  for (let i = 0; i < cantidad; i++) setTimeout(() => tono(170, 45, .18, .5), 1400 + i * 300);
}

$('.abrir').onclick = abrir;
$('.regalo').onclick = abrir;
