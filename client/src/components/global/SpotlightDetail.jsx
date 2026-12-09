import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { loadGroupDetail } from './globalData';
import RsIcon from '../RsIcon';
import { BossIcon } from '../GameIcon';
import SkillIcon from '../common/SkillIcon';
import GimTypeLabel from '../common/GimTypeLabel';
import { CLUE_TIERS, ClueIcon } from './clueTiers';
import { fmtXp } from '../../lib/rs3';
import { groupPath } from '../../lib/seo';

// The card that opens over the Global Leaderboard when a group on a spotlight card is clicked: what that group did in
// the card's period, and who did it.
//   xp   (group of the week / month / year): the skills they trained, from GET /api/global/group/:id
//   boss (boss hunters): the bosses they killed, from the same request
//   clue (clue scrollers): the clue tiers they completed, worked out by the page from the stats it already has
// Everything is public data (hiscores snapshots and Adventurer's Logs).

const fmtInt = n => Number(n ?? 0).toLocaleString('en-US');

const KINDS = {
  xp: {
    total: (g, p) => `+${fmtXp(g[`${p}Gain`])} XP`, word: 'XP gained', show: fmtXp,
    things: 'Skills trained', members: 'Who gained it', source: 'From daily hiscores snapshots.',
    none: when => `No skill breakdown ${when} yet.`,
    icon: name => <SkillIcon name={name} size={22} />,
  },
  boss: {
    total: (g, p) => `${fmtInt(g.bossKills[p])} kills`, word: 'boss kills', show: fmtInt,
    things: 'Bosses killed', members: 'Who killed them', source: "From the members' Adventurer's Logs.",
    none: when => `No boss kills ${when}.`,
    icon: name => <BossIcon name={name} size={24} fallback={<RsIcon name="skull" size={20} />} />,
  },
  clue: {
    total: (g, p, n) => `${fmtInt(n)} clue${n === 1 ? '' : 's'}`, word: 'clue scrolls completed', show: fmtInt,
    things: 'Tiers completed', members: 'Who did them', source: 'From the RuneScape hiscores.',
    none: when => `No clue scrolls ${when}.`,
    icon: (name, i) => <ClueIcon tier={i} size={24} />,
  },
};

// one line of a list: icon, name, number, and a bar against the biggest number in the list
function BarRow({ icon, name, n, max, show, color }) {
  return (
    <div className="gl-pop-row">
      {icon}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13 }}>
          <span style={{ color: 'var(--text-bright)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</span>
          <span className="gl-num" style={{ fontSize: 13 }}>{show(n)}</span>
        </div>
        <div className="gl-bar">
          <div style={{ width: `${max > 0 ? Math.max(2, (n / max) * 100) : 0}%`, ...(color ? { background: color } : {}) }} />
        </div>
      </div>
    </div>
  );
}

function Section({ title, empty, list, row }) {
  const max = Math.max(0, ...list.map(e => e[1]));          // not always the first: clue tiers stay in tier order
  return (
    <div style={{ marginTop: 14 }}>
      <div className="gl-pop-heading">{title}</div>
      {list.length === 0 ? <div className="text-dim" style={{ fontSize: 13 }}>{empty}</div> : list.map((e, i) => row(e, i, max))}
    </div>
  );
}

// The lists to show: [name, number] pairs, largest first. For 'clue' the page passes them in (pick.clues);
// otherwise they are fetched for the group.
function useLists(pick) {
  const { group, kind, period, clues } = pick;
  const [state, setState] = useState({ lists: null, error: null });
  useEffect(() => {
    if (kind === 'clue') return undefined;
    let live = true;
    setState({ lists: null, error: null });
    loadGroupDetail(group.id)
      .then(d => live && setState({
        lists: kind === 'xp'
          ? { things: d.skills[period] ?? [], members: d.memberXp[period] ?? [] }
          : { things: d.bosses[period] ?? [], members: d.memberKills[period] ?? [] },
        error: null,
      }))
      .catch(e => live && setState({ lists: null, error: e.message }));
    return () => { live = false; };
  }, [group.id, kind, period]);
  if (kind === 'clue') return { lists: clues, error: null };
  return state;
}

// pick: { group, kind: 'xp' | 'boss' | 'clue', period, when ('this week', 'all time', ...), place (0, 1, 2), total,
//         clues (for 'clue': { things, members }) }; color: the place's gold, silver or bronze
export default function SpotlightDetail({ pick, color, onClose, onOpenGroup }) {
  const { group, kind, period, when, place } = pick;
  const k = KINDS[kind];
  const { lists, error } = useLists(pick);
  const closeRef = useRef(null);

  // Escape closes; focus starts on the close button so the keyboard lands inside the card
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const open = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;      // a new tab: leave it to the browser
    e.preventDefault(); onClose(); onOpenGroup(group.id);
  };
  // clue tiers are listed in tier order (easy to master) with their own colours; everything else largest first
  const thingRow = ([name, n], i, max) => {
    const tier = kind === 'clue' ? CLUE_TIERS.findIndex(t => t.name === name) : -1;
    return <BarRow key={name} name={name} n={n} max={max} show={k.show} icon={k.icon(name, tier)}
      color={tier >= 0 ? CLUE_TIERS[tier].color : undefined} />;
  };
  const memberRow = ([rsn, n], i, max) => (
    <BarRow key={rsn} name={rsn} n={n} max={max} show={k.show} color={color} icon={<RsIcon name="player" size={20} />} />
  );

  return createPortal(
    <div className="modal-backdrop gl-pop-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal gl-pop" role="dialog" aria-modal="true" aria-labelledby="gl-pop-title">
        <div className="modal-header" style={{ gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <span className="gl-place" style={{ '--place': color }}>{place + 1}</span>
            <GimTypeLabel type={group.type} size={20} iconOnly />
            <span id="gl-pop-title" style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-bright)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{group.name}</span>
          </div>
          <button ref={closeRef} className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close" title="Close (Esc)">✕</button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: 'var(--green-bright)' }}>{k.total(group, period, pick.total)}</span>
            <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>
              {k.word} {when} · {group.members} member{group.members === 1 ? '' : 's'}
            </span>
          </div>

          {error && <div className="text-dim" style={{ marginTop: 14 }}>Could not load the details: {error}</div>}
          {!lists && !error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 18, color: 'var(--text-dim)', fontSize: 13 }}>
              <span className="spinner" style={{ width: 16, height: 16 }} />Loading…
            </div>
          )}
          {lists && (
            <>
              <Section title={k.things} empty={k.none(when)} list={lists.things} row={thingRow} />
              <Section title={k.members} empty="Nobody yet." list={lists.members} row={memberRow} />
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 14 }}>{k.source}</div>
            </>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
          <a className="btn btn-primary btn-sm" href={groupPath(group.id, group.name)} onClick={open}>Open group</a>
        </div>
      </div>
    </div>,
    document.body,
  );
}
