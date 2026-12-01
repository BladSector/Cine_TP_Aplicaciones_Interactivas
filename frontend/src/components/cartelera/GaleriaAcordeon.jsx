'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { gsap } from 'gsap';

import './AccordionGallery.css';

const ELEMENTOS_PREDETERMINADOS = [
  { image: 'https://picsum.photos/id/1015/900/1200', etiqueta: 'Canyon', link: '#' },
  { image: 'https://picsum.photos/id/1018/900/1200', etiqueta: 'Ridgeline', link: '#' },
  { image: 'https://picsum.photos/id/1039/900/1200', etiqueta: 'Falls', link: '#' },
  { image: 'https://picsum.photos/id/1043/900/1200', etiqueta: 'Harbour', link: '#' },
  { image: 'https://picsum.photos/id/1044/900/1200', etiqueta: 'Skyline', link: '#' }
];

const GaleriaAcordeon = ({
  elementos = ELEMENTOS_PREDETERMINADOS,
  indicePredeterminado = 2,
  colorAcento = '#ffffff',
  colorSuperposicion = '#060010',
  colorTexto = '#ffffff',
  alto = 460,
  separacion = 10,
  radio = 16,
  proporcionExpansion = 0.52,
  orientacion = 'horizontal',
  duracion = 0.6,
  curvaAnimacion = 'power3.out',
  paralaje = 0.5,
  inclinacion = 8,
  escalonado = 0.06,
  activador = 'hover',
  avanceAutomaticoMs = 2800,
  mostrarEtiquetas = true,
  escalaGrises = true,
  className = ''
}) => {
  const referenciaRaiz = useRef(null);
  const referenciasPaneles = useRef([]);
  const referenciasMedios = useRef([]);
  const referenciasBarras = useRef([]);
  const referenciasTextos = useRef([]);
  const referenciaLineaTiempo = useRef(null);
  const referenciaPrimeraEjecucion = useRef(true);
  const referenciaTamanioMedio = useRef(320);

  const vertical = orientacion === 'vertical';
  const cantidad = elementos.length;
  const [activo, establecerActivo] = useState(Math.min(Math.max(indicePredeterminado, 0), cantidad - 1));
  const [esMovilTactil, establecerEsMovilTactil] = useState(false);

  const prefiereMovimientoReducido =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const aplicarDistribucion = useCallback(
    animar => {
      const paneles = referenciasPaneles.current;
      if (!paneles.length) return;

      const proporcion = Math.min(Math.max(proporcionExpansion, 0.2), 0.9);
      const crecimiento = cantidad > 1 ? (proporcion * (cantidad - 1)) / (1 - proporcion) : 1;
      const tamanioMedio = referenciaTamanioMedio.current;

      referenciaLineaTiempo.current?.kill();
      const duracionEfectiva = animar && !prefiereMovimientoReducido ? duracion : 0;
      const lineaTiempo = gsap.timeline();

      paneles.forEach((panel, i) => {
        if (!panel) return;
        const esActivo = i === activo;
        const medio = referenciasMedios.current[i];
        const barra = referenciasBarras.current[i];
        const texto = referenciasTextos.current[i];

        const rotacion = esActivo ? 0 : i < activo ? inclinacion : -inclinacion;
        const propiedadRotacion = vertical ? { rotateX: -rotacion } : { rotateY: rotacion };

        lineaTiempo.to(panel, { flexGrow: esActivo ? crecimiento : 1, ...propiedadRotacion, duration: duracionEfectiva, ease: curvaAnimacion }, 0);

        if (medio) {
          const desplazamientoRelativo = Math.max(-1.5, Math.min(1.5, activo - i));
          const desplazamiento = desplazamientoRelativo * paralaje * tamanioMedio * 0.06;
          const nivelGris = escalaGrises ? (esActivo ? 0 : 1) : 0;
          lineaTiempo.to(
            medio,
            {
              xPercent: -50,
              yPercent: -50,
              x: vertical ? 0 : esActivo ? 0 : desplazamiento,
              y: vertical ? (esActivo ? 0 : desplazamiento) : 0,
              '--ag-gray': nivelGris,
              '--ag-dim': esActivo ? 0 : 0.35,
              duration: duracionEfectiva,
              ease: curvaAnimacion
            },
            0
          );
        }

        if (mostrarEtiquetas && barra && texto) {
          if (esActivo) {
            lineaTiempo.to([barra, texto], { opacity: 1, x: 0, duration: duracionEfectiva, ease: curvaAnimacion, stagger: prefiereMovimientoReducido ? 0 : escalonado }, 0);
          } else {
            lineaTiempo.to([barra, texto], { opacity: 0, x: -14, duration: duracionEfectiva * 0.6, ease: curvaAnimacion }, 0);
          }
        }
      });

      referenciaLineaTiempo.current = lineaTiempo;
    },
    [
      activo,
      cantidad,
      proporcionExpansion,
      duracion,
      curvaAnimacion,
      vertical,
      inclinacion,
      paralaje,
      escalaGrises,
      mostrarEtiquetas,
      escalonado,
      prefiereMovimientoReducido
    ]
  );

  useEffect(() => {
    const elemento = referenciaRaiz.current;
    if (!elemento) return;

    const medir = () => {
      const rectangulo = elemento.getBoundingClientRect();
      const total = vertical ? rectangulo.height : rectangulo.width;
      const utilizable = Math.max(total - separacion * (cantidad - 1), 120);
      const tamanio = Math.max(140, utilizable * Math.min(Math.max(proporcionExpansion, 0.2), 0.9) * 1.22);
      referenciaTamanioMedio.current = tamanio;
      elemento.style.setProperty('--ag-media-size', `${tamanio}px`);
      aplicarDistribucion(!referenciaPrimeraEjecucion.current);
    };

    medir();
    const observadorTamanio = new ResizeObserver(medir);
    observadorTamanio.observe(elemento);
    return () => observadorTamanio.disconnect();
  }, [aplicarDistribucion, separacion, cantidad, proporcionExpansion, vertical]);

  useEffect(() => {
    aplicarDistribucion(!referenciaPrimeraEjecucion.current);
    referenciaPrimeraEjecucion.current = false;
  }, [aplicarDistribucion]);

  useEffect(
    () => () => {
      referenciaLineaTiempo.current?.kill();
    },
    []
  );

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const medio = window.matchMedia('(max-width: 640px) and (pointer: coarse)');
    const actualizarModo = () => establecerEsMovilTactil(medio.matches);
    actualizarModo();
    medio.addEventListener('change', actualizarModo);
    return () => medio.removeEventListener('change', actualizarModo);
  }, []);

  useEffect(() => {
    if (!esMovilTactil || prefiereMovimientoReducido || cantidad < 2) return undefined;
    const temporizador = window.setInterval(() => {
      if (!document.hidden) establecerActivo(actual => (actual + 1) % cantidad);
    }, avanceAutomaticoMs);
    return () => window.clearInterval(temporizador);
  }, [avanceAutomaticoMs, cantidad, esMovilTactil, prefiereMovimientoReducido]);

  const gestionarEntradaPuntero = i => {
    if (activador === 'hover') establecerActivo(i);
  };

  const gestionarClic = (i, elementoItem, evento) => {
    if (i !== activo) {
      establecerActivo(i);
      if (!elementoItem.link) evento.preventDefault();
    }
  };

  const gestionarTeclaPresionada = (i, evento) => {
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') {
      evento.preventDefault();
      establecerActivo((i + 1) % cantidad);
    } else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      establecerActivo((i - 1 + cantidad) % cantidad);
    }
  };

  return (
    <div
      ref={referenciaRaiz}
      className={`accordion-gallery${vertical ? ' accordion-gallery--vertical' : ''}${className ? ` ${className}` : ''}`}
      style={{
        '--ag-accent': colorAcento,
        '--ag-overlay': colorSuperposicion,
        '--ag-text': colorTexto,
        '--ag-gap': `${separacion}px`,
        '--ag-radius': `${radio}px`,
        height: vertical ? `${Math.round(alto * 1.6)}px` : `${alto}px`
      }}
      role="list"
      aria-label="Image accordion gallery"
    >
      {elementos.map((elementoItem, i) => {
        const esActivo = i === activo;
        const Etiqueta = elementoItem.link ? 'a' : 'div';
        return (
          <Etiqueta
            key={i}
            ref={elemento => (referenciasPaneles.current[i] = elemento)}
            className={`ag-panel${esActivo ? ' ag-panel--active' : ''}`}
            style={{ borderRadius: `${radio}px` }}
            href={elementoItem.link || undefined}
            onClick={evento => gestionarClic(i, elementoItem, evento)}
            onMouseEnter={() => gestionarEntradaPuntero(i)}
            onFocus={() => establecerActivo(i)}
            onKeyDown={evento => gestionarTeclaPresionada(i, evento)}
            role="listitem"
            tabIndex={0}
            aria-current={esActivo ? 'true' : undefined}
            aria-label={elementoItem.etiqueta}
          >
            <span className="ag-panel__frame">
              <span className="ag-panel__media" ref={elemento => (referenciasMedios.current[i] = elemento)}>
                <img src={elementoItem.image} alt={elementoItem.alt || elementoItem.etiqueta || ''} draggable="false" />
              </span>
              <span className="ag-panel__overlay" aria-hidden="true" />
            </span>
            {mostrarEtiquetas && (
              <span className="ag-panel__label" aria-hidden="true">
                <span className="ag-panel__bar" ref={elemento => (referenciasBarras.current[i] = elemento)} />
                <span className="ag-panel__text" ref={elemento => (referenciasTextos.current[i] = elemento)}>
                  {elementoItem.etiqueta}
                </span>
              </span>
            )}
          </Etiqueta>
        );
      })}
    </div>
  );
};

export default GaleriaAcordeon;
