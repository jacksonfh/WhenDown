import type { Candidate, ResponseRow, ResponsePickRow, ScoredCandidate } from '@/types';

type ResponseWithPicks = ResponseRow & { picks: ResponsePickRow[] };

export function scoreCandidates(
  candidates: Candidate[],
  responses: ResponseWithPicks[],
): ScoredCandidate[] {
  const scored = candidates.map((c): ScoredCandidate => {
    let available = 0;
    let rankSum = 0;
    let rankCount = 0;
    let favorites = 0;

    for (const resp of responses) {
      const pick = resp.picks.find(p => p.candidate_id === c.id);
      if (pick?.decision === 'no') continue;
      if (resp.picks.length === 0) continue;
      available++;
      if (pick?.rank != null) {
        rankSum += pick.rank;
        rankCount++;
        if (pick.rank === 1) favorites++;
      }
    }

    return {
      ...c,
      available,
      favorites,
      avgRank: rankCount > 0 ? rankSum / rankCount : null,
    };
  });

  scored.sort((a, b) => {
    if (b.available !== a.available) return b.available - a.available;
    if (b.favorites !== a.favorites) return b.favorites - a.favorites;
    return (a.avgRank ?? 99) - (b.avgRank ?? 99);
  });

  return scored;
}
