import { definePart } from '../../../gen/api';
import { mistPuff } from '../kit';

export const cloud = definePart({
  actor: 'cloud',
  build(item, ctx) {
    const b = ctx.mesh();
    mistPuff(b, Math.abs(Math.round(item.params?.look ?? 0)));
    return { mesh: b.build(), animated: true };
  },
});
