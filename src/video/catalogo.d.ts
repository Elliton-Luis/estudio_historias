// Pode não existir até o primeiro render ou a abertura do Studio.
declare module '*gerado/catalogo.json' {
  const catalogo: { episodios: unknown[] };
  export default catalogo;
}
