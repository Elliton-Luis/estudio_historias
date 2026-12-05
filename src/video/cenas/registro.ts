import type { ComponentType } from 'react';
import type { Exemplo, PropsCena } from '../lib/params.ts';
import * as alerta from './alerta.tsx';
import * as caderno_campo from './caderno_campo.tsx';
import * as ekko_vav_camera from './ekko_vav_camera.tsx';
import * as natt_skakare_camera from './natt_skakare_camera.tsx';
import * as cama_2d from './cama_2d.tsx';
import * as rua_2d from './rua_2d.tsx';
import * as necropsia_1991 from './necropsia_1991.tsx';
import * as capsula_alma from './capsula_alma.tsx';
import * as cctv_corredor from './cctv_corredor.tsx';
import * as celular from './celular.tsx';
import * as cobra from './cobra.tsx';
import * as corredor from './corredor.tsx';
import * as estatua from './estatua.tsx';
import * as fato from './fato.tsx';
import * as anexo_001a from './anexo_001a.tsx';
import * as anexo_002a from './anexo_002a.tsx';
import * as anexo_003a from './anexo_003a.tsx';
import * as anexo_004a from './anexo_004a.tsx';
import * as anexo_005a from './anexo_005a.tsx';
import * as specimen_005 from './specimen_005.tsx';
import * as anexo_006a from './anexo_006a.tsx';
import * as anexo_008a from './anexo_008a.tsx';
import * as anexo_009a from './anexo_009a.tsx';
import * as anexo_010a from './anexo_010a.tsx';
import * as specimen_001 from './specimen_001.tsx';
import * as specimen_002 from './specimen_002.tsx';
import * as specimen_003 from './specimen_003.tsx';
import * as specimen_004 from './specimen_004.tsx';
import * as fita_corrompida from './fita_corrompida.tsx';
import * as epico_ruinas from './epico_ruinas.tsx';
import * as kit_suspense from './kit_suspense.tsx';
import * as anexo_007a from './anexo_007a.tsx';
import * as fita_gov from './fita_gov.tsx';
import * as janela from './janela.tsx';
import * as laboratorio from './laboratorio.tsx';
import * as monitor from './monitor.tsx';
import * as motor from './motor.tsx';
import * as painel from './painel.tsx';
import * as institucional from './institucional.tsx';
import * as panfleto from './panfleto.tsx';
import * as sala_escura from './sala_escura.tsx';
import * as jornal from './jornal.tsx';
import * as mapa from './mapa.tsx';
import * as paisagem from './paisagem.tsx';
import * as noite from './noite.tsx';
import * as olho_magico from './olho_magico.tsx';
import * as porta from './porta.tsx';
import * as preto from './preto.tsx';
import * as quarto from './quarto.tsx';
import * as sala from './sala.tsx';
import * as titulo from './titulo.tsx';
import * as triagem_1989 from './triagem_1989.tsx';
import * as vulto from './vulto.tsx';

// Para criar uma cena nova: crie cenas/<tipo>.tsx com `export default` e `export const exemplo`,
// e registre aqui. O nome do arquivo e o "tipo" usado nos roteiros.
type Modulo = { default: ComponentType<PropsCena>; exemplo: Exemplo };
const CENAS: Record<string, Modulo> = { titulo, corredor, porta, olho_magico, jornal, vulto, quarto, celular, preto, sala, estatua, fato, mapa, paisagem, cobra, alerta, noite, janela, laboratorio, painel, monitor, motor, institucional, panfleto, sala_escura, cctv_corredor, capsula_alma, triagem_1989, necropsia_1991, cama_2d, rua_2d, caderno_campo, natt_skakare_camera, ekko_vav_camera, fita_gov, fita_corrompida, kit_suspense, anexo_001a, anexo_002a, anexo_003a, anexo_004a, anexo_005a, anexo_006a, anexo_007a, anexo_008a, anexo_009a, anexo_010a, epico_ruinas, specimen_001, specimen_002, specimen_003, specimen_004 };

CENAS.specimen_005 = specimen_005;

export function obterCena(tipo: string): ComponentType<PropsCena> {
  const cena = CENAS[tipo];
  if (!cena) throw new Error(`cena "${tipo}" nao registrada em src/video/cenas/registro.ts`);
  return cena.default;
}

export const listarCenas = () => Object.entries(CENAS).map(([tipo, m]) => ({ tipo, exemplo: m.exemplo }));
