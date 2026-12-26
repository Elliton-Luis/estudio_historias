import type { ConfigVozRoteiro, RoteiroParsed } from '../contratos.ts';
import { idiomaDoMotor, vozPadraoDoIdioma } from '../roteiro/idiomas.ts';
import type { MotorDeVoz } from '../roteiro/idiomas.ts';

const NOMES_DOS_MOTORES: Record<MotorDeVoz, string> = { kokoro: 'Kokoro', magpie: 'Magpie' };

function exigirVozPadrao(motor: MotorDeVoz, idioma: string): ConfigVozRoteiro {
  const voz = vozPadraoDoIdioma(motor, idioma);
  if (voz) return voz;
  throw new Error(
    `O ${NOMES_DOS_MOTORES[motor]} não tem voz padrão para "${idioma}". Declare "@narrador: ..." no roteiro ou use áudio externo.`,
  );
}

// Motor declarado sem nome de voz recebe a voz padrão; o que o roteiro declarou continua.
function completarVozDeclarada(declarada: ConfigVozRoteiro, idioma: string): ConfigVozRoteiro {
  if (declarada.voz) {
    return declarada.idioma ? declarada : { ...declarada, idioma: idiomaDoMotor(declarada.provedor, idioma) };
  }
  const padrao = exigirVozPadrao(declarada.provedor, idioma);
  return { ...declarada, voz: padrao.voz, idioma: declarada.idioma ?? padrao.idioma };
}

export function completarVozesDasFalas(
  roteiro: RoteiroParsed,
  motorPadrao: MotorDeVoz,
  idioma: string,
): Record<string, ConfigVozRoteiro> {
  const vozes = { ...roteiro.vozes };
  for (const { quem } of roteiro.cenas.flatMap((c) => c.falas)) {
    const declarada = vozes[quem];
    if (!declarada) vozes[quem] = exigirVozPadrao(motorPadrao, idioma);
    else vozes[quem] = completarVozDeclarada(declarada, idioma);
  }
  return vozes;
}
