import type { PathCommand } from '@makeit-pod/core/artwork/engines/path/types';

export function drawPathCommands(
  ctx: CanvasRenderingContext2D | Path2D,
  paths: PathCommand[][],
  offsetX: number = 0,
  offsetY: number = 0,
) {
  if ('beginPath' in ctx) ctx.beginPath();
  for (const commands of paths) {
    for (const command of commands) {
      switch (command.type) {
        case 'M':
          ctx.moveTo(command.x + offsetX, command.y + offsetY);
          break;
        case 'L':
          ctx.lineTo(command.x + offsetX, command.y + offsetY);
          break;
        case 'Q':
          ctx.quadraticCurveTo(
            command.x1 + offsetX,
            command.y1 + offsetY,
            command.x + offsetX,
            command.y + offsetY,
          );
          break;
        case 'C':
          ctx.bezierCurveTo(
            command.x1 + offsetX,
            command.y1 + offsetY,
            command.x2 + offsetX,
            command.y2 + offsetY,
            command.x + offsetX,
            command.y + offsetY,
          );
          break;
        case 'Z':
          ctx.closePath();
          break;
      }
    }
  }
}
