import { MATCH_WEIGHTS, classifyMatchScore } from '../../../shared/recovery.js';
import type {
  ItemReport,
  MatchDimensionScores,
  MatchRecord,
  ItemCategory,
} from '../../../shared/types.js';
import { compareDescriptionsWithGemini } from './geminiService.js';

const SYNONYM_GROUPS: string[][] = [
  ['headphones', 'headset', 'earphones', 'earbuds', 'airpods'],
  ['wireless', 'bluetooth', 'cordless'],
  ['black', 'dark', 'charcoal', 'matte-black', 'obsidian'],
  ['blue', 'navy', 'cobalt', 'azure'],
  ['mark', 'spot', 'scuff', 'scratch', 'stain', 'dot'],
  ['case', 'pouch', 'sleeve', 'cover'],
  ['bottle', 'flask', 'tumbler', 'thermos'],
  ['laptop', 'notebook', 'macbook', 'ultrabook'],
  ['bag', 'backpack', 'rucksack', 'satchel', 'tote'],
  ['wallet', 'billfold', 'cardholder', 'purse'],
  ['phone', 'smartphone', 'iphone', 'mobile', 'android'],
  ['watch', 'smartwatch', 'timepiece'],
  ['keys', 'keychain', 'keyring', 'fob'],
];

const RELATED_CATEGORIES: Partial<Record<ItemCategory, ItemCategory[]>> = {
  Headphones: ['Electronics'],
  'Mobile phones': ['Electronics'],
  Laptops: ['Electronics'],
  Electronics: ['Headphones', 'Mobile phones', 'Laptops', 'Watches'],
  Watches: ['Jewelry', 'Electronics'],
  Jewelry: ['Watches'],
  Wallets: ['Bags', 'Identity cards'],
  Bags: ['Wallets'],
};

const LOCATION_ZONES: Array<{ zone: string; keywords: string[] }> = [
  { zone: 'library', keywords: ['library', 'reading room', 'study hall', 'bookstacks'] },
  { zone: 'student_union', keywords: ['student union', 'cafeteria', 'food court', 'dining', 'canteen', 'commons'] },
  { zone: 'engineering', keywords: ['engineering', 'cs building', 'tech center', 'lab', 'block a', 'block b'] },
  { zone: 'sports', keywords: ['gym', 'stadium', 'field', 'basketball', 'sports complex', 'fitness'] },
  { zone: 'transit', keywords: ['bus stop', 'metro', 'station', 'parking', 'shuttle', 'gate'] },
  { zone: 'auditorium', keywords: ['auditorium', 'seminar hall', 'lecture hall', 'main hall'] },
];

function canonicalizeToken(token: string): string {
  const lower = token.toLowerCase();
  for (const group of SYNONYM_GROUPS) {
    if (group.includes(lower)) {
      return group[0];
    }
  }
  return lower;
}

