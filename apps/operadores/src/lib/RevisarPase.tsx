import { caliMarcarAbordado, caliVerificarPase, type PaseVerificado } from '@domix/api/rpcs';
import { textoEquipaje, type Equipaje } from '@domix/core';
import { copFormatter } from '@domix/core/format';
import { sonar, useDomixFeedback } from '@domix/ui';
import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import s from './RevisarPase.module.css';
import { horaLarga } from './placa';

const MENSAJE: Record<PaseVerificado['estado'], (p: PaseVerificado) => [string, string]> = {
  listo: () => ['Puede subir', ''],
  a_bordo: () => ['Ya está a bordo', 'Este pase ya se usó.'],
  sin_pagar: (p) => [
    'Falta el abono',
    `Que pague ${copFormatter(Number(p.abono ?? 0))} desde su pase y vuelve a escanear.`,
  ],
  otro_viaje: (p) => [
    'Es de otro viaje',
    `Sale de ${p.origen ?? 'otra ciudad'}${p.hora ? ` a las ${horaLarga(p.hora)}` : ''}${p.placa ? `, placa ${p.placa}` : ''}.`,
  ],
  cancelado: () => ['Pase cancelado', 'Esta reserva ya no es válida.'],
  no_existe: () => ['No es un pase de Domix', 'Revisa el código o pide el PIN.'],
};

/** Resultado del escaneo: quién es, dónde va y cuánto cobrar. Subir es un segundo toque. */
export function RevisarPase({
  salida,
  codigo,
  otro,
  cerrar,
}: {
  salida: number;
  codigo: string;
  otro: () => void;
  cerrar: (subio: boolean) => void;
}) {
  const { toast } = useDomixFeedback();
  const [pase, setPase] = useState<PaseVerificado | null>(null);
  const [fallo, setFallo] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  useEffect(() => {
    let vivo = true;
    void caliVerificarPase(salida, codigo).then(({ data, error }) => {
      if (!vivo) return;
      if (error || !data?.estado) return setFallo(true);
      sonar(data.estado === 'listo' ? 'listo' : 'toque');
      setPase(data);
    });
    return () => {
      vivo = false;
    };
  }, [salida, codigo]);

  const subir = async () => {
    if (!pase?.codigo || subiendo) return;
    setSubiendo(true);
    const { error } = await caliMarcarAbordado({ p_codigo: pase.codigo });
    setSubiendo(false);
    if (error) return void toast('No pudimos marcarlo. Intenta de nuevo.', 'warn');
    sonar('camino');
    cerrar(true);
  };

  const [titulo, texto] = fallo
    ? ['Sin conexión', 'No pudimos revisar el pase. Intenta de nuevo o pide el PIN.']
    : pase
      ? MENSAJE[pase.estado](pase)
      : ['Revisando el pase', ''];
  const bien = pase?.estado === 'listo';
  const cosas = textoEquipaje(pase?.equipaje_detalle as Equipaje | undefined).map((x) =>
    x.replace(/^\S+ /, ''),
  );
  return (
    <div className={s.capa} role="dialog" aria-modal="true" aria-label="Resultado del pase">
      <section className={s.hoja} aria-live="polite">
        <span className={s.sello} data-bien={bien || undefined} data-espera={!pase && !fallo}>
          {pase || fallo ? bien ? <Check size={34} /> : <X size={34} /> : null}
        </span>
        <h2>{titulo}</h2>
        {pase?.pasajero ? (
          <>
            <p className={s.nombre}>{pase.pasajero}</p>
            <dl>
              <div>
                <dt>Puesto</dt>
                <dd>{pase.puesto ?? 'Sin elegir'}</dd>
              </div>
              {pase.celular ? (
                <div>
                  <dt>Celular</dt>
                  <dd>•••• {pase.celular}</dd>
                </div>
              ) : null}
              {bien ? (
                <div>
                  <dt>Cóbrale</dt>
                  <dd>{copFormatter(Number(pase.saldo ?? 0))}</dd>
                </div>
              ) : null}
            </dl>
            {cosas.length ? <p className={s.texto}>Lleva {cosas.join(', ')}</p> : null}
            {pase.nota ? <p className={s.texto}>{pase.nota}</p> : null}
          </>
        ) : null}
        {texto ? <p className={s.texto}>{texto}</p> : null}
        {bien ? (
          <button type="button" className={s.si} disabled={subiendo} onClick={() => void subir()}>
            {subiendo ? 'Guardando…' : 'Subir al carro'}
          </button>
        ) : (
          <button type="button" className={s.si} onClick={otro}>
            Escanear otro
          </button>
        )}
        <button type="button" className={s.no} onClick={() => cerrar(false)}>
          Cerrar
        </button>
      </section>
    </div>
  );
}
