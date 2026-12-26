type Trozo = {
  type?: string;
  facadeModuleId?: string | null;
  imports?: string[];
  isEntry?: boolean;
  fileName?: string;
  viteMetadata?: { importedCss?: Set<string> };
};
export type Paquete = Record<string, unknown>;

/** Etiquetas para traer una pantalla junto con la página, sin esperar a que el código la pida. */
export function etiquetasPantalla(
  paquete: Paquete,
  pantalla: string,
  foto?: string | RegExp,
): string[] {
  const trozos = Object.values(paquete) as Trozo[];
  const t = trozos.find((x) =>
    x.facadeModuleId?.replace(/\\/g, '/').endsWith(`/screens/${pantalla}.tsx`),
  );
  if (!t?.fileName) return [];
  const entrada = new Set(trozos.filter((x) => x.isEntry).map((x) => x.fileName));
  const js = [t.fileName, ...(t.imports ?? [])].filter((f) => !entrada.has(f));
  const css = new Set<string>();
  for (const f of js)
    (paquete[f] as Trozo | undefined)?.viteMetadata?.importedCss?.forEach((c) => css.add(c));
  const imagen =
    foto instanceof RegExp ? Object.keys(paquete).find((f) => foto.test(f)) : foto?.slice(1);
  return [
    ...(imagen ? [`<link rel="preload" as="image" fetchpriority="high" href="/${imagen}">`] : []),
    ...js.map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`),
    ...[...css].map((f) => `<link rel="preload" as="style" crossorigin href="/${f}">`),
  ];
}

/** Pide la letra de la marca (y la pantalla inicial) junto con la página. */
export function precargarFuentes(pantalla?: string, foto?: string | RegExp) {
  return {
    name: 'domix-fuentes',
    enforce: 'post' as const,
    transformIndexHtml: {
      order: 'post' as const,
      handler(html: string, { bundle }: { bundle?: Paquete }) {
        const letras = Object.keys(bundle ?? {})
          .filter((f) => /manrope-latin-(400|700)-normal.*\.woff2$/.test(f))
          .map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/${f}">`);
        const pagina = bundle && pantalla ? etiquetasPantalla(bundle, pantalla, foto) : [];
        return html.replace('</title>', `</title>\n    ${[...letras, ...pagina].join('\n    ')}`);
      },
    },
  };
}
