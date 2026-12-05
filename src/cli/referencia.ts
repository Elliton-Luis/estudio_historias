// Referencia compacta de tudo que existe (para escrever roteiros sem ler o codigo).
// Uso: npm run referencia [-- kit|sons|cenas|biblioteca]
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { coletarEfeitosVoz, coletarEstilos, coletarPecas, coletarSons, RAIZ } from '../painel/dados.ts';

const parte = process.argv[2] ?? 'tudo';
const ver = (p: string) => parte === 'tudo' || parte === p;

if (ver('cenas'))
  for (const p of coletarPecas()) console.log(`[cena ${p.tipo}] ${p.descricao}\n  ${p.params.join('\n  ')}`);
if (parte === 'kit') {
  const p = coletarPecas().find((p) => p.tipo === 'kit_suspense')!;
  console.log(`[cena ${p.tipo}] ${p.descricao}\n  ${p.params.join('\n  ')}`);
  console.log('\n== corredor kit_suspense | corte 6s | local=corredor sprite=olhos aparece_em=3 luz_em=2 falha_pitch_em=1 salto_para=4 sons_auto=true | geral 0, perto 3.3');
}
if (ver('estilos')) console.log('\n[estilos] ' + coletarEstilos().map((e) => `${e.nome} (3D ${e.modo3d}, ${e.musica})`).join('; '));
if (ver('efeitos')) console.log('\n[efeitos de voz] ' + coletarEfeitosVoz().map((e) => e.nome).join(', '));
if (ver('sons')) console.log('\n[sons sintetizados] ' + coletarSons().filter((s) => s.sintetizado).map((s) => s.nome).join(', '));
if (parte !== 'kit') console.log('\n[musica procedural] generos: tensa, misterio, epica, melancolica, alegre');
const indice = path.join(RAIZ, 'assets/biblioteca/indice.json');
if (ver('biblioteca') && existsSync(indice)) {
  const itens: { id: string; tipo: string; categoria: string; duracao: number }[] = JSON.parse(readFileSync(indice, 'utf-8'));
  const grupos = new Map<string, string[]>();
  for (const i of itens) {
    const k = `${i.tipo === "som" ? "sons" : "musicas"}/${i.categoria}`;
    grupos.set(k, [...(grupos.get(k) ?? []), `${i.id.split('/').pop()}(${Math.round(i.duracao)}s)`]);
  }
  console.log(`\n[biblioteca] ${itens.length} itens. Uso: ~ <categoria>/<nome> | musica: arquivo=<clima>/<nome>`);
  for (const [k, v] of [...grupos].sort()) console.log(`${k}: ${parte === 'biblioteca' ? v.join(', ') : `${v.length} itens, ex.: ${v.slice(0, 4).join(', ')}`}`);
}
