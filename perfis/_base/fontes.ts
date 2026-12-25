import { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';

const FONTES_OFL: { familia: string; arquivo: string; peso?: string; stretch?: string }[] = [
  { familia: 'ArchivoDoc', arquivo: 'Archivo-Variable.ttf', peso: '100 900', stretch: '62% 125%' },
  { familia: 'ArchivoColagem', arquivo: 'Archivo-Variable.ttf', peso: '100 900', stretch: '62% 125%' },
  { familia: 'DMSerifDoc', arquivo: 'DMSerifDisplay-Regular.ttf', peso: '400' },
  { familia: 'DMSerifColagem', arquivo: 'DMSerifDisplay-Regular.ttf', peso: '400' },
  { familia: 'BarlowDoc', arquivo: 'BarlowCondensed-ExtraBold.ttf', peso: '800' },
  { familia: 'OswaldDoc', arquivo: 'Oswald-Variable.ttf', peso: '200 700' },
  { familia: 'CinzelDoc', arquivo: 'Cinzel-Variable.ttf', peso: '400 900' },
  { familia: 'EBGaramondDoc', arquivo: 'EBGaramond-Variable.ttf', peso: '400 800' },
  { familia: 'SpecialEliteDoc', arquivo: 'SpecialElite-Regular.ttf', peso: '400' },
  { familia: 'SpecialEliteColagem', arquivo: 'SpecialElite-Regular.ttf', peso: '400' },
  { familia: 'CourierPrimeDoc', arquivo: 'CourierPrime-Bold.ttf', peso: '700' },
  { familia: 'IBMPlexMonoDoc', arquivo: 'IBMPlexMono-Bold.ttf', peso: '700' },
  { familia: 'PlexMonoColagem', arquivo: 'IBMPlexMono-Bold.ttf', peso: '700' },
];

let promessaFontes: Promise<void> | null = null;

export function carregarFontesPerfis(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  if (!promessaFontes) {
    promessaFontes = Promise.all(
      FONTES_OFL.map(async (f) => {
        const url = staticFile(`fontes/${f.arquivo}`);
        const face = new FontFace(f.familia, `url(${url})`, {
          style: 'normal',
          weight: f.peso ?? '400',
          ...(f.stretch ? { stretch: f.stretch } : {}),
        });
        const ok = await face.load();
        document.fonts.add(ok);
      }),
    ).then(() => undefined);
  }
  return promessaFontes;
}

export function useFontesPerfis(): void {
  const [handle] = useState(() => delayRender('fontes-ofl-perfis'));
  useEffect(() => {
    carregarFontesPerfis()
      .then(() => continueRender(handle))
      .catch((err) => {
        console.error('Aviso ao carregar fontes OFL:', err);
        continueRender(handle);
      });
  }, [handle]);
}
