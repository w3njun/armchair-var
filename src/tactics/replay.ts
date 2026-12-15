import { roundRectPath } from '../components/lineArt';
import { draw } from './draw';
import { leadingEdge } from './rig.ts';
import { camera, type Actor, type Reconstruction } from './scene.ts';

// The game and private reviewer must show the same labels at the same frame.
export function drawReplay(id: string, ...frame: Parameters<typeof draw>) {
  draw(...frame);
  const [brush, , scene, angle, time, { paused }] = frame;
  if (id === 'estrada-keeper-2022' && angle === 2 && paused && Math.abs(time) < .001) {
    keeperCheck(brush, scene);
  }
}

// The four labels belong to the high camera at the header. Anchor each pointer
// to the same playable edge used by the offside markers, including the keeper.
function keeperCheck(brush: CanvasRenderingContext2D, scene: Reconstruction) {
  const { screen } = camera(scene, 2, 0);
  const opponents = scene.actors
    .filter(person => person.team === 'defence' || person.team === 'keeper')
    .sort((a, b) => leadingEdge(b)[0] - leadingEdge(a)[0]);
  const [last, second] = opponents;
  const keeper = opponents.find(person => person.team === 'keeper');
  if (!keeper || !second) return;

  const ink = '#0c1427';
  const white = '#f8faff';
  brush.save();
  brush.font = 'bold 32px system-ui';
  brush.textBaseline = 'middle';
  brush.textAlign = 'center';

  function label(text: string, x: number, y: number, colour: string, person?: Actor) {
    if (person) {
      const point = screen(leadingEdge(person)).point;
      brush.beginPath();
      brush.moveTo(x, y);
      brush.lineTo(...point);
      brush.lineWidth = 8;
      brush.strokeStyle = ink;
      brush.stroke();
      brush.lineWidth = 4;
      brush.strokeStyle = colour;
      brush.stroke();
      brush.beginPath();
      brush.arc(...point, 9, 0, 2 * Math.PI);
      brush.fillStyle = colour;
      brush.fill();
      brush.strokeStyle = ink;
      brush.lineWidth = 3;
      brush.stroke();
    }
    const width = brush.measureText(text).width + 34;
    brush.fillStyle = ink;
    roundRectPath(brush, x - width / 2, y - 27, width, 54, 11);
    brush.fill();
    brush.fillStyle = colour;
    brush.fillText(text, x, y);
  }

  const [line] = leadingEdge(second);
  brush.beginPath();
  brush.moveTo(...screen([line, -3, 0]).point);
  brush.lineTo(...screen([line, 3, 0]).point);
  brush.setLineDash([12, 9]);
  brush.lineWidth = 4;
  brush.strokeStyle = white;
  brush.stroke();
  brush.setLineDash([]);
  label('← Goal', 104, 55, white);
  label('Last defender', 166, 353, white, last);
  label('2nd last', 726, 77, white, second);
  label('Keeper', 799, 413, scene.kits.keeper.shirt, keeper);
  label('Runner', 223, 213, '#d3ff75', scene.actors[0]);
  brush.restore();
}
