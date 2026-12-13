// Crystal (結晶) search: text normalization and query matching. Which search terms a crystal
// carries is decided by wikidata-sync (crawler/cards/data_scripts/crystalTerms.js), which writes
// each crystal's term keys into exCard.json `searchTerms` and every term into crystalTerms.json.

/**
 * @typedef {Object} Term
 * @property {string} key - normalized label; a query token equal to it selects this term
 * @property {string} label - what the dropdown shows and inserts into the search box
 * @property {'效果'|'屬性'|'種族'|'條件'|'技能'} group
 * @property {RegExp} pattern - global regex over normalized text, for highlighting
 * @property {number} count - crystals carrying this term
 *
 * @typedef {Object} CrystalRow
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {string} smallFilename
 * @property {string} source
 * @property {string[]} texts - normalized name and description
 * @property {Set<string>} termKeys
 */

// Every replacement keeps the length, so an index into normalized text is the same index into the
// original text. Highlighting relies on that.
// Kept in step with normalizeText in wikidata-sync's crawler/cards/data_scripts/crystalTerms.js:
// the term keys and highlight patterns it publishes are written against this normalization.
const WORD_SYNONYMS = [['傳奇模式', '傳奇型態']];

export const normalizeText = (text = '') => WORD_SYNONYMS.reduce(
  (acc, [from, to]) => acc.replaceAll(from, to),
  text
    // Full-width ASCII to half-width, except "，": wikidata-sync's rules treat it as a clause end.
    .replace(/[\uFF01-\uFF0B\uFF0D-\uFF5E]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[\u30FB\u00B7]/g, '\u2027')
    .replace(/\u3000/g, ' ')
    .toLowerCase(),
);

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// What the dropdown lists before anything is typed, in this order: a choice of this page, not of
// the data. Skill names and the other effect categories only come up as typed.
const FEATURED = [
  ['效果', [
    '攻擊力上升', 'HP上升', '減輕傷害', 'SS效果值上升', 'AS效果值上升',
    'SS持續回合增加', 'SS發動回合縮短', 'COST減少', '問題類型出現率', 'EXP上升',
  ]],
  ['屬性', [
    '火屬性隊友', '水屬性隊友', '雷屬性隊友', '光屬性隊友', '闇屬性隊友',
    '主屬性火(加成條件)', '主屬性水(加成條件)', '主屬性雷(加成條件)',
    '主屬性光(加成條件)', '主屬性闇(加成條件)',
  ]],
  ['種族', [
    '戰士', '術士', '魔族', '神族', '亞人', '物質',
    '龍族', '妖精', '魔法生物', '天使', '鬥士', 'AbCd',
  ]],
  ['條件', ['傳奇型態']],
].flatMap(([group, labels]) => labels.map((label) => (
  { key: normalizeText(label), label, group }
)));

/**
 * Joins each crystal with its 潛能 text and the term keys wikidata-sync tagged it with.
 * @param {Object[]} catalog - crystalTerms.json
 * @returns {{ rows: CrystalRow[], terms: Term[], termByKey: Map<string, Term> }}
 */
export const indexCrystals = (exCards, senzais, catalog) => {
  // The first 潛能 with a given name wins, as Array.find did before.
  const senzaiByName = new Map();
  senzais.forEach((senzai) => {
    if (!senzaiByName.has(senzai.name)) senzaiByName.set(senzai.name, senzai);
  });

  const rows = exCards.map(({
    id, name, senzai_1: senzai1, small_filename: smallFilename, get_source: source,
    searchTerms = [],
  }) => {
    const description = senzaiByName.get(senzai1)?.info || senzai1;
    return {
      id,
      name,
      description,
      smallFilename,
      source,
      texts: [normalizeText(name), normalizeText(description)],
      termKeys: new Set(searchTerms),
    };
  });

  // The featured list is this page's, so it shows even when the catalog failed to load: a featured
  // term the catalog lacks still matches the crystals tagged with it, and its own word.
  const catalogKeys = new Set(catalog.map(({ key }) => key));
  const missing = FEATURED
    .filter(({ key }) => !catalogKeys.has(key))
    .map((term) => ({ ...term, pattern: escapeRegExp(term.key) }));

  // The count shown is what picking the term finds: the tagged crystals plus any whose text has
  // the word (see matchesQuery), not wikidata-sync's tag count. A term that finds nothing is left
  // out, which also drops what an old exCard.json carries no tags for.
  const terms = [...catalog, ...missing]
    .map((term) => ({
      ...term,
      count: rows.filter(({ texts, termKeys }) => (
        termKeys.has(term.key) || texts.some((text) => text.includes(term.key))
      )).length,
      pattern: new RegExp(term.pattern, 'g'),
    }))
    .filter(({ count }) => count > 0);
  return { rows, terms, termByKey: new Map(terms.map((term) => [term.key, term])) };
};

/**
 * Space-separated tokens, all of which must match (AND). A token equal to a term's label also
 * selects that term (see matchesQuery); every token is a substring of the name or the text.
 * @returns {Array<{ token: string, term?: Term, patterns: RegExp[] }>}
 */
export const parseQuery = (query, termByKey = new Map()) => normalizeText(query)
  .split(/\s+/)
  .filter(Boolean)
  .map((token) => {
    const term = termByKey.get(token);
    const literal = new RegExp(escapeRegExp(token), 'g');
    return term
      ? { token, term, patterns: [term.pattern, literal] }
      : { token, patterns: [literal] };
  });

/**
 * A word that is a term matches the crystals tagged with it and, like any other word, the ones
 * whose text contains it: a term only adds results, it never hides a raw-text match.
 * @param {{ texts: string[], termKeys?: Set<string> }} row
 */
export const matchesQuery = (matchers, { texts, termKeys }) => matchers.every(({ token, term }) => (
  (term && termKeys.has(term.key)) || texts.some((text) => text.includes(token))
));

const MAX_TYPED_SUGGESTIONS = 40;

/** Terms for the dropdown: featured ones before typing, then any term containing the typed word. */
export const suggestTerms = (terms, inputValue) => {
  const tokens = normalizeText(inputValue).split(/\s+/);
  const typing = tokens.pop();
  const chosen = new Set(tokens);
  const available = terms.filter((term) => !chosen.has(term.key));
  if (!typing) {
    const byKey = new Map(available.map((term) => [term.key, term]));
    return FEATURED.map(({ key }) => byKey.get(key)).filter(Boolean);
  }
  return available
    .filter((term) => term.key.includes(typing))
    .slice(0, MAX_TYPED_SUGGESTIONS);
};
