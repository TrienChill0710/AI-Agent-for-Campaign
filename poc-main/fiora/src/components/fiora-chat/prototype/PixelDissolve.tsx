import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { densityAt, BAYER, COLORS, visibleBounds } from "./pixelDissolveCore";

export type Point = { x: number; y: number };
export type Quad = readonly [Point, Point, Point, Point];
export interface PixelDissolveProps {
  active: boolean;
  /** Return the element's screen-space corners, clockwise from top-left. */
  getQuad: () => Quad | null;
  /** Optional viewport clip, e.g. editor canvas excluding side panels. */
  getClip?: () => { left: number; top: number; right: number; bottom: number } | null;
  pixelSize?: number;
  intensity?: number;
  speed?: number;
  zIndex?: number;
  outline?: { color: string; width: number };
}

/** DOM helper for unrotated elements. For rotation use the editor's world-to-screen transform. */
export function rectQuad(el: Element): Quad {
  const r = el.getBoundingClientRect();
  return [{x:r.left,y:r.top},{x:r.right,y:r.top},{x:r.right,y:r.bottom},{x:r.left,y:r.bottom}];
}

export function PixelDissolve(props: PixelDissolveProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lastTime = useRef(1.5);
  const latest = useRef(props);
  latest.current = props;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || (!props.active && canvas.width <= 1)) return;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0, last = 0, time = props.active ? 1.5 : lastTime.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fadeUntil = performance.now() + 200;
    const MAX_CELLS = 180_000;
    const MAX_BITMAP = 4_000_000;
    const finite = (n: number, fallback: number) => Number.isFinite(n) ? n : fallback;
    function frame(now: number) {
      if (!canvas || !ctx) return;
      if (!props.active && now >= fadeUntil) {
        canvas.style.visibility = "hidden";
        canvas.width = canvas.height = 1;
        return;
      }
      raf = requestAnimationFrame(frame);
      if (last && now-last < 32) return;
      const p = latest.current;
      if (props.active && last && !reduced.matches) time += Math.min((now-last)/1000, .075)*Math.max(0,finite(p.speed ?? 1,1));
      last = now;
      const q = p.getQuad();
      const clip = p.getClip?.();
      const b = q && clip !== null && visibleBounds(q, innerWidth, innerHeight, clip);
      if (!q || !b) { canvas.style.visibility = "hidden"; return; }
      lastTime.current = time;
      const w=b.right-b.left, h=b.bottom-b.top;
      const dpr=Math.min(devicePixelRatio || 1, 2, Math.sqrt(MAX_BITMAP/(w*h)), 4096/w,4096/h);
      const bw=Math.max(1,Math.floor(w*dpr)),bh=Math.max(1,Math.floor(h*dpr));
      if(canvas.width!==bw || canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
      Object.assign(canvas.style,{visibility:"visible",left:`${b.left}px`,top:`${b.top}px`,width:`${w}px`,height:`${h}px`});
      ctx.setTransform(bw/w,0,0,bh/h,0,0);
      ctx.clearRect(0,0,w,h);
      const [a,c,,d]=q;
      const ax=c.x-a.x,ay=c.y-a.y,bx=d.x-a.x,by=d.y-a.y;
      // Normalize before inversion to avoid overflow for very large bounds.
      const scale=Math.max(Math.abs(ax),Math.abs(ay),Math.abs(bx),Math.abs(by));
      if(!Number.isFinite(scale)||scale<=0)return;
      const A=ax/scale,B=ay/scale,C=bx/scale,D=by/scale,det=A*D-B*C;
      if(!Number.isFinite(det)||det===0)return;
      ctx.save();
      ctx.beginPath();
      q.forEach((pt,i)=>{if(i) ctx.lineTo(pt.x-b.left,pt.y-b.top); else ctx.moveTo(pt.x-b.left,pt.y-b.top);});
      ctx.closePath();ctx.clip();
      // Bound CPU cost by visible screen area, never full artwork dimensions.
      const step=Math.max(1,finite(p.pixelSize??3,3),Math.ceil(Math.sqrt(w*h/MAX_CELLS)));
      const opacity=Math.max(0,Math.min(1,finite(p.intensity??.85,.85)));
      const startX=Math.floor(b.left/step),startY=Math.floor(b.top/step);
      const endX=Math.ceil(b.right/step),endY=Math.ceil(b.bottom/step);
      for(let j=startY;j<endY;j++)for(let i=startX;i<endX;i++){
        const X=((i+.5)*step-a.x)/scale,Y=((j+.5)*step-a.y)/scale;
        const u=(X*D-Y*C)/det,v=(Y*A-X*B)/det;
        if(u<0||u>1||v<0||v>1)continue;
        const f=densityAt(u,v,i,j,time);
        if(f*64<=BAYER[j%8][i%8]+.5)continue;
        ctx.fillStyle=COLORS[Math.min(4,Math.floor(f*5))];
        ctx.globalAlpha=opacity*(.65+.35*f);
        ctx.fillRect(i*step-b.left,j*step-b.top,step,step);
      }
      if (p.outline) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = p.outline.color;
        // The quad clips the outer half of the stroke.
        ctx.lineWidth = p.outline.width * 2;
        ctx.stroke();
      }
      ctx.restore();
    }
    raf=requestAnimationFrame(frame);
    return ()=>{cancelAnimationFrame(raf);};
  },[props.active]);
  if(typeof document==="undefined")return null;
  return createPortal(<canvas ref={ref} width={1} height={1} tabIndex={-1} aria-hidden="true" data-artwork-processing-overlay={props.active ? "active" : "idle"} style={{
    position:"fixed",left:0,top:0,width:0,height:0,pointerEvents:"none",
    zIndex:props.zIndex??100,opacity:props.active?1:0,
    transition:"opacity 200ms ease",imageRendering:"pixelated",
  }}/>,document.body);
}
