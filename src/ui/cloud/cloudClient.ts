import type { CloudApi, CountApi } from '../../core/types';

const TIMEOUT_MS = 10_000;

/** Talks to the functions in server/autochess.sql through the web API of the database. */
export function createCloudClient(url: string, key: string): CloudApi & CountApi {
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
