export interface WordDiffResult {
  word: string;
  normalized: string;
  matched: boolean;
}

export interface ShadowingScore {
  accuracy: number;
  matchedCount: number;
  totalCount: number;
  words: WordDiffResult[];
}

function normalizeToken(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9']/g, '')
    .replace(/^'+|'+$/g, '');
}

const CONTRACTIONS: Record<string, string> = {
  "im": "i'm",
  "dont": "don't",
  "cant": "can't",
  "wont": "won't",
  "didnt": "didn't",
  "youre": "you're",
  "were": "we're",
  "thats": "that's",
  "its": "it's",
  "ive": "i've",
  "id": "i'd",
  "ill": "i'll",
  "lets": "let's",
  "wanna": "want to",
  "gonna": "going to",
  "gotta": "got to",
};

function expandSpoken(text: string): string[] {
  const raw = text.split(/\s+/).map(normalizeToken).filter(Boolean);
  const expanded: string[] = [];
  for (const t of raw) {
    if (CONTRACTIONS[t]) {
      expanded.push(...CONTRACTIONS[t].split(' '));
    }
    expanded.push(t);
  }
  return expanded;
}

export function compareShadowing(target: string, spoken: string): ShadowingScore {
  const targetTokens = target.split(/\s+/).filter((t) => normalizeToken(t).length > 0);
  const spokenSet = new Set(expandSpoken(spoken));

  // Also allow simple contraction equivalence (e.g. "want to" matches "wanna")
  const normalizedSpoken = spoken.toLowerCase();
  const hasWanna = normalizedSpoken.includes('wanna') || normalizedSpoken.includes('want to');
  const hasGonna = normalizedSpoken.includes('gonna') || normalizedSpoken.includes('going to');

  let matchedCount = 0;
  const words: WordDiffResult[] = targetTokens.map((rawWord) => {
    const norm = normalizeToken(rawWord);
    let matched = spokenSet.has(norm);
    if (!matched && hasWanna && (norm === 'want' || norm === 'to' || norm === 'wanna')) matched = true;
    if (!matched && hasGonna && (norm === 'going' || norm === 'to' || norm === 'gonna')) matched = true;
    if (matched) matchedCount += 1;
    return { word: rawWord, normalized: norm, matched };
  });

  const totalCount = words.length || 1;
  const accuracy = Math.round((matchedCount / totalCount) * 100);
  return { accuracy, matchedCount, totalCount, words };
}
