// Pure tackle purchasing, ownership, and equipment locker (§2.16, §6.8, §9.1).

import { itemById } from '../data/tackle-catalog.js';

/**
 * Returns true if the player already owns itemId.
 */
export function ownsItem(save, itemId) {
  return Boolean(save?.owned?.includes(itemId));
}

/**
 * Checks whether save can buy itemId: returns { ok, reason } ('owned' | 'coin' | 'invalid').
 */
export function canBuy(save, itemId) {
  const item = itemById(itemId);
  if (!save || !item) return { ok: false, reason: 'invalid' };
  if (ownsItem(save, itemId)) return { ok: false, reason: 'owned' };
  if ((save.purse || 0) < item.price) return { ok: false, reason: 'coin' };
  return { ok: true, reason: null };
}

/**
 * Purchases itemId if valid: deducts price from purse, adds to owned, equips (or unlocks pass).
 */
export function buyItem(save, itemId) {
  const check = canBuy(save, itemId);
  if (!check.ok) return check;
  const item = itemById(itemId);
  save.purse -= item.price;
  save.owned.push(item.id);
  if (item.unlocksWater) {
    if (!save.unlockedWaters.includes(item.unlocksWater)) {
      save.unlockedWaters.push(item.unlocksWater);
    }
  } else if (save.equipped && item.kind in save.equipped) {
    save.equipped[item.kind] = item.id;
  }
  return { ok: true, reason: null };
}

/**
 * Equips an owned tackle item into save.equipped[item.kind] (§6.8).
 */
export function equipItem(save, itemId) {
  const item = itemById(itemId);
  if (!save || !item) return { ok: false, reason: 'invalid' };
  if (!ownsItem(save, itemId)) return { ok: false, reason: 'not-owned' };
  if (item.kind !== 'pass' && save.equipped) {
    save.equipped[item.kind] = item.id;
  }
  return { ok: true, reason: null };
}
