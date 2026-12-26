// Executor do `npm test`: testes de Node e depois de Python. Com arquivos na linha de comando, só Node.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { ambienteDoPython, exigirPython } from '../engine/ambiente/python.ts';
import { RAIZ } from '../engine/caminhos.ts';

function rodar(executavel: string, args: string[], env: NodeJS.ProcessEnv = process.env): boolean {
  const r = spawnSync(executavel, args, { cwd: RAIZ, env, stdio: ['ignore', 'inherit', 'inherit'] });
  return r.status === 0;
}

function rodarTestesDeNode(arquivos: string[]): boolean {
  return rodar(process.execPath, ['--test', '--test-force-exit', ...arquivos]);
}

function rodarTestesDePython(): boolean {
  try {
    const args = ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_*.py'];
    return rodar(exigirPython('principal'), args, ambienteDoPython());
  } catch (e) {
    console.error((e as Error).message);
    return false;
  }
}

const escolhidos = process.argv.slice(2);
if (escolhidos.length > 0) {
  process.exit(rodarTestesDeNode(escolhidos) ? 0 : 1);
}
const todos = readdirSync(path.join(RAIZ, 'tests'))
  .filter((nome) => nome.endsWith('.test.ts'))
  .map((nome) => path.join('tests', nome));
const nodeOk = rodarTestesDeNode(todos);
const pythonOk = rodarTestesDePython();
process.exit(nodeOk && pythonOk ? 0 : 1);
