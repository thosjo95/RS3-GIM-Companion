const db = require('../database');

// Clue scroll history for the Global Leaderboard: each daily snapshot also keeps the clue scrolls completed that day,
// so clues gained this week / month / year can be worked out (the hiscores only give the count so far).
// Stored in snapshots.clues_json as [easy, medium, hard, elite, master].

const CLUE_FIELDS = ['Clue Scrolls Easy', 'Clue Scrolls Medium', 'Clue Scrolls Hard', 'Clue Scrolls Elite', 'Clue Scrolls Master'];

// hiscores activities -> [easy, medium, hard, elite, master], or null when the hiscores gave no clue counts
// (private hiscores, or a player with none ranked): then nothing is stored, rather than zeros that would look like a reset
function cluesFromActivities(activities) {
  if (!activities) return null;
  const tiers = CLUE_FIELDS.map(f => (Number.isFinite(activities[f]) && activities[f] > 0 ? activities[f] : 0));
  return CLUE_FIELDS.some(f => Number.isFinite(activities[f])) ? tiers : null;
}

// Puts the clue counts on the player's snapshot for that day. Call it right after the snapshot row is written;
// a later sync the same day overwrites it, so the day ends with its newest count.
function saveClueSnapshot(playerId, date, activities) {
  const tiers = cluesFromActivities(activities);
  if (!tiers) return;
  db.prepare('UPDATE snapshots SET clues_json = ? WHERE player_id = ? AND snapshot_date = ?')
    .run(JSON.stringify(tiers), playerId, date);
}

module.exports = { CLUE_FIELDS, cluesFromActivities, saveClueSnapshot };
