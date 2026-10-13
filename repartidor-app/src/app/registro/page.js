'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon, Button, Field, Spinner } from '../../components/ui';
import { supabase } from '../../lib/supabaseClient';
import ThemeToggle from '../../components/ThemeToggle';

/* Inscripción de conductores con ticket.

   Flujo (inspirado en el onboarding de Turapp):
     tipo de servicio → datos → vehículo → documentos (foto) → revisión → TICKET

   Todo el trabajo sensible lo hace la Edge Function 'registro-conductor':
   crea la cuenta INACTIVA, entrega URLs firmadas para subir los documentos y
   emite el ticket. Nadie recibe pedidos hasta que Domix aprueba la solicitud. */

const TIPOS = [
  { id: 'taxi', label: 'Taxi', desc: 'Pasajeros en Buenaventura', icon: 'local_taxi', img: '/assets/svc-carro.webp', tinte: 'transparent' },
  { id: 'placa_blanca', label: 'Carro placa blanca', desc: 'Viajes por puesto Buenaventura ⇄ Cali', icon: 'airport_shuttle', img: '/assets/svc-hora.webp', tinte: 'transparent' },
  { id: 'moto', label: 'Moto · Repartidor', desc: 'Domicilios, mensajería y encomiendas', icon: 'two_wheeler', img: '/assets/svc-moto.webp', tinte: 'transparent' },
];

const PERFIL = {
  taxi: {
    degradado: 'linear-gradient(150deg,#f3b13c 0%,#c98a1e 50%,#8a5f10 100%)', acento: '#c98a1e',
    lema: 'Tu taxi, con pasajeros todo el día',
    promesa: 'Recibes carreras cerca de ti y ves cuánto ganas antes de aceptar.',
    requisitos: ['Licencia de conducción vigente', 'Tarjeta de operación del taxi', 'SOAT y tecnomecánica al día', 'Placa amarilla de Buenaventura'],
  },
  placa_blanca: {
    degradado: 'linear-gradient(150deg,#2fbf99 0%,#0f8a6d 50%,#075441 100%)', acento: '#0f8a6d',
    lema: 'Llena tu carro antes de salir a Cali',
    promesa: 'Por pasajero te quedan $63.000 limpios; de ahí pagas planilla, combustible y peajes. Solo viajes Buenaventura ⇄ Cali.',
    requisitos: ['Placa blanca con habilitación intermunicipal', 'Licencia de conducción vigente', 'SOAT, tecnomecánica y póliza de responsabilidad civil', 'Vehículo de 4 puestos o más'],
  },
  moto: {
    degradado: 'linear-gradient(150deg,#4b86d6 0%,#1B4F8F 50%,#123B6B 100%)', acento: '#1B4F8F',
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
  selfie: { label: 'Selfie con tu rostro', ayuda: 'De frente, con buena luz y sin gafas.', icon: 'face', camara: 'user' },
};

const ERRORES = {
  tipo_invalido: 'Elige un tipo de servicio.',
  nombre_invalido: 'Escribe tu nombre y apellido.',
  celular_invalido: 'Escribe un celular colombiano de 10 dígitos (empieza por 3).',
  cedula_invalida: 'Revisa el número de cédula.',
  correo_invalido: 'Ese correo no parece válido.',
  clave_corta: 'La contraseña debe tener al menos 6 caracteres.',
  placa_invalida: 'Revisa la placa (ejemplo: WBG123 o ABC12D).',
  telefono_registrado: 'Ese celular ya tiene una cuenta. Entra con tu clave desde Inicio de sesión.',
  correo_registrado: 'Ese correo ya está registrado.',
  demasiadas_solicitudes: 'Hay muchas solicitudes ahora mismo. Intenta en unos minutos.',
  faltan_documentos: 'Aún faltan documentos por subir.',
  no_encontrada: 'No encontramos esa solicitud. Revisa el ticket y el celular.',
  storage: 'No pudimos preparar la subida. Intenta de nuevo.',
  correo_requerido: 'El correo es obligatorio para inscribirte.',
  correo_no_enviado: 'No pudimos enviar el código a ese correo. Revísalo e intenta de nuevo.',
  correo_sin_confirmar: 'Primero confirma tu correo con el código que te enviamos.',
  codigo_incorrecto: 'Ese código no es correcto.',
  codigo_vencido: 'El código venció. Pide uno nuevo.',
  demasiados_intentos: 'Demasiados intentos. Pide un código nuevo.',
};

const ESTADOS = {
  borrador: { texto: 'Incompleta', color: 'var(--on-surface-variant)', icon: 'edit_note' },
  pendiente: { texto: 'En revisión', color: 'var(--tertiary)', icon: 'schedule' },
  aprobada: { texto: 'Aprobada', color: 'var(--secondary)', icon: 'check_circle' },
  rechazada: { texto: 'Requiere cambios', color: 'var(--error)', icon: 'error' },
};

const LS = 'domix_inscripcion';
const BORRADOR = 'domix_registro_borrador';

/* Celular colombiano con el formato que se lee fácil: 315 792 4906 */
const fmtCel = (v) => {
  let d = String(v).replace(/\D/g, '');
  if (d.length > 10 && d.startsWith('57')) d = d.slice(2);
  d = d.slice(0, 10);
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 10)].filter(Boolean).join(' ');
};
const soloDigitos = (v, max = 12) => String(v).replace(/\D/g, '').slice(0, max);
const fmtPlaca = (v) => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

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