function tokenizeSemantic(text: string): Set<string> {
  const raw = text
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .filter((t) => t.length >= 2);
  return new Set(raw.map(canonicalizeToken));
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function computeImageAttributeSimilarity(lost: ItemReport, found: ItemReport): {
  score: number;
  matches: string[];
  differences: string[];
} {
  const a = lost.aiAnalysis;
  const b = found.aiAnalysis;
  const matches: string[] = [];
  const differences: string[] = [];

  if (!a || !b) {
    // Fallback to itemName + identifyingCharacteristics overlap
    const sim = jaccardSimilarity(
      tokenizeSemantic(`${lost.itemName} ${lost.identifyingCharacteristics}`),
      tokenizeSemantic(`${found.itemName} ${found.identifyingCharacteristics}`),
    );
    return {
      score: Math.round(sim * 100),
      matches: sim > 0.25 ? ['Visual characteristics text overlap'] : [],
      differences: sim <= 0.25 ? ['Limited visual metadata available'] : [],
    };
  }

  let points = 0;
  let maxPoints = 100;

  // Color comparison (30 pts)
  const colorA = canonicalizeToken(a.mainColor);
  const colorB = canonicalizeToken(b.mainColor);
  if (colorA !== 'unspecified' && colorB !== 'unspecified') {
    if (colorA === colorB) {
      points += 30;
      matches.push(`Matching primary color (${a.mainColor})`);
    } else {
      differences.push(`Color differs: lost ${a.mainColor} vs found ${b.mainColor}`);
    }
  } else {
    points += 12;
  }

  // Object category / shape / design (30 pts)
  const designTokensA = tokenizeSemantic(`${a.objectCategory} ${a.shape} ${a.design}`);
  const designTokensB = tokenizeSemantic(`${b.objectCategory} ${b.shape} ${b.design}`);
  const designSim = jaccardSimilarity(designTokensA, designTokensB);
  const designPts = Math.round(designSim * 30);
  points += designPts;
  if (designSim >= 0.35) {
    matches.push('Compatible object form factor & design');
  } else {
    differences.push('Visual form factor or design details differ');
  }

  // Brand comparison (15 pts)
  if (a.brand && b.brand) {
    if (a.brand.toLowerCase() === b.brand.toLowerCase()) {
      points += 15;
      matches.push(`Matching brand (${a.brand})`);
    } else {
      differences.push(`Brand differs: ${a.brand} vs ${b.brand}`);
    }
  } else {
    maxPoints -= 10; // Don't heavily penalize if brand wasn't visible
    points += 5;
  }

  // Distinctive characteristics & patterns (25 pts)
  const featA = tokenizeSemantic([...a.distinctiveCharacteristics, ...a.patterns].join(' '));
  const featB = tokenizeSemantic([...b.distinctiveCharacteristics, ...b.patterns].join(' '));
  const featSim = jaccardSimilarity(featA, featB);
  points += Math.round(featSim * 25);
  if (featSim >= 0.2) {
    matches.push('Shared distinctive visual markings');
  }

  const normalized = Math.min(100, Math.round((points / maxPoints) * 100));
  return { score: normalized, matches, differences };
}

export function computeLocalDescriptionSimilarity(lost: ItemReport, found: ItemReport): number {
  const tokensA = tokenizeSemantic(
    `${lost.itemName} ${lost.description} ${lost.identifyingCharacteristics}`,
  );
  const tokensB = tokenizeSemantic(
    `${found.itemName} ${found.description} ${found.identifyingCharacteristics}`,
  );
  const overlap = jaccardSimilarity(tokensA, tokensB);
  // Boost slightly for strong semantic overlap so real-world paraphrases score meaningfully
  return Math.min(100, Math.round(overlap * 145));
}

export function computeLocationSimilarity(locA: string, locB: string): {
  score: number;
  note: string;
} {
  const normA = locA.trim().toLowerCase();
  const normB = locB.trim().toLowerCase();

  if (normA === normB) {
    return { score: 100, note: `Exact location match (${locA})` };
  }

  const tokensA = tokenizeSemantic(normA);
  const tokensB = tokenizeSemantic(normB);
  const tokenOverlap = jaccardSimilarity(tokensA, tokensB);

  const zoneA = LOCATION_ZONES.find((z) => z.keywords.some((k) => normA.includes(k)))?.zone;
  const zoneB = LOCATION_ZONES.find((z) => z.keywords.some((k) => normB.includes(k)))?.zone;

  if (zoneA && zoneB && zoneA === zoneB) {
    return { score: Math.max(80, Math.round(tokenOverlap * 100)), note: `Same campus/area zone (${zoneA.replace('_', ' ')})` };
  }

  if (tokenOverlap >= 0.3) {
    return { score: Math.round(50 + tokenOverlap * 40), note: 'Nearby or related location' };
  }

  return { score: Math.round(tokenOverlap * 35), note: 'Different or distant locations' };
}

export function computeTimeSimilarity(lost: ItemReport, found: ItemReport): {
  score: number;
  note: string;
} {
  const lostTs = Date.parse(`${lost.dateOccurred}T${lost.timeOccurred || '12:00'}:00Z`);
  const foundTs = Date.parse(`${found.dateOccurred}T${found.timeOccurred || '12:00'}:00Z`);

  if (Number.isNaN(lostTs) || Number.isNaN(foundTs)) {
    return { score: 50, note: 'Timestamps could not be precisely compared' };
  }

  const diffHours = (foundTs - lostTs) / (1000 * 60 * 60);

  // Found significantly BEFORE lost is chronologically incompatible
  if (diffHours < -24) {
    return { score: 5, note: 'Incompatible timeline (reported found before item was lost)' };
  }

  const absHours = Math.abs(diffHours);
  if (absHours <= 6) return { score: 100, note: 'Reported within 6 hours of each other' };
  if (absHours <= 24) return { score: 88, note: 'Reported within 24 hours' };
  if (absHours <= 72) return { score: 72, note: 'Reported within 3 days' };
  if (absHours <= 168) return { score: 52, note: 'Reported within 1 week' };
  if (absHours <= 720) return { score: 28, note: 'Reported within 1 month' };
  return { score: 10, note: 'Large time gap (> 30 days)' };
}

export function computeCategorySimilarity(catA: ItemCategory, catB: ItemCategory): number {
  if (catA === catB) return 100;
  if (RELATED_CATEGORIES[catA]?.includes(catB) || RELATED_CATEGORIES[catB]?.includes(catA)) {
    return 65;
  }
  return 0;
}

export function calculateWeightedScore(scores: MatchDimensionScores): number {
  const raw =
    scores.image * MATCH_WEIGHTS.image +
    scores.description * MATCH_WEIGHTS.description +
    scores.location * MATCH_WEIGHTS.location +
    scores.time * MATCH_WEIGHTS.time +
    scores.category * MATCH_WEIGHTS.category;
  return Math.round(raw);
}

export async function evaluateCandidateMatch(
  lost: ItemReport,
  found: ItemReport,
  useGemini = true,
): Promise<Omit<MatchRecord, 'id' | 'createdAt' | 'updatedAt'>> {
  const imgResult = computeImageAttributeSimilarity(lost, found);
  const locResult = computeLocationSimilarity(lost.location, found.location);
  const timeResult = computeTimeSimilarity(lost, found);
  const categoryScore = computeCategorySimilarity(lost.category, found.category);

  let descriptionScore = computeLocalDescriptionSimilarity(lost, found);
  const matchingCharacteristics = [...imgResult.matches];
  const differences = [...imgResult.differences];
  let aiExplanation = '';

  if (useGemini) {
    const geminiSem = await compareDescriptionsWithGemini(lost, found);
    if (geminiSem) {
      descriptionScore = Math.round(geminiSem.similarityScore);
      matchingCharacteristics.push(...geminiSem.matchingPoints);
      differences.push(...geminiSem.differences);
      aiExplanation = geminiSem.explanation;
    }
  }

  if (categoryScore === 100) matchingCharacteristics.push(`Matching category (${lost.category})`);
  else if (categoryScore > 0) matchingCharacteristics.push(`Related categories (${lost.category} / ${found.category})`);
  else differences.push(`Different categories (${lost.category} vs ${found.category})`);

  if (locResult.score >= 70) matchingCharacteristics.push(locResult.note);
  else differences.push(locResult.note);

  if (timeResult.score >= 70) matchingCharacteristics.push(timeResult.note);
  else differences.push(timeResult.note);

  const dimensionScores: MatchDimensionScores = {
    image: imgResult.score,
    description: descriptionScore,
    location: locResult.score,
    time: timeResult.score,
    category: categoryScore,
  };

  const overallScore = calculateWeightedScore(dimensionScores);
  const classification = classifyMatchScore(overallScore);

  if (!aiExplanation) {
    aiExplanation = `${classification} (${overallScore}%): Weighted evaluation across visual attributes (${dimensionScores.image}%), semantic description (${dimensionScores.description}%), location (${dimensionScores.location}%), timeline (${dimensionScores.time}%), and category (${dimensionScores.category}%). Note: A high confidence score indicates a potential match only and requires dynamic ownership verification.`;
  }

  return {
    lostItemId: lost.id,
    foundItemId: found.id,
    lostUserId: lost.userId,
    foundUserId: found.userId,
    overallScore,
    classification,
    dimensionScores,
    matchingCharacteristics: Array.from(new Set(matchingCharacteristics)).slice(0, 6),
    differences: Array.from(new Set(differences)).slice(0, 6),
    aiExplanation,
    status: 'active',
    isDemoData: Boolean(lost.isDemoData || found.isDemoData),
  };
}
