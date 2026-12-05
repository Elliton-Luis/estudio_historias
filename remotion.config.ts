import { Config } from '@remotion/cli/config';

// Usado pelo `npm run studio`. O render via CLI do projeto configura isso em src/pipeline/render.ts.
Config.setVideoImageFormat('jpeg');
Config.setChromiumOpenGlRenderer('angle');
