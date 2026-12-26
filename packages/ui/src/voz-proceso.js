/* Voz de las llamadas: 16 kHz en ley mu, 40 ms por paquete. Corre en el hilo de audio. */
/* global AudioWorkletProcessor, registerProcessor, sampleRate */
const HZ = 16000;
const PAQUETE = 640;

const aMu = (x) => {
  const s = Math.max(-1, Math.min(1, x));
  const m = Math.log1p(255 * Math.abs(s)) / Math.log1p(255);
  return Math.round(((s < 0 ? -m : m) + 1) * 127.5);
};
const DE_MU = Float32Array.from({ length: 256 }, (_, i) => {
  const y = i / 127.5 - 1;
  return (Math.sign(y) * (Math.pow(256, Math.abs(y)) - 1)) / 255;
});

/** Micrófono: baja la frecuencia promediando, corta los silencios y entrega paquetes. */
class Boca extends AudioWorkletProcessor {
  constructor() {
    super();
    this.paso = sampleRate / HZ;
    this.fase = 0;
    this.suma = 0;
    this.n = 0;
    this.paquete = new Uint8Array(PAQUETE);
    this.i = 0;
    this.pico = 0;
    this.cola = 0;
    this.mudo = false;
    this.port.onmessage = (e) => (this.mudo = e.data === 'mudo');
  }
  process(entradas) {
    const x = entradas[0]?.[0];
    if (!x) return true;
    for (let k = 0; k < x.length; k++) {
      this.suma += x[k];
      this.n++;
      this.fase++;
      if (this.fase < this.paso) continue;
      this.fase -= this.paso;
      const v = this.suma / this.n;
      this.suma = 0;
      this.n = 0;
      this.pico = Math.max(this.pico, Math.abs(v));
      this.paquete[this.i++] = aMu(v);
      if (this.i < PAQUETE) continue;
      // Tras hablar sigue un rato más, para no comerse el final de las palabras.
      if (this.pico > 0.006) this.cola = 12;
      const nivel = this.mudo ? 0 : this.pico;
      if (!this.mudo && this.cola > 0) {
        this.cola--;
        this.port.postMessage({ voz: this.paquete.buffer, nivel }, [this.paquete.buffer]);
        this.paquete = new Uint8Array(PAQUETE);
      } else this.port.postMessage({ nivel });
      this.i = 0;
      this.pico = 0;
    }
    return true;
  }
}

/** Parlante: guarda un colchón corto para los saltos de la red y nunca deja crecer el retraso. */
class Oido extends AudioWorkletProcessor {
  constructor() {
    super();
    this.b = new Float32Array(HZ * 2);
    this.lee = 0;
    this.escribe = 0;
    this.suena = false;
    this.port.onmessage = (e) => {
      const d = new Uint8Array(e.data);
      for (let i = 0; i < d.length; i++) this.b[(this.escribe + i) % this.b.length] = DE_MU[d[i]];
      this.escribe += d.length;
      if (this.escribe - this.lee > HZ * 0.5) this.lee = this.escribe - HZ * 0.14;
    };
  }
  process(_, salidas) {
    const y = salidas[0][0];
    const paso = HZ / sampleRate;
    if (!this.suena && this.escribe - this.lee >= HZ * 0.1) this.suena = true;
    let pico = 0;
    for (let i = 0; i < y.length; i++) {
      if (!this.suena || this.lee + 1 >= this.escribe) {
        y[i] = 0;
        if (this.suena) this.suena = false;
        continue;
      }
      const a = Math.floor(this.lee);
      const f = this.lee - a;
      y[i] = this.b[a % this.b.length] * (1 - f) + this.b[(a + 1) % this.b.length] * f;
      pico = Math.max(pico, Math.abs(y[i]));
      this.lee += paso;
    }
    for (let c = 1; c < salidas[0].length; c++) salidas[0][c].set(y);
    this.t = (this.t ?? 0) + 1;
    if (this.t % 24 === 0) this.port.postMessage(pico);
    return true;
  }
}
registerProcessor('boca', Boca);
registerProcessor('oido', Oido);
