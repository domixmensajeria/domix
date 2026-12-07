'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon, Button, Field, Spinner } from '../../components/ui';
import { supabase } from '../../lib/supabaseClient';
import { medir } from '../../lib/medir';
import ThemeToggle from '../../components/ThemeToggle';

/* Inscripción de conductores y repartidores, paso a paso, dentro de la app.

   Flujo (como Uber, Rappi, DiDi o Yango):
     elegir perfil → bienvenida → celular + código (SMS o correo)
       → TU INSCRIPCIÓN: tus datos · tu vehículo · tus documentos → enviar → ticket

   La cuenta se crea de una vez, con casi nada. Lo demás se completa a su ritmo y
   queda guardado: puede salir y volver, incluso desde otro celular con su ticket.
   Hasta que Domix la apruebe la cuenta no puede recibir pedidos.

   El trabajo sensible lo hace la Edge Function 'registro-conductor'. */

const TIPOS = [
  { id: 'taxi', label: 'Taxi', desc: 'Pasajeros en Buenaventura', icon: 'local_taxi', img: '/assets/svc-carro.webp' },
  { id: 'placa_blanca', label: 'Carro placa blanca', desc: 'Viajes por puesto Buenaventura ⇄ Cali', icon: 'airport_shuttle', img: '/assets/svc-hora.webp' },
  { id: 'moto', label: 'Moto · Repartidor', desc: 'Domicilios, mensajería y encomiendas', icon: 'two_wheeler', img: '/assets/svc-moto.webp' },
];

const PERFIL = {
  taxi: {
    degradado: 'linear-gradient(150deg,#f3b13c 0%,#c98a1e 50%,#8a5f10 100%)', acento: '#c98a1e', trabajo: 'carrera',
    lema: 'Tu taxi, con pasajeros todo el día',
    promesa: 'Recibes carreras cerca de ti y ves cuánto ganas antes de aceptar.',
    requisitos: ['Licencia de conducción vigente', 'Tarjeta de operación del taxi', 'SOAT y tecnomecánica al día', 'Placa amarilla de Buenaventura'],
  },
  placa_blanca: {
    degradado: 'linear-gradient(150deg,#2fbf99 0%,#0f8a6d 50%,#075441 100%)', acento: '#0f8a6d', trabajo: 'salida a Cali',
    lema: 'Llena tu carro antes de salir a Cali',
    promesa: 'Por pasajero te quedan $63.000 limpios; de ahí pagas planilla, combustible y peajes. Solo viajes Buenaventura ⇄ Cali.',
    requisitos: ['Placa blanca con habilitación intermunicipal', 'Licencia de conducción vigente', 'SOAT, tecnomecánica y póliza de responsabilidad civil', 'Vehículo de 4 puestos o más'],
  },
  moto: {
    degradado: 'linear-gradient(150deg,#4b86d6 0%,#1B4F8F 50%,#123B6B 100%)', acento: '#1B4F8F', trabajo: 'entrega',
    lema: 'Domicilios y encomiendas a tu ritmo',
    promesa: 'Aceptas los pedidos que quieras, ves la ganancia antes y cobras por cada entrega.',
    requisitos: ['Licencia de conducción vigente', 'SOAT y tecnomecánica al día', 'Cédula y una selfie', 'Celular con datos para recibir pedidos'],
  },
};

const DOCS = {
  cedula: { label: 'Cédula de ciudadanía', ayuda: 'Foto clara por el lado de la foto.', icon: 'badge' },
  licencia: { label: 'Licencia de conducción', ayuda: 'Vigente y de la categoría de tu vehículo.', icon: 'directions_car' },
  soat: { label: 'SOAT', ayuda: 'Debe estar vigente.', icon: 'health_and_safety' },
  tarjeta_propiedad: { label: 'Tarjeta de propiedad', ayuda: 'La del vehículo con el que trabajas.', icon: 'description' },
  tecnomecanica: { label: 'Revisión técnico-mecánica', ayuda: 'Vigente.', icon: 'build' },
  tarjeta_operacion: { label: 'Tarjeta de operación', ayuda: 'Tarjetón del taxi.', icon: 'local_taxi' },
  extracto_contrato: { label: 'Extracto de contrato (planilla)', ayuda: 'El de tu empresa transportadora, vigente.', icon: 'description' },
  selfie: { label: 'Selfie con tu rostro', ayuda: 'De frente, con buena luz y sin gafas.', icon: 'face', camara: 'user' },
};

const ERRORES = {
  tipo_invalido: 'Elige un tipo de servicio.',
  nombre_invalido: 'Escribe tu nombre (y apellido en tus datos).',
  celular_invalido: 'Escribe un celular colombiano de 10 dígitos (empieza por 3).',
  cedula_invalida: 'Revisa el número de cédula.',
  correo_invalido: 'Ese correo no parece válido.',
  clave_corta: 'La contraseña debe tener al menos 6 caracteres.',
  verificacion_invalida: 'No pudimos confirmar tu código. Pide uno nuevo.',
  demasiados_envios: 'Pediste demasiados códigos. Intenta de nuevo en una hora.',
  twilio_no_configurado: 'El envío de SMS aún no está disponible. Verifícate con tu correo.',
  placa_invalida: 'Revisa la placa (ejemplo: WBG123 o ABC12D).',
  telefono_registrado: 'Ese celular ya tiene una cuenta. Entra con un código SMS desde Inicio de sesión.',
  correo_registrado: 'Ese correo ya está registrado.',
  demasiadas_solicitudes: 'Hay muchas solicitudes ahora mismo. Intenta en unos minutos.',
  faltan_documentos: 'Aún faltan documentos por subir.',
  datos_incompletos: 'Aún faltan datos por completar.',
  no_encontrada: 'No encontramos esa solicitud. Revisa el ticket y el celular.',
  storage: 'No pudimos preparar la subida. Intenta de nuevo.',
  correo_requerido: 'El correo es obligatorio para inscribirte.',
  correo_no_enviado: 'No pudimos enviar el código a ese correo. Revísalo e intenta de nuevo.',
  correo_sin_confirmar: 'Primero confirma tu correo con el código que te enviamos.',
  codigo_incorrecto: 'Ese código no es correcto.',
  codigo_vencido: 'El código venció. Pide uno nuevo.',
  demasiados_intentos: 'Demasiados intentos. Pide un código nuevo.',
  inscripcion_existente: 'Ya empezaste una inscripción con este celular. Toca «Ya tengo un ticket» y continúa con tu ticket.',
  estado_invalido: 'Esta solicitud ya no se puede editar.',
};

const ESTADOS = {
  borrador: { texto: 'Incompleta', color: 'var(--on-surface-variant)', icon: 'edit_note' },
  pendiente: { texto: 'En revisión', color: 'var(--tertiary)', icon: 'schedule' },
  aprobada: { texto: 'Aprobada', color: 'var(--secondary)', icon: 'check_circle' },
  rechazada: { texto: 'Requiere cambios', color: 'var(--error)', icon: 'error' },
};

