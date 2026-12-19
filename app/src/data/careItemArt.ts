import type { CareItemId } from '../core/items';

// お世話アイテムの絵（assets/care-items。依頼書 docs/codex/CARE_ITEMS_PROMPT.md）
export const CARE_ITEM_ART: Record<CareItemId, number> = {
  'tool-brush': require('../../assets/care-items/tool-brush.webp'),
  'tool-nail-clipper': require('../../assets/care-items/tool-nail-clipper.webp'),
  'tool-ear-care': require('../../assets/care-items/tool-ear-care.webp'),
  'toy-teaser': require('../../assets/care-items/toy-teaser.webp'),
  'food-bonito': require('../../assets/care-items/food-bonito.webp'),
  'food-fish': require('../../assets/care-items/food-fish.webp'),
  'food-tuna': require('../../assets/care-items/food-tuna.webp'),
};
