import catalog from './catalog.json';

export type Profile = { id: string; recipe: string; still: string; roll: string };
export const breeds = new Set(catalog.map(c => c.id));
const special = ['maine-coon', 'maine-coon-black', 'british-black', 'hachiware'];
const numberIn = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

// Only editor parameters cross the save boundary. No input file, path or photo data.
export function validRecipe(recipe: string, id: string) {
  if (typeof recipe !== 'string' || recipe.length > 16000 || !breeds.has(id)) return false;
  try {
    const parts = JSON.parse(recipe);
    if (!Array.isArray(parts) || parts.length !== 8) return false;
    const first = parts[0];
    if ((first.base ?? special[first.model ?? 0]) !== id) return false;
    if (first.base && (special.includes(first.base) || first.model)) return false;
    if (first.model != null && ![0, 1, 2, 3].includes(first.model)) return false;
    const color = (c: unknown) => c === null || (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c));
    for (const [index, p] of parts.entries()) {
      if (!color(p.color) || ![0,1,2].includes(p.size) || typeof p.flat !== 'boolean') return false;
      if (Object.keys(p).some(k => !['color','size','flat',...(index ? [] : ['base','model','dots','slim','detail','fur'])].includes(k))) return false;
    }
    if (first.fur != null && !numberIn(first.fur,-100,100)) return false;
    for (const flag of [first.dots,first.slim]) if (flag != null && typeof flag !== 'boolean') return false;
    for (const [key, part] of Object.entries(first.detail ?? {})) {
      if (!/^[0-8]$/.test(key) || !part || typeof part !== 'object') return false;
      const p = part as Record<string, unknown>;
      if (Object.keys(p).some(k => !['size','width','tilt','intensity','color','corrections','length','thick'].includes(k))) return false;
      if (!color(p.color) || !numberIn(p.size,70,150) || !numberIn(p.width,70,150) ||
          (p.length != null && !numberIn(p.length,60,170)) || (p.thick != null && !numberIn(p.thick,60,180)) ||
          !numberIn(p.tilt,-35,35) || !numberIn(p.intensity,0,100) || !p.corrections || typeof p.corrections !== 'object') return false;
      for (const [pose, box] of Object.entries(p.corrections)) {
        if (!/^[0-8]$/.test(pose)) return false;
        if (box !== null && (!Array.isArray(box) || box.length !== 4 ||
          !box.every((v,i) => i < 2 ? numberIn(v,0,256) : numberIn(v,1,75)))) return false;
      }
    }
    return true;
  } catch { return false; }
}

export function validProfile(value: unknown): value is Profile {
  if (!value || typeof value !== 'object') return false;
  const { id, recipe, still, roll } = value as Profile;
  return validRecipe(recipe,id) && [still, roll].every(uri =>
    typeof uri === 'string' && uri.length < 1800000 && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(uri));
}
