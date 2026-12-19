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

// 動きの絵（assets/care-anim。依頼書 docs/codex/CARE_ANIM_PROMPT.md）。4列×2行・8コマ（耳かきの棒だけは静止画）
export const CARE_ANIM_ART = {
  snip: require('../../assets/care-anim/nail-clipper-snip.webp') as number,
  teaser: require('../../assets/care-anim/teaser-sway.webp') as number,
  earPick: require('../../assets/care-anim/ear-pick.webp') as number,
  'food-bonito': require('../../assets/care-anim/bonito-eat.webp') as number,
  'food-fish': require('../../assets/care-anim/fish-eat.webp') as number,
  'food-tuna': require('../../assets/care-anim/tuna-eat.webp') as number,
};
