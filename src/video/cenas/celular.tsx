import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { bool, CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Tela de celular em close: chamada recebida, atender, timer, revelacao do numero com glitch, ou caido no chao.',
  segundos: 6,
  params: {
    estado: 'chamando', atender_em: 2.5, hora: '03:17', nome: 'Número desconhecido', numero: 'sem identificação',
    revelar_em: 4, nome_revelado: 'Meu número', numero_revelado: '+55 11 98472-3316', legenda: 'alto',
  },
};

// params:
//   estado            "chamando" | "em_chamada" | "no_chao"
//   atender_em        s: passa de chamando para em_chamada
//   hora              relogio da barra de status
//   nome, numero      quem liga
//   revelar_em        s: troca nome/numero com glitch para nome_revelado / numero_revelado
//   timer_inicio      s ja decorridos da chamada no inicio da cena
//   rachado           tela rachada (no chao)
//   legenda           "alto" (recomendado: o celular ocupa o centro)
export default function CenaCelular({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  const atenderEm = num(params, 'atender_em', -1);
  let estado = txt(params, 'estado', 'chamando');
  if (estado === 'chamando' && atenderEm >= 0 && t >= atenderEm) estado = 'em_chamada';
  const noChao = estado === 'no_chao';

  const revelarEm = num(params, 'revelar_em', -1);
  const revelado = revelarEm >= 0 && t >= revelarEm;
  const glitch = revelarEm >= 0 && t >= revelarEm - 0.25 && t < revelarEm + 0.45 && random(`cg-${frame}`) > 0.35;
  const nome = revelado ? txt(params, 'nome_revelado', '') : txt(params, 'nome', 'Número desconhecido');
  const numero = revelado ? txt(params, 'numero_revelado', '') : txt(params, 'numero', '');

  const desdeAtender = atenderEm >= 0 ? Math.max(0, t - atenderEm) : t;
  const segs = Math.floor(num(params, 'timer_inicio', 0) + desdeAtender);
  const timer = `${String(Math.floor(segs / 60)).padStart(2, '0')}:${String(segs % 60).padStart(2, '0')}`;

  const vibrando = estado === 'chamando' && Math.floor(t * 1.4) % 2 === 0;
  const vx = vibrando ? Math.sin(frame * 2.9) * 7 : 0;
  const vr = vibrando ? Math.sin(frame * 3.7) * 0.8 : 0;
  const entrada = interpolate(frame, [0, 8], [0.94, 1], CLAMP);

  const W = 600;
  const H = 1180;
  const cx = width / 2;
  const cy = noChao ? height * 0.6 : height * 0.575;
  const corNome = revelado ? '#ff4a3d' : '#f2f2f2';

  const tela = (
    <div
      style={{
        position: 'absolute',
        inset: 18,
        borderRadius: 54,
        overflow: 'hidden',
        background: revelado ? 'linear-gradient(180deg,#2a0606 0%,#0a0303 70%)' : 'linear-gradient(180deg,#1b2a44 0%,#070a12 75%)',
        fontFamily: '"DejaVu Sans", sans-serif',
        color: '#f2f2f2',
        filter: glitch ? `hue-rotate(${random(`gh-${frame}`) * 160}deg) contrast(1.6)` : undefined,
        transform: glitch ? `translateX(${(random(`gx-${frame}`) - 0.5) * 40}px)` : undefined,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '28px 44px', fontSize: 30, opacity: 0.85 }}>
        <span>{txt(params, 'hora', '03:17')}</span>
        <span>▂▄▆ ▮▮▯</span>
      </div>
      <div style={{ textAlign: 'center', marginTop: 70, fontSize: 30, opacity: 0.7, letterSpacing: '0.05em' }}>
        {estado === 'chamando' ? 'Chamada recebida' : timer}
      </div>
      <div
        style={{
          margin: '60px auto 0',
          width: 190,
          height: 190,
          borderRadius: '50%',
          background: revelado ? '#5a1210' : '#33415c',
          display: 'grid',
          placeItems: 'center',
          fontSize: 100,
          color: 'rgba(255,255,255,0.8)',
          boxShadow: estado === 'chamando' ? `0 0 0 ${10 + (frame % 30)}px rgba(160,190,255,${0.25 - (frame % 30) / 130})` : undefined,
        }}
      >
        {revelado ? '●' : '?'}
      </div>
      <div style={{ textAlign: 'center', marginTop: 50, fontSize: 54, fontWeight: 'bold', color: corNome, padding: '0 30px' }}>{nome}</div>
      <div style={{ textAlign: 'center', marginTop: 16, fontSize: 32, opacity: 0.75 }}>{numero}</div>
      <div style={{ position: 'absolute', bottom: 110, left: 0, right: 0, display: 'flex', justifyContent: 'space-around' }}>
        {estado === 'chamando' ? (
          <>
            <Botao cor="#e0392b" icone="✕" />
            <Botao cor="#2fbf5b" icone="✆" pulso={frame} />
          </>
        ) : (
          <>
            <Botao cor="#3a3f4a" icone="🔇︎" pequeno />
            <Botao cor="#e0392b" icone="✆" />
            <Botao cor="#3a3f4a" icone="◉" pequeno />
          </>
        )}
      </div>
      {bool(params, 'rachado', false) && (
        <svg style={{ position: 'absolute', inset: 0 }} width="100%" height="100%" viewBox="0 0 564 1144">
          {[
            'M380 300 L300 420 L330 560 L250 700',
            'M300 420 L180 470 L90 440',
            'M330 560 L460 640 L540 610',
            'M250 700 L270 860 L210 1000',
            'M300 420 L350 380 L420 390',
          ].map((d, i) => (
            <path key={i} d={d} stroke="rgba(255,255,255,0.55)" strokeWidth={2.5} fill="none" />
          ))}
        </svg>
      )}
    </div>
  );

  return (
    <AbsoluteFill style={{ background: noChao ? '#050403' : 'radial-gradient(ellipse at 50% 60%, #0d1220 0%, #000 70%)' }}>
      {noChao && (
        // chao de madeira escuro em perspectiva
        <AbsoluteFill
          style={{
            background: 'repeating-linear-gradient(90deg,#1a110a 0px,#1a110a 118px,#0b0704 118px,#0b0704 122px)',
            transform: 'perspective(900px) rotateX(62deg) scale(2.2)',
            transformOrigin: '50% 70%',
            opacity: 0.85,
          }}
        />
      )}
      {/* brilho da tela no ambiente */}
      <div
        style={{
          position: 'absolute',
          left: cx - 600,
          top: cy - 700,
          width: 1200,
          height: 1400,
          background: `radial-gradient(ellipse, ${revelado ? 'rgba(255,40,30,0.18)' : 'rgba(120,160,255,0.16)'} 0%, transparent 60%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: cx - W / 2,
          top: cy - H / 2,
          width: W,
          height: H,
          borderRadius: 72,
          background: '#0a0a0a',
          boxShadow: '0 30px 80px rgba(0,0,0,0.9), inset 0 0 0 3px #2a2a2a',
          transform: noChao
            ? `perspective(1400px) rotateX(58deg) rotateZ(-14deg) scale(0.92)`
            : `translateX(${vx}px) rotate(${vr - 2}deg) scale(${entrada})`,
        }}
      >
        {tela}
      </div>
    </AbsoluteFill>
  );
}

const Botao: React.FC<{ cor: string; icone: string; pulso?: number; pequeno?: boolean }> = ({ cor, icone, pulso, pequeno }) => {
  const d = pequeno ? 100 : 130;
  const s = pulso !== undefined ? 1 + Math.sin(pulso / 5) * 0.06 : 1;
  return (
    <div
      style={{
        width: d,
        height: d,
        borderRadius: '50%',
        background: cor,
        display: 'grid',
        placeItems: 'center',
        fontSize: pequeno ? 44 : 60,
        color: '#fff',
        transform: `scale(${s})`,
      }}
    >
      {icone}
    </div>
  );
};