const LS = 'domix_inscripcion';

const fmtCel = (v) => {
  let d = String(v).replace(/\D/g, '');
  if (d.length > 10 && d.startsWith('57')) d = d.slice(2);
  d = d.slice(0, 10);
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 10)].filter(Boolean).join(' ');
};
const soloDigitos = (v, max = 12) => String(v).replace(/\D/g, '').slice(0, max);
const fmtPlaca = (v) => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const placaOk = (p) => /^[A-Z]{3}\d{2}[A-Z0-9]$/.test(String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));

async function invocarSms(body) {
  const { data, error } = await supabase.functions.invoke('verificar-telefono', { body });
  if (!error) return data;
  try { return await error.context.json(); } catch { return { ok: false, error: 'red' }; }
}

async function invocar(body) {
  const { data, error } = await supabase.functions.invoke('registro-conductor', { body });
  if (!error) return data;
  try { return await error.context.json(); } catch { return { ok: false, error: 'red' }; }
}

/* Las fotos de celular pesan varios MB: se reducen antes de subir. */
async function reducirImagen(file) {
  if (!file.type.startsWith('image/') || file.size < 600_000) return file;
  try {
    const bmp = await createImageBitmap(file);
    const escala = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * escala);
    c.height = Math.round(bmp.height * escala);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
    return blob ? new File([blob], 'doc.jpg', { type: 'image/jpeg' }) : file;
  } catch { return file; }
}

const guardarLocal = (v) => { try { localStorage.setItem(LS, JSON.stringify(v)); } catch { /* ignorar */ } };
const leerLocal = () => { try { return JSON.parse(localStorage.getItem(LS)); } catch { return null; } };
const borrarLocal = () => { try { localStorage.removeItem(LS); } catch { /* ignorar */ } };

/* Piezas a nivel de módulo: si se definieran dentro del componente, React las recrearía en cada tecla y el campo perdería el foco. */
function ErrorBox({ error }) {
  return error ? (
    <div role="alert" style={{ display: 'flex', gap: 9, alignItems: 'flex-start', padding: 13, borderRadius: 14, background: 'var(--error-container)', color: 'var(--on-error-container)', font: '600 12.5px/1.45 Manrope,sans-serif', marginTop: 14 }}>
      <Icon name="error" size={18} fill /> <span>{error}</span>
    </div>
  ) : null;
}

