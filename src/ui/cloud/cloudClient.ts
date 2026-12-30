import type { CloudApi, CountApi, LadderApi, MapApi, PackApi } from '../../core/types';

const TIMEOUT_MS = 10_000;

/** Talks to the functions in server/autochess.sql through the web API of the database. */
export function createCloudClient(url: string, key: string): CloudApi & CountApi & LadderApi & MapApi & PackApi {
  const call = async <T>(name: string, args: Record<string, unknown>): Promise<T> => {
    const response = await fetch(`${url}/rest/v1/rpc/autochess_${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: key },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    const text = await response.text();
    return (text ? JSON.parse(text) : null) as T;
  };
  return {
    count: (counts) => call('count', { p_counts: counts }),
    joinLadder: (code, week, name, army) => call('ladder_join', { p_code: code, p_week: week, p_name: name, p_army: army }),
    ladder: (code, week) => call('ladder', { p_code: code, p_week: week }),
    startLadder: (code, week, foeId) => call('ladder_start', { p_code: code, p_week: week, p_foe: foeId }),
    winLadder: (code, week) => call('ladder_win', { p_code: code, p_week: week }),
    putPack: (code, week, pack, name, done) => call('pack_put', { p_code: code, p_week: week, p_pack: pack, p_name: name, p_done: done }),
    leavePack: (code, week, pack) => call('pack_leave', { p_code: code, p_week: week, p_pack: pack }),
    shareMap: (code, map, name) => call('map_share', { p_code: code, p_map: map, p_name: name }),
    maps: (code, sort, page) => call('maps', { p_code: code, p_sort: sort, p_page: page }),
    noteMap: (code, map, kind) => call('map_note', { p_code: code, p_map: map, p_kind: kind }),
    removeMap: (code, map) => call('map_remove', { p_code: code, p_map: map }),
    putSave: (code, save, baseRev) => call('save_put', { p_code: code, p_save: save, p_base: baseRev }),
    getSave: (code) => call('save_get', { p_code: code }),
    forget: (code) => call('forget', { p_code: code }),
    putScore: (code, name, { board, period, score }) =>
      board === 'daily'
        ? call('score_put', { p_code: code, p_day: period, p_name: name, p_score: score })
        : call('rank_put', { p_code: code, p_board: board, p_period: period, p_name: name, p_score: score }),
    board: (code, { board, period }) =>
      board === 'daily' ? call('board', { p_code: code, p_day: period }) : call('ranks', { p_code: code, p_board: board, p_period: period }),
  };
}
