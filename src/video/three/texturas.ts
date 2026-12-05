// Texturas procedurais (canvas -> THREE.CanvasTexture), deterministicas e com cache.
// Nenhum arquivo externo: o "predio" inteiro sai daqui.
import { random } from 'remotion';
import * as THREE from 'three';

type Pincel = (ctx: CanvasRenderingContext2D, r: () => number, w: number, h: number) => void;

const cache = new Map<string, THREE.CanvasTexture>();

function textura(chave: string, w: number, h: number, desenhar: Pincel, repetir = true): THREE.CanvasTexture {
  const pronta = cache.get(chave);
  if (pronta) return pronta;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  let n = 0;
  desenhar(ctx, () => random(`${chave}-${n++}`), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  cache.set(chave, t);
  return t;
}

// Clona a textura com repeticao propria (a imagem continua compartilhada)
const cacheRepetidas = new Map<string, THREE.Texture>();
export function repetida(t: THREE.Texture, rx: number, ry: number): THREE.Texture {
  const chave = `${t.uuid}-${rx.toFixed(3)}-${ry.toFixed(3)}`;
  const pronta = cacheRepetidas.get(chave);
  if (pronta) return pronta;
  const c = t.clone();
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  cacheRepetidas.set(chave, c);
  return c;
}

function manchas(ctx: CanvasRenderingContext2D, r: () => number, w: number, h: number, qtd: number, cor: string, max: number) {
  for (let i = 0; i < qtd; i++) {
    const x = r() * w;
    const y = r() * h;
    const raio = 10 + r() * max;
    const g = ctx.createRadialGradient(x, y, 0, x, y, raio);
    g.addColorStop(0, cor.replace('A', String(0.08 + r() * 0.25)));
    g.addColorStop(1, cor.replace('A', '0'));
    ctx.fillStyle = g;
    ctx.fillRect(x - raio, y - raio, raio * 2, raio * 2);
  }
}

// Papel de parede verde-oliva com listras e losangos, manchado de umidade. Representa 2m x 2m.
export const papelParede = () =>
  textura('papel', 1024, 1024, (ctx, r, w, h) => {
    ctx.fillStyle = '#4b4a33';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = 'rgba(30,28,15,0.35)';
      ctx.fillRect(x, 0, 6, h);
      ctx.fillStyle = 'rgba(160,150,100,0.08)';
      ctx.fillRect(x + 20, 0, 24, h);
    }
    ctx.strokeStyle = 'rgba(190,175,110,0.13)';
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 96) {
      for (let x = 32; x < w; x += 128) {
        const yy = y + ((x / 128) % 2) * 48;
        ctx.beginPath();
        ctx.moveTo(x, yy - 22);
        ctx.lineTo(x + 14, yy);
        ctx.lineTo(x, yy + 22);
        ctx.lineTo(x - 14, yy);
        ctx.closePath();
        ctx.stroke();
      }
    }
    manchas(ctx, r, w, h, 60, 'rgba(20,15,5,A)', 140);
    // escorridos de umidade a partir do teto
    for (let i = 0; i < 14; i++) {
      const x = r() * w;
      const comp = 150 + r() * 600;
      const g = ctx.createLinearGradient(x, 0, x, comp);
      g.addColorStop(0, 'rgba(25,20,8,0.55)');
      g.addColorStop(1, 'rgba(25,20,8,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 4 + r() * 18, comp);
    }
    // papel descascando: rasgos claros
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = `rgba(120,110,80,${0.25 + r() * 0.2})`;
      ctx.beginPath();
      const x = r() * w;
      const y = r() * h;
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) ctx.lineTo(x + (r() - 0.3) * 80, y + (r() - 0.3) * 80);
      ctx.fill();
    }
  });

// Lambri de madeira escura na parte de baixo da parede. 2m x 1m.
export const lambri = () =>
  textura('lambri', 512, 256, (ctx, r, w, h) => {
    ctx.fillStyle = '#2a1a10';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 128) {
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 6;
      ctx.strokeRect(x + 14, 20, 100, h - 40);
      ctx.strokeStyle = 'rgba(120,80,45,0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 18, 24, 92, h - 48);
    }
    for (let i = 0; i < 220; i++) {
      ctx.strokeStyle = `rgba(${60 + r() * 40},${35 + r() * 20},15,0.25)`;
      ctx.beginPath();
      const y = r() * h;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 8, w * 0.6, y + (r() - 0.5) * 8, w, y);
      ctx.stroke();
    }
    manchas(ctx, r, w, h, 20, 'rgba(0,0,0,A)', 60);
  });

