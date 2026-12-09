// GET /api/global/stats: the Global Leaderboard page (every tracked group, public data only, cached 10 minutes).
// The answer is about 200 KB of JSON; this server has no compression middleware, so it is gzipped here (about 36 KB).
const express = require('express');
const zlib = require('zlib');
const { globalStats, globalGroupDetail } = require('../services/globalStats');

const router = express.Router();
let packed = { stats: null, json: null, gz: null };

router.get('/stats', (req, res) => {
  try {
    const stats = globalStats();
    if (packed.stats !== stats) {                   // a new build: pack it once, not on every request
      const json = Buffer.from(JSON.stringify(stats));
      packed = { stats, json, gz: zlib.gzipSync(json) };
    }
    // browsers ask again every time (the server keeps its own copy for 10 minutes): a copy kept by the browser could
    // be from before a deploy and miss what the new page expects
    res.set('Cache-Control', 'no-cache');
    res.set('Content-Type', 'application/json; charset=utf-8');
    res.set('Vary', 'Accept-Encoding');
    if (/\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      res.set('Content-Encoding', 'gzip');
      return res.send(packed.gz);
    }
    res.send(packed.json);
  } catch (err) {
    console.error('[global] stats failed:', err.message);
    res.status(500).json({ error: 'Could not build the global stats' });
  }
});

// GET /api/global/group/:id: one listed group's skills, bosses and members per period, for the spotlight pop-over.
// Built with the stats above (same 10-minute copy, public data only); unlisted and unknown groups are 404.
router.get('/group/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid group id' });
  try {
    const detail = globalGroupDetail(id);
    if (!detail) return res.status(404).json({ error: 'Group not found' });
    res.set('Cache-Control', 'no-cache');
    res.json(detail);
  } catch (err) {
    console.error('[global] group detail failed:', err.message);
    res.status(500).json({ error: 'Could not load this group' });
  }
});

module.exports = router;
