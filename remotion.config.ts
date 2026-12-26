import { Config } from '@remotion/cli/config';

// Usado pelo `npm run studio`. O render do projeto configura isso em engine/render/renderizar_segmentos.ts.
Config.setVideoImageFormat('jpeg');
Config.setChromiumOpenGlRenderer('angle');