export default function RegistroConductorPage() {
  // paso: tipo | datos | vehiculo | docs | listo | consulta
  const [paso, setPaso] = useState('tipo');
  const [tipo, setTipo] = useState('taxi');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    nombre: '', apellido: '', celular: '', email: '', cedula: '', clave: '', clave2: '',
    placa: '', marca: '', modelo: '', anio: '', color: '', puestos: '4',
  });
  const [ticket, setTicket] = useState(null);
  const [requeridos, setRequeridos] = useState([]);
  const [subidas, setSubidas] = useState({});
  const [estadoDoc, setEstadoDoc] = useState({}); // doc -> 'subiendo' | 'ok' | 'error'
  const [exigeCorreo, setExigeCorreo] = useState(false);
  const [codigoCorreo, setCodigoCorreo] = useState('');
  const [espera, setEspera] = useState(0);
  const [verClave, setVerClave] = useState(false);
  const [consulta, setConsulta] = useState({ ticket: '', celular: '' });
  const [resultado, setResultado] = useState(null);
  const inputRef = useRef(null);
  const docActivo = useRef(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const info = TIPOS.find((t) => t.id === tipo);
  const necesitaPlaca = true;
  const acento = PERFIL[tipo]?.acento || 'var(--primary)';
  const [masVehiculo, setMasVehiculo] = useState(false);
  const [montado, setMontado] = useState(false); // evita el parpadeo del selector cuando llega con ?tipo=

  useEffect(() => {
    try {
      const b = JSON.parse(localStorage.getItem(BORRADOR));
      if (b?.form) { setForm((f) => ({ ...f, ...b.form, clave: '', clave2: '' })); if (b.tipo) setTipo(b.tipo); }
    } catch { /* ignorar */ }
    // Enlace directo desde la cuenta del pasajero: /registro?tipo=taxi | placa_blanca | moto (manda sobre el borrador)
    try {
      const t = new URLSearchParams(window.location.search).get('tipo');
      if (TIPOS.some((x) => x.id === t)) { setTipo(t); setPaso('intro'); }
    } catch { /* ignorar */ }
    setMontado(true);
  }, []);
  useEffect(() => {
    try {
      const { clave, clave2, ...resto } = form;
      localStorage.setItem(BORRADOR, JSON.stringify({ tipo, form: resto }));
    } catch { /* ignorar */ }
  }, [form, tipo]);

  useEffect(() => { invocar({ accion: 'config' }).then((c) => setExigeCorreo(!!c?.exige_correo)).catch(() => {}); }, []);
  useEffect(() => {
    if (espera <= 0) return;
    const id = setTimeout(() => setEspera((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [espera]);

  // Si ya había una inscripción en este teléfono, se ofrece consultarla
  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(LS));
      if (g?.ticket) setConsulta({ ticket: g.ticket, celular: g.celular || '' });
    } catch { /* ignorar */ }
  }, []);

  const validarDatos = () => {
    if (form.nombre.trim().length < 2 || form.apellido.trim().length < 2) return ERRORES.nombre_invalido;
    const cel = form.celular.replace(/\D/g, '').slice(-10);
    if (cel.length !== 10 || !cel.startsWith('3')) return ERRORES.celular_invalido;
    return null;
  };

  const validarCuenta = () => {
    if (form.cedula.replace(/\D/g, '').length < 6) return ERRORES.cedula_invalida;
    if (exigeCorreo && !form.email.trim()) return ERRORES.correo_requerido;
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) return ERRORES.correo_invalido;
    if (form.clave.length < 6) return ERRORES.clave_corta;
    return null;
  };

  const validarVehiculo = () => {
    if (!necesitaPlaca) return null;
    const p = form.placa.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!/^[A-Z]{3}\d{2}[A-Z0-9]$/.test(p)) return ERRORES.placa_invalida;
    if (!form.marca.trim() || !form.modelo.trim()) return 'Escribe la marca y el modelo del vehículo.';
    return null;
  };

  const siguiente = async () => {
    setError('');
    if (paso === 'tipo') return setPaso('datos');
    if (paso === 'datos') {
      const e = validarDatos();
      if (e) return setError(e);
      return setPaso('cuenta');
    }
    if (paso === 'cuenta') {
      const e = validarCuenta();
      if (e) return setError(e);
      return setPaso(necesitaPlaca ? 'vehiculo' : 'docs-iniciar');
    }
    if (paso === 'vehiculo') {
      const e = validarVehiculo();
      if (e) return setError(e);
      return setPaso('docs-iniciar');
    }
  };

  // Crea la solicitud y pide las URLs de subida (se hace al entrar a documentos)
  useEffect(() => {
    if (paso !== 'docs-iniciar') return;
    (async () => {
      setBusy(true);
      const r = await invocar({
        accion: 'iniciar', tipo,
        nombre: form.nombre, apellido: form.apellido, telefono: form.celular,
        email: form.email, cedula: form.cedula, clave: form.clave,
        vehiculo: { placa: form.placa, marca: form.marca, modelo: form.modelo, anio: form.anio, color: form.color, puestos: form.puestos },
      });
      setBusy(false);
      if (!r?.ok) {
        setError(ERRORES[r?.error] || 'No pudimos iniciar tu solicitud. Intenta de nuevo.');
        return setPaso(r?.error === 'telefono_registrado' || r?.error === 'celular_invalido' ? 'datos' : necesitaPlaca && /placa/.test(r?.error || '') ? 'vehiculo' : 'datos');
      }
      if (r.ya_enviada) {
        guardarLocal(r.ticket);
        setTicket({ codigo: r.ticket, estado: r.estado });
        return setPaso('listo');
      }
      setTicket({ codigo: r.ticket, estado: 'borrador' });
      setRequeridos(r.requeridos);
      setSubidas(r.subidas);
      if (r.necesita_correo) { setCodigoCorreo(''); setEspera(30); return setPaso('correo'); }
      setPaso('docs');
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paso]);

  const confirmarCorreo = async (valor = codigoCorreo) => {
    if (valor.length < 6 || busy) return;
    setError('');
    setBusy(true);
    const r = await invocar({ accion: 'confirmar_correo', ticket: ticket.codigo, telefono: form.celular, codigo: valor });
    setBusy(false);
    if (!r?.ok) { setCodigoCorreo(''); return setError(ERRORES[r?.error] || 'No pudimos confirmar el correo.'); }
    setPaso('docs');
  };

  const reenviarCorreo = async () => {
    setError('');
    const r = await invocar({ accion: 'reenviar_correo', ticket: ticket.codigo, telefono: form.celular });
    if (!r?.ok) return setError(ERRORES[r?.error] || 'No pudimos reenviar el código.');
    setEspera(30);
  };

  const guardarLocal = (codigo) => {
    try { localStorage.setItem(LS, JSON.stringify({ ticket: codigo, celular: form.celular })); } catch { /* ignorar */ }
  };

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

  const faltan = requeridos.filter((d) => estadoDoc[d] !== 'ok');

  const enviar = async () => {
    setError('');
    setBusy(true);
    const r = await invocar({ accion: 'enviar', ticket: ticket.codigo, telefono: form.celular });
    setBusy(false);
    if (!r?.ok) return setError(ERRORES[r?.error] || 'No pudimos enviar tu solicitud. Intenta de nuevo.');
    guardarLocal(ticket.codigo);
    try { localStorage.removeItem(BORRADOR); } catch { /* ignorar */ }
    setTicket({ codigo: ticket.codigo, estado: 'pendiente' });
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

  const pasos = ['tipo', 'datos', 'cuenta', 'vehiculo', 'correo', 'docs'];
  const pasoVisible = pasos.filter((p) => (p !== 'vehiculo' || necesitaPlaca) && (p !== 'correo' || exigeCorreo));
  const pasoActual = paso === 'docs-iniciar' ? 'docs' : paso;

  const caja = { width: '100%', maxWidth: 460, margin: '0 auto' };
  const titulo = {
    tipo: 'Únete a Domix', datos: '¿Cómo te llamas?', cuenta: 'Tu acceso', vehiculo: 'Tu vehículo', correo: 'Confirma tu correo', 'docs-iniciar': 'Documentos', docs: 'Documentos',
    listo: '¡Solicitud enviada!', consulta: 'Consultar mi solicitud',
  }[paso];

  if (!montado) return <div className="dx-reg" style={{ position: 'absolute', inset: 0, background: 'var(--surface)' }} />;

  if (paso === 'intro' && info) {
    const p = PERFIL[info.id];
    return (
      <div className="dx-reg" style={{ position: 'absolute', inset: 0, background: 'var(--surface)', color: 'var(--on-surface)', fontFamily: 'Manrope,sans-serif', display: 'flex', flexDirection: 'column' }}>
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

        <div style={{ position: 'relative', flex: 1, marginTop: -26, borderRadius: '28px 28px 0 0', background: 'var(--surface)', padding: '24px 20px 28px', zIndex: 2 }}>
          <div style={{ font: '700 11px Manrope,sans-serif', letterSpacing: '.12em', color: p.acento }}>{info.label.toUpperCase()}</div>
          <h1 style={{ font: '800 26px/1.15 Manrope,sans-serif', letterSpacing: '-.035em', margin: '6px 0 8px' }}>{p.lema}</h1>
          <p style={{ margin: '0 0 20px', font: '500 14px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>{p.promesa}</p>

          <div style={{ font: '800 14px Manrope,sans-serif', marginBottom: 10 }}>Lo que necesitas</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {p.requisitos.map((r) => (
              <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 14, background: 'var(--surface-container)', font: '600 13.5px/1.35 Manrope,sans-serif' }}>
                <Icon name="check_circle" size={20} fill color={p.acento} /> {r}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 14, font: '500 12px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)', textAlign: 'center' }}>
            3 minutos. Domix revisa tu solicitud y te avisa en cerca de 24 horas.
          </div>
        </div>

        </div>

        <div style={{ flex: 'none', padding: '12px 16px 20px', background: 'var(--surface)', borderTop: '1px solid var(--outline-variant)', zIndex: 20 }}>
          <div style={caja}>
            <Button full onClick={() => { setError(''); setPaso('datos'); }} icon="arrow_forward">Empezar mi inscripción</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dx-reg" style={{ position: 'absolute', inset: 0, background: 'var(--surface)', color: 'var(--on-surface)', fontFamily: 'Manrope,sans-serif', display: 'flex', flexDirection: 'column' }}>
      <input ref={inputRef} type="file" accept="image/*,application/pdf" onChange={archivoElegido} style={{ display: 'none' }} />

      <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 30 }}><ThemeToggle compact /></div>
      <div className="sb" style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: '20px 16px 24px' }}>
      <div style={caja}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, paddingRight: 44 }}>
          {paso !== 'tipo' && paso !== 'listo' && paso !== 'docs-iniciar' && paso !== 'correo' && (
            <button
              aria-label="Volver"
              onClick={() => { setError(''); setResultado(null); setPaso(paso === 'consulta' ? 'tipo' : paso === 'datos' ? 'intro' : paso === 'cuenta' ? 'datos' : paso === 'vehiculo' ? 'cuenta' : 'vehiculo'); }}
              style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}
            >
              <Icon name="arrow_back" size={20} />
            </button>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ font: '800 24px Manrope,sans-serif', letterSpacing: '-.03em', margin: 0 }}>{titulo}</h1>
            {['datos', 'cuenta', 'vehiculo', 'correo', 'docs', 'docs-iniciar'].includes(paso) && <p style={{ margin: '3px 0 0', fontSize: 12, fontWeight: 700, color: acento }}>Paso {Math.max(1, pasoVisible.indexOf(pasoActual))} de {pasoVisible.length - 1}</p>}
            {paso === 'tipo' && <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--on-surface-variant)' }}>¿Con qué vas a trabajar? Toca una opción.</p>}
          </div>
          {['datos', 'cuenta', 'vehiculo', 'correo', 'docs', 'docs-iniciar'].includes(paso) && info?.img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={info.img} alt="" width={60} height={60} style={{ width: 60, height: 60, objectFit: 'contain', borderRadius: 16, background: info.tinte, flex: 'none' }} />
          )}
        </div>

        {['datos', 'cuenta', 'vehiculo', 'correo', 'docs', 'docs-iniciar'].includes(paso) && (
          <div style={{ display: 'flex', gap: 5, marginBottom: 20 }}>
            {pasoVisible.map((p, i) => (
              <span key={p} style={{ flex: 1, height: 4, borderRadius: 99, background: i <= pasoVisible.indexOf(pasoActual) ? acento : 'var(--surface-highest)', transition: 'background .3s' }} />
            ))}
          </div>
        )}

        {/* ---------------- 1. Tipo ---------------- */}
        {paso === 'tipo' && (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {TIPOS.map((t) => (
                <button
                  key={t.id} type="button" className="dx-toque"
                  onClick={() => { setTipo(t.id); setError(''); setPaso('intro'); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6, padding: 0, borderRadius: 24, textAlign: 'left', overflow: 'hidden',
                    background: 'var(--surface-container)', border: '1px solid var(--outline-variant)', color: 'var(--on-surface)',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.img} alt="" width={118} height={118} style={{ width: 118, height: 118, objectFit: 'contain', background: t.tinte, flex: 'none' }} />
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
              3 minutos: tus datos, fotos de tus documentos y listo. Domix te responde en cerca de 24 horas.
            </div>

            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Button full variant="outlined" onClick={() => { setError(''); setPaso('consulta'); }} icon="confirmation_number">Ya tengo un ticket</Button>
              <a href="/" style={{ textAlign: 'center', font: '700 13px Manrope,sans-serif', color: 'var(--on-surface-variant)', padding: 8 }}>Ya tengo cuenta · Iniciar sesión</a>
              <div style={{ textAlign: 'center', font: '500 11px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
                Al inscribirte aceptas los <a href="https://domixmensajeria.com/terminos" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>Términos</a> y la <a href="https://domixmensajeria.com/privacidad" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>Privacidad</a>.
              </div>
            </div>
          </>
        )}

        {/* ---------------- 2. Datos ---------------- */}
        {paso === 'datos' && (
          <form id="paso-form" onSubmit={(e) => { e.preventDefault(); siguiente(); }} style={{ display: 'flex', flexDirection: 'column', gap: 12, animation: 'dxSube .3s both' }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}><Field label="Nombre" icon="person" value={form.nombre} onChange={set('nombre')} placeholder="Yeison" autoComplete="given-name" name="nombre" /></div>
              <div style={{ flex: 1 }}><Field label="Apellido" value={form.apellido} onChange={set('apellido')} placeholder="Mosquera" autoComplete="family-name" name="apellido" /></div>
            </div>
            <Field label="Tu celular (será tu usuario)" icon="call" type="tel" value={form.celular} onChange={(e) => setForm((f) => ({ ...f, celular: fmtCel(e.target.value) }))} placeholder="315 792 4906" inputMode="tel" autoComplete="tel" name="tel" maxLength={13} />
          </form>
        )}

        {paso === 'cuenta' && (
          <form id="paso-form" onSubmit={(e) => { e.preventDefault(); siguiente(); }} style={{ display: 'flex', flexDirection: 'column', gap: 12, animation: 'dxSube .3s both' }}>
            <Field label="Cédula" icon="badge" value={form.cedula} onChange={(e) => setForm((f) => ({ ...f, cedula: soloDigitos(e.target.value) }))} placeholder="1234567890" inputMode="numeric" name="cedula" maxLength={12} />
            <Field label={exigeCorreo ? 'Correo (te enviamos un código)' : 'Correo (opcional)'} icon="mail" type="email" value={form.email} onChange={set('email')} placeholder="tu@correo.com" inputMode="email" autoComplete="email" name="email" autoCapitalize="none" />
            <Field label="Crea una contraseña" icon="lock" type={verClave ? 'text' : 'password'} value={form.clave} onChange={(e) => setForm((f) => ({ ...f, clave: e.target.value, clave2: e.target.value }))} placeholder="Mínimo 6 caracteres" autoComplete="new-password" name="clave" />
            <label style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 12.5, fontWeight: 600, color: 'var(--on-surface-variant)' }}>
              <input type="checkbox" checked={verClave} onChange={(e) => setVerClave(e.target.checked)} /> Mostrar contraseña
            </label>
          </form>
        )}

        {/* ---------------- 3. Vehículo ---------------- */}
        {paso === 'vehiculo' && (
          <form id="paso-form" onSubmit={(e) => { e.preventDefault(); siguiente(); }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Field label="Placa (sin espacios)" icon="pin" value={form.placa} onChange={(e) => setForm((f) => ({ ...f, placa: fmtPlaca(e.target.value) }))} placeholder="WBG123" autoCapitalize="characters" maxLength={6} name="placa" />
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}><Field label="Marca" value={form.marca} onChange={set('marca')} placeholder="Renault" /></div>
              <div style={{ flex: 1 }}><Field label="Modelo" value={form.modelo} onChange={set('modelo')} placeholder="Duster" /></div>
            </div>
            {masVehiculo ? (
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ flex: 1 }}><Field label="Año" value={form.anio} onChange={(e) => setForm((f) => ({ ...f, anio: soloDigitos(e.target.value, 4) }))} placeholder="2021" inputMode="numeric" maxLength={4} name="anio" /></div>
                <div style={{ flex: 1 }}><Field label="Color" value={form.color} onChange={set('color')} placeholder="Blanco" /></div>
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
                      <button key={n} type="button" onClick={() => setForm((f) => ({ ...f, puestos: n }))} style={{ flex: 1, height: 46, borderRadius: 14, font: '800 15px Manrope,sans-serif', background: form.puestos === n ? 'var(--inverse-surface)' : 'var(--surface-container)', color: form.puestos === n ? 'var(--on-inverse-surface)' : 'var(--on-surface)' }}>{n}</button>
                    ))}
                  </div>
                </div>
                <div style={{ padding: 14, borderRadius: 16, background: 'var(--surface-container)', fontSize: 12.5, lineHeight: 1.5, color: 'var(--on-surface-variant)' }}>
                  Los carros de placa blanca trabajan solo viajes intermunicipales Buenaventura ⇄ Cali (no hacen servicios dentro de la ciudad). Domix programa tus salidas y el cliente elige su puesto. Por pasajero te quedan $63.000 limpios; de ahí pagas planilla de viaje, combustible y peajes.
                </div>
              </>
            )}
            {tipo === 'taxi' && (
              <div style={{ padding: 14, borderRadius: 16, background: 'var(--surface-container)', fontSize: 12.5, lineHeight: 1.5, color: 'var(--on-surface-variant)' }}>
                Trabajas en Buenaventura. Si tu taxi tiene vidrios polarizados o bodega amplia, avísanos al aprobarte para recibir esos servicios.
              </div>
            )}
          </form>
        )}

        {/* ---------------- Confirmar correo ---------------- */}
        {paso === 'correo' && (
          <>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--on-surface-variant)', lineHeight: 1.5 }}>
              Enviamos un código de 6 dígitos a <b style={{ color: 'var(--on-surface)' }}>{form.email}</b>. Escríbelo para continuar con tus documentos.
            </p>
            <input
              autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigoCorreo} placeholder="······"
              onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); setCodigoCorreo(v); if (v.length === 6) confirmarCorreo(v); }}
              style={{ width: '100%', height: 64, borderRadius: 16, background: 'var(--surface-container)', textAlign: 'center', font: "800 30px 'IBM Plex Mono',monospace", letterSpacing: '.5em', paddingLeft: '.5em' }}
            />
            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Button full onClick={() => confirmarCorreo()} disabled={busy || codigoCorreo.length < 6} icon="mark_email_read" style={{ opacity: codigoCorreo.length < 6 ? 0.55 : 1 }}>
                {busy ? 'Confirmando…' : 'Confirmar correo'}
              </Button>
              <Button full variant="outlined" onClick={reenviarCorreo} disabled={espera > 0}>
                {espera > 0 ? `Reenviar código en ${espera}s` : 'Reenviar código'}
              </Button>
            </div>
            <p style={{ marginTop: 14, fontSize: 12, color: 'var(--on-surface-variant)', lineHeight: 1.5 }}>
              ¿No llega? Revisa la carpeta de spam. Si escribiste mal el correo, vuelve a empezar y corrígelo.
            </p>
          </>
        )}

        {/* ---------------- 4. Documentos ---------------- */}
        {paso === 'docs-iniciar' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '60px 0' }}>
            <Spinner />
            <div style={{ fontSize: 13.5, color: 'var(--on-surface-variant)' }}>Preparando tu solicitud…</div>
          </div>
        )}

        {paso === 'docs' && (
          <>
            <div style={{ padding: 14, borderRadius: 16, background: 'var(--surface-container)', fontSize: 12.5, lineHeight: 1.5, color: 'var(--on-surface-variant)', marginBottom: 14 }}>
              Toma una foto clara de cada documento (o súbela desde tu galería). Ticket reservado: <b style={{ color: 'var(--on-surface)', letterSpacing: '.08em' }}>{ticket?.codigo}</b>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {requeridos.map((d) => {
                const e = estadoDoc[d];
                return (
                  <button
                    key={d} type="button" onClick={() => e !== 'subiendo' && elegirArchivo(d)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 13, padding: 14, borderRadius: 16, textAlign: 'left',
                      background: e === 'ok' ? 'var(--secondary-container)' : 'var(--surface-container)',
                      border: `1.5px solid ${e === 'error' ? 'var(--error)' : 'transparent'}`, color: 'var(--on-surface)',
                    }}
                  >
                    <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--surface-highest)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                      {e === 'subiendo' ? <Spinner size={20} /> : <Icon name={e === 'ok' ? 'check' : DOCS[d].icon} size={21} fill color={e === 'ok' ? 'var(--secondary)' : 'var(--on-surface-variant)'} />}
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
          </>
        )}

        {/* ---------------- 5. Ticket ---------------- */}
        {paso === 'listo' && ticket && (
          <>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--on-surface-variant)', lineHeight: 1.5 }}>
              Recibimos tu inscripción como <b style={{ color: 'var(--on-surface)' }}>{info?.label}</b>. Domix revisará tus documentos y te avisará por WhatsApp.
            </p>
            <div style={{ borderRadius: 24, border: '1px solid var(--outline-variant)', background: 'var(--surface-lowest)', overflow: 'hidden', boxShadow: 'var(--elev-2)' }}>
              <div style={{ padding: '26px 20px 20px', textAlign: 'center' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=170x170&margin=0&data=${encodeURIComponent(ticket.codigo)}`}
                  alt={`QR ${ticket.codigo}`} width={150} height={150} style={{ margin: '0 auto 16px', display: 'block' }}
                />
                <div style={{ font: '700 11px Manrope,sans-serif', color: 'var(--on-surface-variant)', letterSpacing: '.12em' }}>TICKET DE INSCRIPCIÓN</div>
                <div style={{ font: "800 30px 'IBM Plex Mono',monospace", letterSpacing: '.14em', marginTop: 6 }}>{ticket.codigo}</div>
              </div>
              <div style={{ borderTop: '2px dashed var(--outline-variant)', padding: '16px 20px', display: 'flex', gap: 12, alignItems: 'center' }}>
                <Icon name={(ESTADOS[ticket.estado] || ESTADOS.pendiente).icon} size={24} fill color={(ESTADOS[ticket.estado] || ESTADOS.pendiente).color} />
                <div style={{ flex: 1 }}>
                  <div style={{ font: '700 11px Manrope,sans-serif', color: 'var(--on-surface-variant)', letterSpacing: '.08em' }}>ESTADO</div>
                  <div style={{ font: '800 16px Manrope,sans-serif', color: (ESTADOS[ticket.estado] || ESTADOS.pendiente).color }}>{(ESTADOS[ticket.estado] || ESTADOS.pendiente).texto}</div>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { i: 'task_alt', t: 'Solicitud recibida', d: 'Ya tienes tu ticket. Guárdalo con una captura de pantalla.', ok: true },
                { i: 'fact_check', t: 'Revisión de documentos', d: 'Domix verifica tus papeles y tu vehículo (cerca de 24 horas).' },
                { i: 'verified', t: 'Cuenta aprobada', d: 'Entras con tu celular y la contraseña que creaste.' },
                { i: 'moped', t: 'Empiezas a recibir viajes', d: info?.id === 'placa_blanca' ? 'Te programamos salidas a Cali por turno.' : 'Te llegan los servicios cercanos.' },
              ].map((s) => (
                <div key={s.t} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <span style={{ width: 34, height: 34, borderRadius: '50%', background: s.ok ? 'var(--secondary-container)' : 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                    <Icon name={s.i} size={18} fill color={s.ok ? 'var(--secondary)' : 'var(--on-surface-variant)'} />
                  </span>
                  <span>
                    <span style={{ display: 'block', font: '800 13.5px Manrope,sans-serif' }}>{s.t}</span>
                    <span style={{ display: 'block', font: '500 12.5px/1.45 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>{s.d}</span>
                  </span>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <a href={`https://wa.me/573157924906?text=${encodeURIComponent(`Hola Domix, me inscribí como conductor. Mi ticket es ${ticket.codigo}`)}`} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                <Button full icon="chat">Avisar a Domix por WhatsApp</Button>
              </a>
              <Button full variant="outlined" onClick={() => { setError(''); setResultado(null); setConsulta({ ticket: ticket.codigo, celular: form.celular || consulta.celular }); setPaso('consulta'); }} icon="refresh">Ver el estado de mi solicitud</Button>
              <a href="/" style={{ textAlign: 'center', font: '700 13px Manrope,sans-serif', color: 'var(--on-surface-variant)', padding: 8 }}>Ir a iniciar sesión</a>
            </div>
          </>
        )}

        {/* ---------------- Consulta de estado ---------------- */}
        {paso === 'consulta' && (
          <form onSubmit={consultar} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Field label="Ticket" icon="confirmation_number" value={consulta.ticket} onChange={(e) => setConsulta((c) => ({ ...c, ticket: e.target.value.toUpperCase() }))} placeholder="INS-A1B2C3" />
            <Field label="Celular con el que te inscribiste" icon="call" type="tel" inputMode="tel" value={consulta.celular} onChange={(e) => setConsulta((c) => ({ ...c, celular: fmtCel(e.target.value) }))} placeholder="315 792 4906" />
            <Button full type="submit" icon="search" disabled={busy}>{busy ? 'Consultando…' : 'Consultar'}</Button>

            {resultado && (
              <div style={{ marginTop: 6, padding: 18, borderRadius: 18, background: 'var(--surface-container)', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <Icon name={(ESTADOS[resultado.estado] || ESTADOS.pendiente).icon} size={28} fill color={(ESTADOS[resultado.estado] || ESTADOS.pendiente).color} />
                <div>
                  <div style={{ font: '800 16px Manrope,sans-serif', color: (ESTADOS[resultado.estado] || ESTADOS.pendiente).color }}>
                    {(ESTADOS[resultado.estado] || ESTADOS.pendiente).texto}
                  </div>
                  <div style={{ font: '500 13px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 4 }}>
                    {resultado.estado === 'aprobada' && '¡Listo! Ya puedes iniciar sesión con tu celular y tu contraseña.'}
                    {resultado.estado === 'pendiente' && 'Estamos revisando tus documentos. Te avisamos por WhatsApp.'}
                    {resultado.estado === 'rechazada' && (resultado.notas ? `Domix pidió cambios: ${resultado.notas}` : 'Domix pidió cambios en tu solicitud. Escríbenos por WhatsApp.')}
                    {resultado.estado === 'borrador' && 'Tu solicitud quedó incompleta: faltan documentos por subir.'}
                  </div>
                  {resultado.estado === 'aprobada' && <a href="/" style={{ display: 'inline-block', marginTop: 10, font: '800 13px Manrope,sans-serif', color: 'var(--primary)' }}>Iniciar sesión →</a>}
                </div>
              </div>
            )}
          </form>
        )}

        {error && (
          <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start', padding: 13, borderRadius: 14, background: 'var(--error-container)', color: 'var(--on-error-container)', font: '600 12.5px/1.45 Manrope,sans-serif', marginTop: 14 }}>
            <Icon name="error" size={18} fill /> <span>{error}</span>
          </div>
        )}
      </div>
      </div>

      {/* Barra de acción: siempre a la vista, el contenido se desplaza detrás */}
      {['datos', 'cuenta', 'vehiculo', 'docs'].includes(paso) && (
        <div style={{ flex: 'none', padding: '12px 16px 20px', background: 'var(--surface)', borderTop: '1px solid var(--outline-variant)', zIndex: 20 }}>
          <div style={caja}>
            {paso === 'docs' ? (
              <Button full onClick={enviar} disabled={busy || faltan.length > 0} icon="send" style={{ opacity: faltan.length > 0 ? 0.55 : 1 }}>
                {busy ? 'Enviando…' : faltan.length > 0 ? `Faltan ${faltan.length} documento${faltan.length > 1 ? 's' : ''}` : 'Enviar solicitud'}
              </Button>
            ) : (
              <Button full onClick={siguiente} icon="arrow_forward">Continuar</Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
