import { Composition, Folder } from 'remotion';
import type { Timeline } from '../roteiro/tipos.ts';
import { listarCenas, obterCena } from './cenas/registro.ts';
import { Composicao } from './composicao.tsx';
import { Efeitos } from './componentes/efeitos.tsx';
import { Episodio, TrechoEpisodio } from './episodio.tsx';
// Gerado por `npm run produzir` / `npm run painel` (lista dos episodios ja processados)
import catalogo from './gerado/catalogo.json';

const FPS = 24;
const W = 1080;
const H = 1920;

const idStudio = (s: string) => s.replace(/[^a-zA-Z0-9-]/g, '-');

// Uma peca (tipo de cena) sozinha, com os params de exemplo (editaveis no painel de props do Studio)
const Peca: React.FC<{ tipo: string; params: Record<string, unknown>; duracao: number }> = ({ tipo, params, duracao }) => {
  const Cena = obterCena(tipo);
  return (
    <>
      <Cena params={params} duracao={duracao} />
      <Efeitos />
    </>
  );
};

type EntradaCatalogo = { id: string; timeline: Timeline };

export const Raiz = () => (
  <>
    <Composicao />

    <Folder name="pecas">
      {listarCenas().map(({ tipo, exemplo }) => (
        <Composition
          key={tipo}
          id={`peca-${idStudio(tipo)}`}
          component={Peca}
          defaultProps={{ tipo, params: exemplo.params, duracao: exemplo.segundos * FPS }}
          width={W}
          height={H}
          fps={FPS}
          durationInFrames={exemplo.segundos * FPS}
        />
      ))}
    </Folder>

    {(catalogo.episodios as unknown as EntradaCatalogo[]).map(({ id, timeline }) => (
      <Folder key={id} name={idStudio(id)}>
        <Composition
          id={`${idStudio(id)}-completo`}
          component={Episodio}
          defaultProps={{ timeline }}
          width={W}
          height={H}
          fps={FPS}
          durationInFrames={timeline.duracao}
        />
        {timeline.cenas.map((c, i) => (
          <Composition
            key={c.id}
            id={`${idStudio(id)}-${String(i + 1).padStart(2, '0')}-${idStudio(c.id)}`}
            component={TrechoEpisodio}
            defaultProps={{ timeline, cena: c.id }}
            width={W}
            height={H}
            fps={FPS}
            durationInFrames={c.duracao}
          />
        ))}
      </Folder>
    ))}
  </>
);
