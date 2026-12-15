import { useEffect, useRef, useState } from 'react';
import { Image as Imagen, Layer, Line, Stage } from 'react-konva';
import useImage from 'use-image';
import type Konva from 'konva';
import { Eraser, Pen, Undo2, ZoomIn, ZoomOut } from 'lucide-react';
import type { Trazo } from '../datos/tipos';

// Los dibujos guardados usan estas medidas: cambiarlas los movería de lugar.
const ANCHO = 1100;
const ALTO = 450;

const COLORES = [
  { hex: '#EF4444', nombre: 'Patología' },
  { hex: '#3B82F6', nombre: 'Tratado' },
  { hex: '#10B981', nombre: 'Planificado' },
  { hex: '#F59E0B', nombre: 'Alerta' },
];

export default function Lienzo({ diente, trazos, onCambio }: {
  diente: string;
  trazos: Trazo[];
  onCambio: (t: Trazo[]) => void;
}) {
  const [imagen, estadoImagen] = useImage(`/assets/dientes/${diente}.png`);
  const caja = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(0);
  const [ampliado, setAmpliado] = useState(false);
  const [herramienta, setHerramienta] = useState<'pen' | 'eraser'>('pen');
  const [color, setColor] = useState(COLORES[0].hex);
  const enCurso = useRef<Trazo | null>(null);
  const [borrador, setBorrador] = useState<Trazo | null>(null);

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const o = new ResizeObserver(([e]) => setAncho(e.contentRect.width));
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const pequeno = ancho > 0 && ancho < 700;
  const escala = pequeno && ampliado ? 0.8 : Math.min(1, ancho / ANCHO);
  const altoVisible = ALTO * escala;
  const anchoVisible = Math.min(ancho, ANCHO * escala);
  // Al ampliar en pantallas pequeñas se muestra el centro, donde está el diente.
  const corrimiento = (anchoVisible - ANCHO * escala) / 2;

  const punto = (stage: Konva.Stage | null) => stage?.getRelativePointerPosition() ?? null;

  const actualizar = (t: Trazo | null) => {
    enCurso.current = t;
    setBorrador(t);
  };
  const empezar = (e: Konva.KonvaEventObject<PointerEvent>) => {
    if (e.evt.button > 0 || enCurso.current) return;
    const p = punto(e.target.getStage());
    if (!p) return;
    actualizar({
      id: crypto.randomUUID(), tool: herramienta, color,
      strokeWidth: herramienta === 'eraser' ? 25 : 4, points: [p.x, p.y, p.x, p.y],
    });
  };
  const seguir = (e: Konva.KonvaEventObject<PointerEvent>) => {
    const t = enCurso.current;
    const p = t && punto(e.target.getStage());
    if (t && p) actualizar({ ...t, points: [...t.points, p.x, p.y] });
  };
  const terminar = () => {
    const t = enCurso.current;
    if (!t) return;
    actualizar(null);
    onCambio([...trazos, t]);
  };

  const medidas = imagen && Math.min(ANCHO / imagen.width, ALTO / imagen.height);
  const boton = (activo: boolean) => `btn px-3 ${activo ? 'btn-principal' : 'btn-borde'}`;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={herramienta === 'pen'} onClick={() => setHerramienta('pen')} className={boton(herramienta === 'pen')}>
          <Pen size={18} aria-hidden /> Lápiz
        </button>
        <button type="button" aria-pressed={herramienta === 'eraser'} onClick={() => setHerramienta('eraser')} className={boton(herramienta === 'eraser')}>
          <Eraser size={18} aria-hidden /> Borrador
        </button>
        <button type="button" disabled={!trazos.length} onClick={() => onCambio(trazos.slice(0, -1))} className="btn btn-borde px-3">
          <Undo2 size={18} aria-hidden /> Deshacer
        </button>
        {pequeno && (
          <button type="button" onClick={() => setAmpliado(!ampliado)} className="btn btn-borde px-3">
            {ampliado ? <ZoomOut size={18} aria-hidden /> : <ZoomIn size={18} aria-hidden />} {ampliado ? 'Ver completo' : 'Ampliar'}
          </button>
        )}
      </div>
      <div role="group" aria-label="Color del lápiz" className="mb-3 flex flex-wrap gap-x-1 gap-y-1">
        {COLORES.map((c) => {
          const activo = herramienta === 'pen' && color === c.hex;
          return (
            <button key={c.hex} type="button" aria-pressed={activo} onClick={() => { setColor(c.hex); setHerramienta('pen'); }}
              className={`flex min-h-11 items-center gap-2 rounded-lg px-3 ${activo ? 'bg-menta font-semibold' : 'hover:bg-menta'}`}>
              <span aria-hidden className="size-4 rounded-full" style={{ background: c.hex }} /> {c.nombre}
            </button>
          );
        })}
      </div>
      <div ref={caja} className="relative overflow-hidden rounded-lg border border-linea bg-white" style={{ minHeight: altoVisible || 200 }}>
        {ancho > 0 && (
          <Stage
            width={anchoVisible}
            height={altoVisible}
            x={corrimiento}
            scaleX={escala}
            scaleY={escala}
            onPointerDown={empezar}
            onPointerMove={seguir}
            onPointerUp={terminar}
            onPointerLeave={terminar}
            className="cursor-crosshair touch-none"
          >
            <Layer listening={false}>
              {imagen && medidas && (
                <Imagen image={imagen} width={imagen.width * medidas} height={imagen.height * medidas}
                  x={(ANCHO - imagen.width * medidas) / 2} y={(ALTO - imagen.height * medidas) / 2} />
              )}
            </Layer>
            <Layer listening={false}>
              {[...trazos, ...(borrador ? [borrador] : [])].map((t) => (
                <Line key={t.id} points={t.points} stroke={t.color} strokeWidth={t.strokeWidth} tension={0.4} lineCap="round"
                  lineJoin="round" globalCompositeOperation={t.tool === 'eraser' ? 'destination-out' : 'source-over'} />
              ))}
            </Layer>
          </Stage>
        )}
        {estadoImagen === 'failed' && (
          <p className="absolute inset-x-0 top-3 text-center text-tinta-suave">No se pudo cargar la imagen de esta pieza.</p>
        )}
      </div>
    </div>
  );
}
