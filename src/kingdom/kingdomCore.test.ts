import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KINGDOM_DISCIPLINES, migrateLegacyProfileToKingdomSave } from './kingdomCore';

test('the kingdom menu exposes only disciplines with a playable game', () => {
  assert.deepEqual(KINGDOM_DISCIPLINES.map(({ id, availability }) => [id, availability]), [
    ['bingo', 'available'], ['blackjack', 'available'], ['defense', 'available'], ['catapult', 'available'], ['poker', 'available'],
  ]);
});

test('legacy Bingo progress can be projected into the shared contract without mutation', () => {
  const legacy = { clientId: 'player-1', name: 'Ivan', gamesPlayed: 12, wins: 7, coins: 950, unknownField: { keep: true } };
  const snapshot = JSON.stringify(legacy);
  const migrated = migrateLegacyProfileToKingdomSave(legacy);
  assert.ok(migrated);
  assert.equal(migrated.schemaVersion, 1);
  assert.equal(migrated.player, legacy);
  assert.deepEqual(migrated.disciplineStats, {
    bingo: { gamesPlayed: 12, wins: 7 }, blackjack: { gamesPlayed: 0, wins: 0 }, poker: null,defense:null,catapult:null,
  });
  assert.equal(migrated.player.coins, 950);
  assert.equal((migrated.player as unknown as { unknownField: { keep: boolean } }).unknownField.keep, true);
  assert.equal(JSON.stringify(legacy), snapshot);
});

test('invalid legacy values are rejected and negative counters are bounded', () => {
  assert.equal(migrateLegacyProfileToKingdomSave(null), null);
  assert.equal(migrateLegacyProfileToKingdomSave([]), null);
  assert.equal(migrateLegacyProfileToKingdomSave({ name: 'Missing ID' }), null);
  const migrated = migrateLegacyProfileToKingdomSave({ clientId: 'p', name: 'P', gamesPlayed: -4, wins: Infinity });
  assert.ok(migrated);
  assert.deepEqual(migrated.disciplineStats.bingo, { gamesPlayed: 0, wins: 0 });
});