/* Pantalla de formulario: título, contenido que se desplaza y botón siempre a la vista */
function Pantalla({ ctx, titulo, sub, atras, children, accion, textoAccion = 'Continuar', iconoAccion = 'arrow_forward', desactivar }) {
  const { raiz, pie, caja, inputRef, archivoElegido, busy, error } = ctx;
  return (
    <div className="dx-reg" style={raiz}>
      <input ref={inputRef} type="file" accept="image/*,application/pdf" onChange={archivoElegido} style={{ display: 'none' }} />
      <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 30 }}><ThemeToggle compact /></div>
      <div className="sb" style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: '20px 16px 24px' }}>
        <div style={caja}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18, paddingRight: 44 }}>
            {atras && (
              <button aria-label="Volver" onClick={atras} className="dx-toque" style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                <Icon name="arrow_back" size={20} />
              </button>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 style={{ font: '800 24px/1.15 Manrope,sans-serif', letterSpacing: '-.035em', margin: 0 }}>{titulo}</h1>
              {sub && <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--on-surface-variant)', lineHeight: 1.45 }}>{sub}</p>}
            </div>
          </div>
          {children}
          <ErrorBox error={error} />
        </div>
      </div>
      {accion && (
        <div style={pie}>
          <div style={caja}>
            <Button full onClick={accion} disabled={busy || desactivar} icon={busy ? undefined : iconoAccion} style={{ opacity: busy || desactivar ? 0.55 : 1 }}>
              {busy ? 'Un momento…' : textoAccion}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RegistroConductorPage() {
  // paso: cargando | tipo | intro | cuenta | panel | datos | vehiculo | correo | docs | listo | consulta
  const [paso, setPaso] = useState('cargando');
  const [tipo, setTipo] = useState('taxi');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cuenta, setCuenta] = useState({ nombre: '', celular: '', email: '' });
  const [canal, setCanal] = useState('sms');          // sms | correo: cómo confirma que es suyo
  const [cod, setCod] = useState('');
  const [pista, setPista] = useState(null);           // modo de prueba: código fijo, sin SMS
  const [largo, setLargo] = useState(6);
  const [datos, setDatos] = useState({ apellido: '', cedula: '', email: '' });
  const [veh, setVeh] = useState({ placa: '', marca: '', modelo: '', anio: '', color: '', puestos: '4' });
  const [masVehiculo, setMasVehiculo] = useState(false);
  const [sol, setSol] = useState(null); // { ticket, celular, nombre, estado, emailConfirmado, requeridos }
  const [subidas, setSubidas] = useState({});
  const [estadoDoc, setEstadoDoc] = useState({}); // doc -> 'subiendo' | 'ok' | 'error'
  const [exigeCorreo, setExigeCorreo] = useState(false);
  const [codigoCorreo, setCodigoCorreo] = useState('');
  const [espera, setEspera] = useState(0);
  const [consulta, setConsulta] = useState({ ticket: '', celular: '' });
  const [resultado, setResultado] = useState(null);
  const inputRef = useRef(null);
  const docActivo = useRef(null);

  const info = TIPOS.find((t) => t.id === tipo) || TIPOS[0];
  const p = PERFIL[tipo] || PERFIL.taxi;
  const acento = p.acento;
  const necesitaVehiculo = true;

  useEffect(() => {
    if (espera <= 0) return;
    const id = setTimeout(() => setEspera((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [espera]);

  /* Trae todo lo guardado en el servidor y deja la pantalla lista para seguir */
  const retomar = useCallback(async (ticket, celular, conSubidas = false) => {
    const r = await invocar({ accion: 'retomar', ticket, telefono: celular, subidas: conSubidas });
    if (!r?.ok) return r;
    setTipo(r.tipo);
    setExigeCorreo(!!r.necesita_correo);
    setDatos({ apellido: r.apellido || '', cedula: r.cedula || '', email: r.email || '' });
    const v = r.vehiculo || {};
    setVeh({ placa: v.placa || '', marca: v.marca || '', modelo: v.modelo || '', anio: v.anio || '', color: v.color || '', puestos: String(v.puestos || '4') });
    if (conSubidas) setSubidas(r.subidas || {});
    setEstadoDoc(Object.fromEntries((r.subidos || []).map((d) => [d, 'ok'])));
    setSol({ ticket: r.ticket, celular, nombre: r.nombre, estado: r.estado, emailConfirmado: !!r.email_confirmado, requeridos: r.requeridos || [], notas: r.notas });
    guardarLocal({ ticket: r.ticket, celular, tipo: r.tipo });
    return r;
  }, []);

  // Al abrir: ¿hay un avance guardado? ¿llegó con un perfil elegido desde la cuenta del pasajero?
  useEffect(() => {
    let vivo = true;
    (async () => {
      let t = null;
      try { t = new URLSearchParams(window.location.search).get('tipo'); } catch { /* ignorar */ }
      const guardado = leerLocal();
      if (guardado?.ticket) {
        const r = await retomar(guardado.ticket, guardado.celular);
        if (!vivo) return;
        if (r?.ok) return setPaso(r.estado === 'borrador' || r.estado === 'rechazada' ? 'panel' : 'listo');
        borrarLocal();
      }
      if (!vivo) return;
      if (TIPOS.some((x) => x.id === t)) { setTipo(t); setPaso('intro'); } else setPaso('tipo');
    })();
    return () => { vivo = false; };
  }, [retomar]);

  // Las URLs de subida se piden solo al entrar a documentos: el panel abre sin esperarlas
  useEffect(() => {
    if (paso !== 'docs' || !sol || Object.keys(subidas).length) return;
    retomar(sol.ticket, sol.celular, true);
  }, [paso, sol, subidas, retomar]);

  /* ---------------- Cuenta: celular + código (SMS o correo), sin contraseña ---------------- */
  const celLimpio = () => cuenta.celular.replace(/\D/g, '').slice(-10);

  const enviarCodigo = async (e) => {
    e?.preventDefault();
    setError('');
    const cel = celLimpio();
    if (cuenta.nombre.trim().length < 2) return setError(ERRORES.nombre_invalido);
    if (cel.length !== 10 || !cel.startsWith('3')) return setError(ERRORES.celular_invalido);
    if (canal === 'correo' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cuenta.email.trim())) return setError(ERRORES.correo_invalido);
    setBusy(true);
    if (canal === 'sms') {
      const r = await invocarSms({ accion: 'enviar', telefono: cel });
      if (r?.omitido || r?.error === 'twilio_no_configurado') { setBusy(false); setCanal('correo'); return setError(ERRORES.twilio_no_configurado); }
      if (!r?.ok) { setBusy(false); return setError(ERRORES[r?.error] || 'No pudimos enviar el SMS. Intenta de nuevo.'); }
      setLargo(r.longitud || 6);
      setPista(r.provisional ? (r.pista || '1234') : null);
    } else {
      const r = await invocar({ accion: 'codigo_correo', email: cuenta.email.trim(), nombre: cuenta.nombre });
      if (!r?.ok) { setBusy(false); return setError(ERRORES[r?.error] || 'No pudimos enviar el correo. Intenta de nuevo.'); }
      setPista(null); setLargo(6);
    }
    setBusy(false);
    setCod('');
    setEspera(30);
    setPaso('codigo');
  };

  const verificarCodigo = async (valor = cod) => {
    const esperado = pista ? pista.length : largo;
    if (valor.length < esperado || busy) return;
    setError('');
    setBusy(true);
    const cel = celLimpio();
    const email = cuenta.email.trim().toLowerCase();
    const v = canal === 'sms'
      ? await invocarSms({ accion: 'comprobar', telefono: cel, codigo: valor, dispositivo: navigator.userAgent.slice(0, 100) })
      : await invocar({ accion: 'comprobar_correo', email, codigo: valor });
    if (!v?.ok || !v.token) { setBusy(false); setCod(''); return setError(ERRORES[v?.error] || 'Ese código no es correcto.'); }
    const r = await invocar({ accion: 'iniciar_rapido', tipo, nombre: cuenta.nombre, telefono: cel, canal, token: v.token, email: canal === 'correo' ? email : undefined });
    if (!r?.ok) { setBusy(false); return setError(ERRORES[r?.error] || 'No pudimos crear tu cuenta. Intenta de nuevo.'); }
    medir('registro_conductor_inicio', { tipo });
    const ok = await retomar(r.ticket, cel);
    setBusy(false);
    if (!ok?.ok) return setError('No pudimos abrir tu inscripción. Intenta de nuevo.');
    setPaso(ok.estado === 'borrador' || ok.estado === 'rechazada' ? 'panel' : 'listo');
  };

  /* ---------------- Guardar avance ---------------- */
  const guardar = async (payload) => {
    setError('');
    setBusy(true);
    const r = await invocar({ accion: 'actualizar', ticket: sol.ticket, telefono: sol.celular, ...payload });
    setBusy(false);
    if (!r?.ok) { setError(ERRORES[r?.error] || 'No pudimos guardar. Intenta de nuevo.'); return null; }
    return r;
  };

  const siguienteDe = (actual) => {
    const orden = ['datos', 'vehiculo', 'docs'];
    const resto = orden.slice(orden.indexOf(actual) + 1);
    return resto.find((id) => !hechoDe(id)) || 'panel';
  };

  const guardarDatos = async (e) => {
    e?.preventDefault();
    const ced = datos.cedula.replace(/\D/g, '');
    if (datos.apellido.trim().length < 2) return setError('Escribe tu apellido.');
    if (ced.length < 6) return setError(ERRORES.cedula_invalida);
    if (exigeCorreo && !datos.email.trim()) return setError(ERRORES.correo_requerido);
    if (datos.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(datos.email.trim())) return setError(ERRORES.correo_invalido);
    const r = await guardar({ datos: { apellido: datos.apellido, cedula: ced, email: datos.email } });
    if (!r) return;
    if (r.necesita_correo) { setSol((s) => ({ ...s, emailConfirmado: false })); setCodigoCorreo(''); setEspera(30); return setPaso('correo'); }
    setSol((s) => ({ ...s, datosOk: true }));
    setPaso(siguienteDe('datos'));
  };

  const guardarVehiculo = async (e) => {
    e?.preventDefault();
    if (!placaOk(veh.placa)) return setError(ERRORES.placa_invalida);
    if (!veh.marca.trim() || !veh.modelo.trim()) return setError('Escribe la marca y el modelo del vehículo.');
    const r = await guardar({ vehiculo: veh });
    if (!r) return;
    setPaso(siguienteDe('vehiculo'));
  };

  const confirmarCorreo = async (valor = codigoCorreo) => {
    if (valor.length < 6 || busy) return;
    setError('');
    setBusy(true);
    const r = await invocar({ accion: 'confirmar_correo', ticket: sol.ticket, telefono: sol.celular, codigo: valor });
    setBusy(false);
    if (!r?.ok) { setCodigoCorreo(''); return setError(ERRORES[r?.error] || 'No pudimos confirmar el correo.'); }
    setSol((s) => ({ ...s, emailConfirmado: true }));
    setPaso(siguienteDe('datos'));
  };

  const reenviarCorreo = async () => {
    setError('');
    const r = await invocar({ accion: 'reenviar_correo', ticket: sol.ticket, telefono: sol.celular });
    if (!r?.ok) return setError(ERRORES[r?.error] || 'No pudimos reenviar el código.');
    setEspera(30);
  };

  /* ---------------- Documentos ---------------- */
  const elegirArchivo = (doc) => {
    docActivo.current = doc;
    if (inputRef.current) {
      if (DOCS[doc].camara) inputRef.current.setAttribute('capture', DOCS[doc].camara);
      else inputRef.current.removeAttribute('capture');
      inputRef.current.click();
    }
  };

  const archivoElegido = async (e) => {
    const doc = docActivo.current;
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !doc) return;
    setEstadoDoc((s) => ({ ...s, [doc]: 'subiendo' }));
    try {
      const listo = await reducirImagen(file);
      const { path, token } = subidas[doc];
      const { error: err } = await supabase.storage.from('documentos').uploadToSignedUrl(path, token, listo, { contentType: listo.type || 'image/jpeg' });
      if (err) throw err;
      setEstadoDoc((s) => ({ ...s, [doc]: 'ok' }));
    } catch {
      setEstadoDoc((s) => ({ ...s, [doc]: 'error' }));
    }
  };

  /* ---------------- Qué falta ---------------- */
  const requeridos = sol?.requeridos || [];
  const docsOk = requeridos.filter((d) => estadoDoc[d] === 'ok').length;
  const correoOk = !exigeCorreo || (datos.email && sol?.emailConfirmado);
  function hechoDe(id) {
    if (id === 'datos') return datos.apellido.trim().length >= 2 && datos.cedula.replace(/\D/g, '').length >= 6 && !!correoOk;
    if (id === 'vehiculo') return placaOk(veh.placa);
    if (id === 'docs') return requeridos.length > 0 && docsOk === requeridos.length;
    return false;
  }
  const pasosPanel = [
    { id: 'datos', titulo: 'Tus datos', sub: 'Apellido, cédula y correo', icon: 'person' },
    { id: 'vehiculo', titulo: 'Tu vehículo', sub: 'Placa, marca y modelo', icon: info.icon },
    { id: 'docs', titulo: 'Tus documentos', sub: requeridos.length ? `${docsOk} de ${requeridos.length} listos` : 'Fotos con tu cámara', icon: 'photo_camera' },
  ];
  const hechos = pasosPanel.filter((x) => hechoDe(x.id)).length;
  const pendiente = pasosPanel.find((x) => !hechoDe(x.id));

  const enviar = async () => {
    setError('');
    setBusy(true);
    const r = await invocar({ accion: 'enviar', ticket: sol.ticket, telefono: sol.celular });
    setBusy(false);
    if (!r?.ok) return setError(ERRORES[r?.error] || 'No pudimos enviar tu solicitud. Intenta de nuevo.');
    setSol((s) => ({ ...s, estado: 'pendiente' }));
    medir('registro_conductor_enviado', { tipo });
    setPaso('listo');
  };

  const consultar = async (e) => {
    e?.preventDefault();
    setError('');
    setBusy(true);
    const r = await invocar({ accion: 'estado', ticket: consulta.ticket, telefono: consulta.celular });
    setBusy(false);
    if (!r?.ok) return setError(ERRORES[r?.error] || 'No pudimos consultar. Intenta de nuevo.');
    setResultado(r);
  };

  const continuarInscripcion = async () => {
    setBusy(true);
    const r = await retomar(consulta.ticket.toUpperCase().trim(), consulta.celular);
    setBusy(false);
    if (!r?.ok) return setError(ERRORES[r?.error] || 'No pudimos abrir tu inscripción.');
    setPaso(r.estado === 'borrador' || r.estado === 'rechazada' ? 'panel' : 'listo');
  };

  const empezarDeNuevo = () => { borrarLocal(); setSol(null); setDatos({ apellido: '', cedula: '', email: '' }); setVeh({ placa: '', marca: '', modelo: '', anio: '', color: '', puestos: '4' }); setEstadoDoc({}); setError(''); setPaso('tipo'); };

  /* ---------------- Piezas de pantalla ---------------- */
  const caja = { width: '100%', maxWidth: 460, margin: '0 auto' };
  const raiz = { position: 'absolute', inset: 0, background: 'var(--surface)', color: 'var(--on-surface)', fontFamily: 'Manrope,sans-serif', display: 'flex', flexDirection: 'column' };
  const pie = { flex: 'none', padding: '12px 16px 20px', background: 'var(--surface)', borderTop: '1px solid var(--outline-variant)', zIndex: 20 };
  const ctx = { raiz, pie, caja, inputRef, archivoElegido, busy, error };

  /* ================= PANTALLAS ================= */
  if (paso === 'cargando') return <div className="dx-reg" style={{ ...raiz, alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;

  /* ---- Elegir perfil ---- */
  if (paso === 'tipo') {
    return (
      <div className="dx-reg" style={raiz}>
        <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 30 }}><ThemeToggle compact /></div>
        <div className="sb" style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: '20px 16px 28px' }}>
          <div style={caja}>
            <h1 style={{ font: '800 26px/1.15 Manrope,sans-serif', letterSpacing: '-.04em', margin: '0 0 4px', paddingRight: 44 }}>Únete a Domix</h1>
            <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--on-surface-variant)' }}>¿Con qué vas a trabajar? Toca una opción.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {TIPOS.map((t) => (
                <button
                  key={t.id} type="button" className="dx-toque"
                  onClick={() => { setTipo(t.id); setError(''); setPaso('intro'); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: 0, borderRadius: 24, textAlign: 'left', overflow: 'hidden', background: 'var(--surface-container)', border: '1px solid var(--outline-variant)', color: 'var(--on-surface)' }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.img} alt="" width={118} height={118} style={{ width: 118, height: 118, objectFit: 'contain', flex: 'none' }} />
                  <span style={{ flex: 1, minWidth: 0, padding: '0 6px 0 12px' }}>
                    <span style={{ display: 'block', font: '800 17px Manrope,sans-serif', letterSpacing: '-.02em' }}>{t.label}</span>
                    <span style={{ display: 'block', font: '500 12.5px/1.4 Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 3 }}>{t.desc}</span>
                  </span>
                  <span style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--inverse-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', marginRight: 14 }}>
                    <Icon name="arrow_forward" size={18} color="var(--on-inverse-surface)" />
                  </span>
                </button>
              ))}
            </div>
            <div style={{ marginTop: 18, font: '500 12.5px/1.55 Manrope,sans-serif', color: 'var(--on-surface-variant)', textAlign: 'center' }}>
              Creas tu cuenta en 30 segundos y completas el resto a tu ritmo.
            </div>
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Button full variant="outlined" onClick={() => { setError(''); setPaso('consulta'); }} icon="confirmation_number">Ya tengo un ticket</Button>
              <a href="/" style={{ textAlign: 'center', font: '700 13px Manrope,sans-serif', color: 'var(--on-surface-variant)', padding: 8 }}>Ya tengo cuenta · Iniciar sesión</a>
              <div style={{ textAlign: 'center', font: '500 11px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
                Al inscribirte aceptas los <a href="https://domixmensajeria.com/terminos" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>Términos</a> y la <a href="https://domixmensajeria.com/privacidad" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>Privacidad</a>.
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---- Bienvenida del perfil ---- */
  if (paso === 'intro') {
    return (
      <div className="dx-reg" style={raiz}>
        <div className="sb" style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain' }}>
          <div style={{ position: 'relative', height: 250, flex: 'none', background: p.degradado, overflow: 'hidden' }}>
            {[0, 1, 2].map((k) => (
              <div key={k} style={{ position: 'absolute', left: '50%', top: '52%', transform: 'translate(-50%,-50%)', width: 190 + k * 90, height: 190 + k * 90, borderRadius: '50%', border: '1px solid rgba(255,255,255,.18)' }} />
            ))}
            <button aria-label="Volver" onClick={() => setPaso('tipo')} style={{ position: 'absolute', top: 16, left: 16, zIndex: 3, width: 42, height: 42, borderRadius: '50%', background: 'rgba(255,255,255,.22)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
              <Icon name="arrow_back" size={22} color="#fff" />
            </button>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingBottom: 22 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={info.img} alt="" width={210} height={210} style={{ width: 210, height: 210, objectFit: 'contain', filter: 'drop-shadow(0 24px 24px rgba(0,0,0,.35))', animation: 'dxFlota 4.2s ease-in-out infinite' }} />
            </div>
          </div>
          <div style={{ position: 'relative', marginTop: -26, borderRadius: '28px 28px 0 0', background: 'var(--surface)', padding: '24px 20px 28px', zIndex: 2 }}>
            <div style={{ font: '700 11px Manrope,sans-serif', letterSpacing: '.12em', color: acento }}>{info.label.toUpperCase()}</div>
            <h1 style={{ font: '800 26px/1.15 Manrope,sans-serif', letterSpacing: '-.035em', margin: '6px 0 8px' }}>{p.lema}</h1>
            <p style={{ margin: '0 0 20px', font: '500 14px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>{p.promesa}</p>
            <div style={{ font: '800 14px Manrope,sans-serif', marginBottom: 10 }}>Lo que necesitarás</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {p.requisitos.map((r) => (
                <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 14, background: 'var(--surface-container)', font: '600 13.5px/1.35 Manrope,sans-serif' }}>
                  <Icon name="check_circle" size={20} fill color={acento} /> {r}
                </div>
              ))}
            </div>
            <div style={{ marginTop: 14, font: '500 12px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)', textAlign: 'center' }}>
              Hoy solo creas tu cuenta. Los documentos los subes después, paso a paso.
            </div>
          </div>
        </div>
        <div style={pie}>
          <div style={caja}><Button full onClick={() => { setError(''); setPaso('cuenta'); }} icon="arrow_forward">Crear mi cuenta</Button></div>
        </div>
      </div>
    );
  }

  /* ---- Cuenta: celular + código ---- */
  if (paso === 'cuenta') {
    return (
      <Pantalla ctx={ctx} titulo="Crea tu cuenta" sub={`${info.label} · te enviamos un código para confirmar que eres tú. Sin contraseñas.`} atras={() => setPaso('intro')} accion={enviarCodigo} textoAccion="Enviarme el código" iconoAccion="send">
        <form onSubmit={enviarCodigo} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Field label="Tu nombre" icon="person" value={cuenta.nombre} onChange={(e) => setCuenta((c) => ({ ...c, nombre: e.target.value }))} placeholder="Yeison Mosquera" autoComplete="name" name="nombre" />
          <Field label="Tu celular" icon="call" type="tel" value={cuenta.celular} onChange={(e) => setCuenta((c) => ({ ...c, celular: fmtCel(e.target.value) }))} placeholder="315 792 4906" inputMode="tel" autoComplete="tel" name="tel" maxLength={13} />
          <div style={{ font: '700 12px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 4 }}>¿Dónde te mandamos el código?</div>
          <div style={{ display: 'flex', padding: 4, borderRadius: 16, background: 'var(--surface-container)' }}>
            {[['sms', 'sms', 'Por SMS'], ['correo', 'mail', 'Por correo']].map(([id, icono, txt]) => (
              <button key={id} type="button" onClick={() => { setCanal(id); setError(''); }} className="dx-toque" style={{ flex: 1, height: 42, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, font: '800 13px Manrope,sans-serif', background: canal === id ? 'var(--surface-lowest)' : 'transparent', color: canal === id ? acento : 'var(--on-surface-variant)', boxShadow: canal === id ? '0 2px 8px rgba(0,0,0,.1)' : 'none' }}>
                <Icon name={icono} size={17} fill color={canal === id ? acento : 'var(--on-surface-variant)'} /> {txt}
              </button>
            ))}
          </div>
          {canal === 'correo' && (
            <Field label="Tu correo" icon="mail" type="email" value={cuenta.email} onChange={(e) => setCuenta((c) => ({ ...c, email: e.target.value }))} placeholder="tucorreo@gmail.com" autoComplete="email" name="email" />
          )}
          <button type="submit" style={{ display: 'none' }} />
        </form>
      </Pantalla>
    );
  }

  /* ---- Código de verificación ---- */
  if (paso === 'codigo') {
    const esperado = pista ? pista.length : largo;
    const destino = canal === 'sms' ? `al ${cuenta.celular}` : `a ${cuenta.email.trim()}`;
    return (
      <Pantalla ctx={ctx} titulo="Escribe tu código" sub={`Lo enviamos ${destino}.`} atras={() => { setError(''); setPaso('cuenta'); }} accion={() => verificarCodigo()} textoAccion="Verificar y continuar" iconoAccion="verified_user" desactivar={cod.length < esperado}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {pista && (
            <div style={{ alignSelf: 'flex-start', padding: '6px 12px', borderRadius: 99, background: 'var(--surface-container)', font: '800 12.5px Manrope,sans-serif' }}>
              Código de prueba: <span style={{ fontFamily: "'IBM Plex Mono',monospace", letterSpacing: '.1em' }}>{pista}</span>
            </div>
          )}
          <input
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={esperado}
            value={cod}
            onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, esperado); setCod(v); if (v.length === esperado) verificarCodigo(v); }}
            placeholder={'·'.repeat(esperado)}
            aria-label="Código de verificación"
            style={{ width: '100%', height: 64, borderRadius: 18, background: 'var(--surface-container)', textAlign: 'center', font: "800 30px 'IBM Plex Mono',monospace", letterSpacing: '.45em', paddingLeft: '.45em', border: error ? '1.5px solid var(--error)' : '1.5px solid transparent' }}
          />
          {!pista && (
            <button type="button" disabled={espera > 0 || busy} onClick={() => enviarCodigo()} style={{ alignSelf: 'center', font: '700 13px Manrope,sans-serif', color: espera > 0 ? 'var(--on-surface-variant)' : acento, padding: 8 }}>
              {espera > 0 ? `Reenviar en ${espera}s` : 'Reenviar el código'}
            </button>
          )}
        </div>
      </Pantalla>
    );
  }

  /* ---- Tu inscripción: el centro del wizard ---- */
  if (paso === 'panel' && sol) {
    const completo = hechos === pasosPanel.length;
    const rechazada = sol.estado === 'rechazada';
    return (
      <div className="dx-reg" style={raiz}>
        <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 30 }}><ThemeToggle compact /></div>
        <div className="sb" style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain' }}>
          <div style={{ position: 'relative', background: p.degradado, color: '#fff', padding: '28px 20px 44px', overflow: 'hidden' }}>
            <div aria-hidden style={{ position: 'absolute', right: -40, top: -40, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,.14)' }} />
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0, paddingRight: 40 }}>
                <div style={{ font: '700 11px Manrope,sans-serif', letterSpacing: '.12em', opacity: 0.85 }}>{info.label.toUpperCase()}</div>
                <h1 style={{ font: '800 26px/1.12 Manrope,sans-serif', letterSpacing: '-.04em', margin: '6px 0 6px' }}>Hola, {sol.nombre}</h1>
                <p style={{ margin: 0, font: '500 13.5px/1.45 Manrope,sans-serif', opacity: 0.88 }}>
                  {completo ? `Todo listo: envía tu solicitud para empezar a recibir ${p.trabajo === 'entrega' ? 'entregas' : p.trabajo === 'carrera' ? 'carreras' : 'salidas'}.` : `Completa estos pasos antes de tu primera ${p.trabajo}.`}
                </p>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={info.img} alt="" width={96} height={96} style={{ width: 96, height: 96, objectFit: 'contain', flex: 'none', filter: 'drop-shadow(0 14px 14px rgba(0,0,0,.3))' }} />
            </div>
          </div>

          <div style={{ position: 'relative', marginTop: -24, borderRadius: '26px 26px 0 0', background: 'var(--surface)', padding: '22px 16px 28px' }}>
            <div style={caja}>
              {rechazada && (
                <div style={{ display: 'flex', gap: 10, padding: 14, borderRadius: 16, background: 'var(--error-container)', color: 'var(--on-error-container)', font: '600 13px/1.45 Manrope,sans-serif', marginBottom: 16 }}>
                  <Icon name="error" size={20} fill /> <span>Domix pidió cambios{sol.notas ? `: ${sol.notas}` : '. Revisa tus datos y documentos.'}</span>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-.02em' }}>Tu inscripción</span>
                <span style={{ font: '700 12.5px Manrope,sans-serif', color: acento }}>{hechos} de {pasosPanel.length}</span>
              </div>
              <div style={{ display: 'flex', gap: 5, marginBottom: 16 }}>
                {pasosPanel.map((x) => <span key={x.id} style={{ flex: 1, height: 4, borderRadius: 99, background: hechoDe(x.id) ? acento : 'var(--surface-highest)', transition: 'background .3s' }} />)}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {pasosPanel.map((x, i) => {
                  const hecho = hechoDe(x.id);
                  return (
                    <button
                      key={x.id} type="button" className="dx-toque" onClick={() => { setError(''); setPaso(x.id); }}
                      style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 14px', borderRadius: 20, textAlign: 'left', background: 'var(--surface-container)', border: `1.5px solid ${hecho ? 'transparent' : pendiente?.id === x.id ? acento : 'transparent'}`, color: 'var(--on-surface)' }}
                    >
                      <span style={{ width: 44, height: 44, borderRadius: 14, background: hecho ? acento : 'var(--surface-lowest)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                        <Icon name={hecho ? 'check' : x.icon} size={22} fill color={hecho ? '#fff' : 'var(--on-surface-variant)'} />
                      </span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', font: '800 15px Manrope,sans-serif' }}>{i + 1}. {x.titulo}</span>
                        <span style={{ display: 'block', font: '500 12.5px Manrope,sans-serif', color: hecho ? acento : 'var(--on-surface-variant)', marginTop: 2 }}>{hecho ? 'Listo' : x.sub}</span>
                      </span>
                      <Icon name="chevron_right" size={22} color="var(--on-surface-variant)" />
                    </button>
                  );
                })}
              </div>

              <div style={{ marginTop: 16, padding: 14, borderRadius: 16, background: 'var(--surface-container)', font: '500 12.5px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
                Guardamos tu avance: puedes salir y volver cuando quieras{sol.ticket ? <> con tu ticket <b style={{ color: 'var(--on-surface)', letterSpacing: '.06em' }}>{sol.ticket}</b></> : null}. Domix revisa tu solicitud en cerca de 24 horas.
              </div>
              <button type="button" onClick={empezarDeNuevo} style={{ display: 'block', margin: '14px auto 0', font: '700 12.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', textDecoration: 'underline' }}>¿Elegiste mal tu perfil? Empezar de nuevo</button>
              <ErrorBox error={error} />
            </div>
          </div>
        </div>
        <div style={pie}>
          <div style={caja}>
            {completo ? (
              <Button full onClick={enviar} disabled={busy} icon={busy ? undefined : 'send'} style={{ opacity: busy ? 0.55 : 1 }}>{busy ? 'Enviando…' : 'Enviar solicitud'}</Button>
            ) : (
              <Button full onClick={() => { setError(''); setPaso(pendiente.id); }} icon="arrow_forward">Continuar · {pendiente.titulo.toLowerCase()}</Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ---- Tus datos ---- */
  if (paso === 'datos') {
    return (
      <Pantalla ctx={ctx} titulo="Tus datos" sub="Para verificar que eres tú." atras={() => setPaso('panel')} accion={guardarDatos} textoAccion="Guardar y continuar">
        <form onSubmit={guardarDatos} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Field label="Apellido" icon="person" value={datos.apellido} onChange={(e) => setDatos((d) => ({ ...d, apellido: e.target.value }))} placeholder="Mosquera" autoComplete="family-name" name="apellido" />
          <Field label="Cédula" icon="badge" value={datos.cedula} onChange={(e) => setDatos((d) => ({ ...d, cedula: soloDigitos(e.target.value) }))} placeholder="1234567890" inputMode="numeric" name="cedula" maxLength={12} />
          <Field label={exigeCorreo ? 'Correo (te enviamos un código)' : 'Correo (opcional)'} icon="mail" type="email" value={datos.email} onChange={(e) => setDatos((d) => ({ ...d, email: e.target.value }))} placeholder="tu@correo.com" inputMode="email" autoComplete="email" name="email" autoCapitalize="none" />
          <button type="submit" style={{ display: 'none' }} />
        </form>
      </Pantalla>
    );
  }

  /* ---- Confirmar correo ---- */
  if (paso === 'correo') {
    return (
      <Pantalla ctx={ctx} titulo="Confirma tu correo" sub={<>Enviamos un código de 6 dígitos a <b style={{ color: 'var(--on-surface)' }}>{datos.email}</b>.</>} atras={() => setPaso('datos')} accion={() => confirmarCorreo()} textoAccion="Confirmar correo" iconoAccion="mark_email_read" desactivar={codigoCorreo.length < 6}>
        <input
          autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigoCorreo} placeholder="······"
          onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); setCodigoCorreo(v); if (v.length === 6) confirmarCorreo(v); }}
          style={{ width: '100%', height: 64, borderRadius: 16, background: 'var(--surface-container)', textAlign: 'center', font: "800 30px 'IBM Plex Mono',monospace", letterSpacing: '.5em', paddingLeft: '.5em' }}
        />
        <div style={{ marginTop: 14 }}>
          <Button full variant="outlined" onClick={reenviarCorreo} disabled={espera > 0}>{espera > 0 ? `Reenviar código en ${espera}s` : 'Reenviar código'}</Button>
        </div>
        <p style={{ marginTop: 14, fontSize: 12, color: 'var(--on-surface-variant)', lineHeight: 1.5 }}>¿No llega? Revisa spam. Si escribiste mal el correo, vuelve y corrígelo.</p>
      </Pantalla>
    );
  }

  /* ---- Tu vehículo ---- */
  if (paso === 'vehiculo') {
    return (
      <Pantalla ctx={ctx} titulo="Tu vehículo" sub={tipo === 'placa_blanca' ? 'Solo viajes Buenaventura ⇄ Cali.' : tipo === 'taxi' ? 'El taxi con el que trabajas.' : 'La moto con la que trabajas.'} atras={() => setPaso('panel')} accion={guardarVehiculo} textoAccion="Guardar y continuar">
        <form onSubmit={guardarVehiculo} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Field label="Placa (sin espacios)" icon="pin" value={veh.placa} onChange={(e) => setVeh((v) => ({ ...v, placa: fmtPlaca(e.target.value) }))} placeholder="WBG123" autoCapitalize="characters" maxLength={6} name="placa" />
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1 }}><Field label="Marca" value={veh.marca} onChange={(e) => setVeh((v) => ({ ...v, marca: e.target.value }))} placeholder="Renault" /></div>
            <div style={{ flex: 1 }}><Field label="Modelo" value={veh.modelo} onChange={(e) => setVeh((v) => ({ ...v, modelo: e.target.value }))} placeholder="Duster" /></div>
          </div>
          {masVehiculo ? (
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}><Field label="Año" value={veh.anio} onChange={(e) => setVeh((v) => ({ ...v, anio: soloDigitos(e.target.value, 4) }))} placeholder="2021" inputMode="numeric" maxLength={4} name="anio" /></div>
              <div style={{ flex: 1 }}><Field label="Color" value={veh.color} onChange={(e) => setVeh((v) => ({ ...v, color: e.target.value }))} placeholder="Blanco" /></div>
            </div>
          ) : (
            <button type="button" onClick={() => setMasVehiculo(true)} style={{ alignSelf: 'flex-start', padding: '9px 14px', borderRadius: 99, background: 'var(--surface-container)', font: '700 12.5px Manrope,sans-serif', color: 'var(--on-surface)' }}>+ Año y color (opcional)</button>
          )}
          {tipo === 'placa_blanca' && (
            <>
              <div>
                <div style={{ font: '700 12px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginBottom: 8 }}>Puestos para pasajeros</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['3', '4', '5', '6', '7'].map((n) => (
                    <button key={n} type="button" onClick={() => setVeh((v) => ({ ...v, puestos: n }))} style={{ flex: 1, height: 46, borderRadius: 14, font: '800 15px Manrope,sans-serif', background: veh.puestos === n ? 'var(--inverse-surface)' : 'var(--surface-container)', color: veh.puestos === n ? 'var(--on-inverse-surface)' : 'var(--on-surface)' }}>{n}</button>
                  ))}
                </div>
              </div>
              <div style={{ padding: 14, borderRadius: 16, background: 'var(--surface-container)', fontSize: 12.5, lineHeight: 1.5, color: 'var(--on-surface-variant)' }}>
                Los carros de placa blanca trabajan solo viajes intermunicipales Buenaventura ⇄ Cali. Domix programa tus salidas y el cliente elige su puesto. Por pasajero te quedan $63.000 limpios; de ahí pagas planilla, combustible y peajes.
              </div>
            </>
          )}
          {tipo === 'taxi' && (
            <div style={{ padding: 14, borderRadius: 16, background: 'var(--surface-container)', fontSize: 12.5, lineHeight: 1.5, color: 'var(--on-surface-variant)' }}>
              Trabajas en Buenaventura. Si tu taxi tiene vidrios polarizados o bodega amplia, avísanos al aprobarte para recibir esos servicios.
            </div>
          )}
          <button type="submit" style={{ display: 'none' }} />
        </form>
      </Pantalla>
    );
  }

  /* ---- Tus documentos ---- */
  if (paso === 'docs') {
    const faltan = requeridos.length - docsOk;
    const preparando = Object.keys(subidas).length === 0;
    return (
      <Pantalla ctx={ctx} titulo="Tus documentos" sub="Toma una foto clara de cada uno, o súbela desde tu galería." atras={() => setPaso('panel')} accion={() => setPaso('panel')} textoAccion={faltan > 0 ? `Guardar · faltan ${faltan}` : 'Listo, volver'} iconoAccion={faltan > 0 ? 'save' : 'check'}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {requeridos.map((d) => {
            const e = estadoDoc[d];
            return (
              <button
                key={d} type="button" className="dx-toque" onClick={() => e !== 'subiendo' && !preparando && elegirArchivo(d)}
                style={{ display: 'flex', alignItems: 'center', gap: 13, padding: 14, borderRadius: 18, textAlign: 'left', background: e === 'ok' ? 'var(--surface-container)' : 'var(--surface-container)', border: `1.5px solid ${e === 'error' ? 'var(--error)' : e === 'ok' ? acento : 'transparent'}`, color: 'var(--on-surface)' }}
              >
                <span style={{ width: 44, height: 44, borderRadius: 14, background: e === 'ok' ? acento : 'var(--surface-lowest)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                  {e === 'subiendo' ? <Spinner size={20} /> : <Icon name={e === 'ok' ? 'check' : DOCS[d].icon} size={21} fill color={e === 'ok' ? '#fff' : 'var(--on-surface-variant)'} />}
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', font: '800 14px Manrope,sans-serif' }}>{DOCS[d].label}</span>
                  <span style={{ display: 'block', font: '500 12px Manrope,sans-serif', color: e === 'error' ? 'var(--error)' : 'var(--on-surface-variant)', marginTop: 2 }}>
                    {e === 'ok' ? 'Subido · toca para cambiarlo' : e === 'error' ? 'No se pudo subir. Toca para reintentar' : e === 'subiendo' ? 'Subiendo…' : DOCS[d].ayuda}
                  </span>
                </span>
                {e !== 'ok' && e !== 'subiendo' && <Icon name={DOCS[d].camara ? 'photo_camera' : 'add_a_photo'} size={21} color={acento} />}
              </button>
            );
          })}
        </div>
      </Pantalla>
    );
  }

  /* ---- Ticket ---- */
  if (paso === 'listo' && sol) {
    const est = ESTADOS[sol.estado] || ESTADOS.pendiente;
    return (
      <div className="dx-reg" style={raiz}>
        <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 30 }}><ThemeToggle compact /></div>
        <div className="sb" style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: '20px 16px 28px' }}>
          <div style={caja}>
            <h1 style={{ font: '800 26px/1.15 Manrope,sans-serif', letterSpacing: '-.04em', margin: '0 0 6px', paddingRight: 44 }}>{sol.estado === 'aprobada' ? '¡Cuenta aprobada!' : '¡Solicitud enviada!'}</h1>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--on-surface-variant)', lineHeight: 1.5 }}>
              Recibimos tu inscripción como <b style={{ color: 'var(--on-surface)' }}>{info.label}</b>. Domix revisará tus documentos y te avisará por WhatsApp.
            </p>
            <div style={{ borderRadius: 24, border: '1px solid var(--outline-variant)', background: 'var(--surface-lowest)', overflow: 'hidden', boxShadow: 'var(--elev-2)' }}>
              <div style={{ padding: '26px 20px 20px', textAlign: 'center' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://api.qrserver.com/v1/create-qr-code/?size=170x170&margin=0&data=${encodeURIComponent(sol.ticket)}`} alt={`QR ${sol.ticket}`} width={150} height={150} style={{ margin: '0 auto 16px', display: 'block' }} />
                <div style={{ font: '700 11px Manrope,sans-serif', color: 'var(--on-surface-variant)', letterSpacing: '.12em' }}>TICKET DE INSCRIPCIÓN</div>
                <div style={{ font: "800 30px 'IBM Plex Mono',monospace", letterSpacing: '.14em', marginTop: 6 }}>{sol.ticket}</div>
              </div>
              <div style={{ borderTop: '2px dashed var(--outline-variant)', padding: '16px 20px', display: 'flex', gap: 12, alignItems: 'center' }}>
                <Icon name={est.icon} size={24} fill color={est.color} />
                <div style={{ flex: 1 }}>
                  <div style={{ font: '700 11px Manrope,sans-serif', color: 'var(--on-surface-variant)', letterSpacing: '.08em' }}>ESTADO</div>
                  <div style={{ font: '800 16px Manrope,sans-serif', color: est.color }}>{est.texto}</div>
                </div>
              </div>
            </div>
            <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { i: 'task_alt', t: 'Solicitud recibida', d: 'Ya tienes tu ticket. Guárdalo con una captura de pantalla.', ok: true },
                { i: 'fact_check', t: 'Revisión de documentos', d: 'Domix verifica tus papeles y tu vehículo (cerca de 24 horas).' },
                { i: 'verified', t: 'Cuenta aprobada', d: 'Entras con tu celular: te mandamos un código por SMS.' },
                { i: info.icon, t: `Empiezas a recibir ${p.trabajo === 'entrega' ? 'entregas' : p.trabajo === 'carrera' ? 'carreras' : 'salidas'}`, d: tipo === 'placa_blanca' ? 'Te programamos salidas a Cali por turno.' : 'Te llegan los servicios cercanos.' },
              ].map((s) => (
                <div key={s.t} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <span style={{ width: 34, height: 34, borderRadius: '50%', background: s.ok ? acento : 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                    <Icon name={s.i} size={18} fill color={s.ok ? '#fff' : 'var(--on-surface-variant)'} />
                  </span>
                  <span>
                    <span style={{ display: 'block', font: '800 13.5px Manrope,sans-serif' }}>{s.t}</span>
                    <span style={{ display: 'block', font: '500 12.5px/1.45 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>{s.d}</span>
                  </span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <a href={`https://wa.me/573157924906?text=${encodeURIComponent(`Hola Domix, me inscribí como conductor. Mi ticket es ${sol.ticket}`)}`} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                <Button full icon="chat">Avisar a Domix por WhatsApp</Button>
              </a>
              <a href="/" style={{ textAlign: 'center', font: '700 13px Manrope,sans-serif', color: 'var(--on-surface-variant)', padding: 8 }}>Ir a iniciar sesión</a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---- Consultar un ticket ---- */
  return (
    <Pantalla ctx={ctx} titulo="Ya tengo un ticket" sub="Consulta el estado de tu solicitud o continúa donde la dejaste." atras={() => { setError(''); setResultado(null); setPaso(sol ? 'panel' : 'tipo'); }}>
      <form onSubmit={consultar} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Field label="Ticket" icon="confirmation_number" value={consulta.ticket} onChange={(e) => setConsulta((c) => ({ ...c, ticket: e.target.value.toUpperCase() }))} placeholder="INS-A1B2C3" />
        <Field label="Celular con el que te inscribiste" icon="call" type="tel" inputMode="tel" value={consulta.celular} onChange={(e) => setConsulta((c) => ({ ...c, celular: fmtCel(e.target.value) }))} placeholder="315 792 4906" />
        <Button full type="submit" icon="search" disabled={busy}>{busy ? 'Consultando…' : 'Consultar'}</Button>

        {resultado && (
          <div style={{ marginTop: 6, padding: 18, borderRadius: 18, background: 'var(--surface-container)', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <Icon name={(ESTADOS[resultado.estado] || ESTADOS.pendiente).icon} size={28} fill color={(ESTADOS[resultado.estado] || ESTADOS.pendiente).color} />
            <div>
              <div style={{ font: '800 16px Manrope,sans-serif', color: (ESTADOS[resultado.estado] || ESTADOS.pendiente).color }}>{(ESTADOS[resultado.estado] || ESTADOS.pendiente).texto}</div>
              <div style={{ font: '500 13px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 4 }}>
                {resultado.estado === 'aprobada' && '¡Listo! Ya puedes iniciar sesión con tu celular: te llega un código por SMS.'}
                {resultado.estado === 'pendiente' && 'Estamos revisando tus documentos. Te avisamos por WhatsApp.'}
                {resultado.estado === 'rechazada' && (resultado.notas ? `Domix pidió cambios: ${resultado.notas}` : 'Domix pidió cambios en tu solicitud. Escríbenos por WhatsApp.')}
                {resultado.estado === 'borrador' && 'Tu inscripción quedó incompleta: puedes continuar donde la dejaste.'}
              </div>
              {resultado.estado === 'aprobada' && <a href="/" style={{ display: 'inline-block', marginTop: 10, font: '800 13px Manrope,sans-serif', color: 'var(--primary)' }}>Iniciar sesión →</a>}
              {(resultado.estado === 'borrador' || resultado.estado === 'rechazada') && (
                <button type="button" onClick={continuarInscripcion} style={{ display: 'block', marginTop: 10, font: '800 13px Manrope,sans-serif', color: 'var(--primary)' }}>Continuar mi inscripción →</button>
              )}
            </div>
          </div>
        )}
      </form>
    </Pantalla>
  );
}