// Ladrilho hidraulico preto e creme, gasto. 8x8 pecas.
export const ladrilho = () =>
  textura('ladrilho', 1024, 1024, (ctx, r, w, h) => {
    const p = w / 8;
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const claro = (i + j) % 2 === 0;
        const v = r() * 18;
        ctx.fillStyle = claro ? `rgb(${150 + v},${138 + v},${108 + v})` : `rgb(${22 + v / 2},${20 + v / 2},${18 + v / 2})`;
        ctx.fillRect(i * p, j * p, p, p);
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 3;
        ctx.strokeRect(i * p, j * p, p, p);
        if (r() < 0.25) {
          // rachadura
          ctx.strokeStyle = 'rgba(0,0,0,0.5)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          let x = i * p + r() * p;
          let y = j * p;
          ctx.moveTo(x, y);
          for (let k = 0; k < 5; k++) ctx.lineTo((x += (r() - 0.5) * 30), (y += p / 5));
          ctx.stroke();
        }
      }
    manchas(ctx, r, w, h, 90, 'rgba(25,18,8,A)', 120);
  });

// Teto de gesso com marcas de infiltracao circulares.
export const teto = () =>
  textura('teto', 512, 512, (ctx, r, w, h) => {
    ctx.fillStyle = '#5a5546';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      const x = r() * w;
      const y = r() * h;
      for (let k = 0; k < 4; k++) {
        ctx.strokeStyle = `rgba(70,50,20,${0.3 - k * 0.06})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x, y, 30 + k * 18 + r() * 10, 25 + k * 15 + r() * 10, r() * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    manchas(ctx, r, w, h, 40, 'rgba(30,25,10,A)', 90);
  });

// Madeira de porta com veios verticais e almofadas.
export const madeiraPorta = () =>
  textura('porta', 256, 512, (ctx, r, w, h) => {
    ctx.fillStyle = '#3b2213';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      ctx.strokeStyle = `rgba(${20 + r() * 30},${10 + r() * 12},5,0.35)`;
      ctx.lineWidth = 1 + r() * 2;
      ctx.beginPath();
      const x = r() * w;
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (r() - 0.5) * 20, h * 0.3, x + (r() - 0.5) * 20, h * 0.7, x, h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 8;
    ctx.strokeRect(30, 30, w - 60, h * 0.42);
    ctx.strokeRect(30, h * 0.52, w - 60, h * 0.42);
    ctx.strokeStyle = 'rgba(140,90,50,0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, w - 72, h * 0.42 - 12);
    ctx.strokeRect(36, h * 0.52 + 6, w - 72, h * 0.42 - 12);
    manchas(ctx, r, w, h, 25, 'rgba(0,0,0,A)', 50);
  }, false);

// Placa de latao com o numero do apartamento.
export const placaNumero = (numero: string) =>
  textura(`placa-${numero}`, 256, 128, (ctx, r, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#8d7238');
    g.addColorStop(0.5, '#c8a85a');
    g.addColorStop(1, '#6b5226');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2 - 4, h / 2 - 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1306';
    ctx.font = 'bold 76px "DejaVu Serif", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numero, w / 2, h / 2 + 4);
    manchas(ctx, r, w, h, 12, 'rgba(30,40,10,A)', 30);
  }, false);

// Fuligem com transparencia (usar com transparent: true). Marca de incendio subindo a parede.
export const fuligem = (semente: string) =>
  textura(`fuligem-${semente}`, 512, 512, (ctx, r, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = w / 2 + (r() - 0.5) * w * 0.6;
      const y = h * (0.35 + r() * 0.65);
      const raio = 30 + r() * 140 * (y / h);
      const g = ctx.createRadialGradient(x, y, 0, x, y, raio);
      g.addColorStop(0, `rgba(5,3,2,${0.25 + r() * 0.35})`);
      g.addColorStop(1, 'rgba(5,3,2,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - raio, y - raio, raio * 2, raio * 2);
    }
    // linguas de fogo sobem do batente
    for (let i = 0; i < 9; i++) {
      const x = w * (0.25 + r() * 0.5);
      const g = ctx.createLinearGradient(x, h, x, h * (0.05 + r() * 0.3));
      g.addColorStop(0, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 30 - r() * 30, h);
      ctx.quadraticCurveTo(x + (r() - 0.5) * 80, h * 0.5, x + (r() - 0.5) * 40, h * 0.1);
      ctx.quadraticCurveTo(x + (r() - 0.5) * 80, h * 0.5, x + 30 + r() * 30, h);
      ctx.fill();
    }
  }, false);

// Mancha de luz suave (para luz vazando por baixo da porta / janela). Branca, tingida pelo material.
export const halo = () =>
  textura('halo', 256, 256, (ctx, _r, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, false);

// Luz de janela com caixilhos (projetada na parede pela lua).
export const janela = () =>
  textura('janela', 256, 384, (ctx, _r, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, h / 1.6);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.fillRect(w / 2 - 6, 0, 12, h);
    ctx.fillRect(0, h / 3 - 5, w, 10);
    ctx.fillRect(0, (2 * h) / 3 - 5, w, 10);
  }, false);

// Assoalho de tacos de madeira (interior do apartamento).
export const assoalho = () =>
  textura('assoalho', 512, 512, (ctx, r, w, h) => {
    const tw = w / 4;
    const th = h / 16;
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 5; i++) {
        const x = i * tw - ((j % 2) * tw) / 2;
        const v = r() * 25;
        ctx.fillStyle = `rgb(${58 + v},${36 + v / 2},${20 + v / 3})`;
        ctx.fillRect(x, j * th, tw, th);
        ctx.strokeStyle = 'rgba(0,0,0,0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, j * th, tw, th);
        for (let k = 0; k < 4; k++) {
          ctx.strokeStyle = 'rgba(20,10,4,0.25)';
          ctx.beginPath();
          const y = j * th + r() * th;
          ctx.moveTo(x, y);
          ctx.lineTo(x + tw, y + (r() - 0.5) * 4);
          ctx.stroke();
        }
      }
    manchas(ctx, r, w, h, 30, 'rgba(0,0,0,A)', 70);
  });

// Placa verde de SAIDA (emissiva).
export const placaSaida = () =>
  textura('saida', 256, 96, (ctx, _r, w, h) => {
    ctx.fillStyle = '#0c3b1c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7dffa6';
    ctx.font = 'bold 58px "DejaVu Sans Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SAÍDA', w / 2 - 18, h / 2 + 3);
    ctx.beginPath();
    ctx.moveTo(w - 46, h / 2 - 16);
    ctx.lineTo(w - 22, h / 2);
    ctx.lineTo(w - 46, h / 2 + 16);
    ctx.fill();
  }, false);

// Silhueta de uma senhora curvada, de xale e coque (preta sobre transparente).
export const silhuetaIdosa = () =>
  textura('idosa', 256, 512, (ctx, _r, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#050403';
    // cabeca e coque
    ctx.beginPath();
    ctx.ellipse(w * 0.56, h * 0.2, 30, 36, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w * 0.66, h * 0.15, 16, 0, Math.PI * 2);
    ctx.fill();
    // corpo curvado com xale
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.25);
    ctx.bezierCurveTo(w * 0.2, h * 0.3, w * 0.12, h * 0.45, w * 0.2, h * 0.62);
    ctx.lineTo(w * 0.15, h);
    ctx.lineTo(w * 0.85, h);
    ctx.lineTo(w * 0.8, h * 0.6);
    ctx.bezierCurveTo(w * 0.86, h * 0.42, w * 0.78, h * 0.28, w * 0.6, h * 0.25);
    ctx.fill();
    // mao segurando a porta
    ctx.beginPath();
    ctx.ellipse(w * 0.88, h * 0.5, 14, 22, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }, false);

// Luz da lua atravessando a persiana: faixas horizontais suaves (usar com transparent).
export const listras = () =>
  textura('listras', 128, 256, (ctx, _r, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      const g = ctx.createLinearGradient(0, y, 0, y + 20);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.9)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, w, 20);
    }
  }, false);

// Parede pintada (azul acinzentado) com manchas leves.
export const parede = () =>
  textura('parede', 512, 512, (ctx, r, w, h) => {
    ctx.fillStyle = '#5d6470';
    ctx.fillRect(0, 0, w, h);
    manchas(ctx, r, w, h, 40, 'rgba(20,22,28,A)', 120);
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = `rgba(255,255,255,${r() * 0.04})`;
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
  });

// Lencol/cobertor com xadrez discreto.
export const cobertor = () =>
  textura('cobertor', 256, 256, (ctx, r, w, h) => {
    ctx.fillStyle = '#3a4a63';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(200,210,230,0.12)';
    ctx.lineWidth = 6;
    for (let i = 0; i < w; i += 48) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    manchas(ctx, r, w, h, 25, 'rgba(0,0,0,A)', 60);
  });

// Ruido de TV fora do ar (4 variacoes; a cena alterna entre elas a cada frame)
export const chuvisco = (i: number) =>
  textura(`chuvisco-${i}`, 128, 96, (ctx, r, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let k = 0; k < w * h; k++) {
      const v = r() * 255;
      img.data[k * 4] = img.data[k * 4 + 1] = img.data[k * 4 + 2] = v;
      img.data[k * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, false);

// Visor do videocassete com a hora em verde
export const visor = (texto: string) =>
  textura(`visor-${texto}`, 256, 64, (ctx, _r, w, h) => {
    ctx.fillStyle = '#031006';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#5dff8a';
    ctx.font = 'bold 44px "DejaVu Sans Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(texto, w / 2, h / 2 + 2);
  }, false);
