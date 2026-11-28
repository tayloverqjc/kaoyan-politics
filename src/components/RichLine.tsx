import type { CardLine, LineSegment, StudyMode } from '../types';

interface RichLineProps {
  line: CardLine;
  lineKey: string;
  studyMode: StudyMode;
  revealAll: boolean;
  revealedKeys: Record<string, boolean>;
  onToggleBlank: (blankKey: string) => void;
}

const KEYCAP_MAP: Record<string, string> = {
  '1️⃣': '1.',
  '2️⃣': '2.',
  '3️⃣': '3.',
  '4️⃣': '4.',
  '5️⃣': '5.',
  '6️⃣': '6.',
};

// Strip noisy decorative emojis from prose while preserving semantic markers
const NOISY_EMOJI_RE = /[🚁🏀🦋🔞👧🐔👶⚙️👨🍳💁🇷🇺🇺🇸🇨🇳⛰️📝🎩⭐💡🚩✳️⭕🔺]/gu;

export function cleanEditorialTitle(title: string): string {
  return title.replace(NOISY_EMOJI_RE, '').trim();
}

function cleanSegmentText(seg: LineSegment): string {
  if (seg.tone === 'icon') {
    if (KEYCAP_MAP[seg.t]) return KEYCAP_MAP[seg.t] + ' ';
    if (seg.t === '➡️') return ' → ';
    if (seg.t === '⬆️') return '↑';
    if (seg.t === '⬇️') return '↓';
    if (seg.t === '✔️' || seg.t === '✓') return '✓ ';
    if (seg.t === '✗') return '× ';
    if (seg.t === '✅' || seg.t === '❌' || seg.t === '⚠️') return '';
    return '';
  }
  return seg.t.replace(NOISY_EMOJI_RE, '');
}

interface RenderToken {
  type: 'cloze' | 'key' | 'lead' | 'muted' | 'body';
  text: string;
}

/**
 * Transforms messy multi-color PDF spans into calm, high-taste editorial typography:
 * - Default prose stays serene dark ink (no glaring walls of blue/red/cyan text).
 * - Broken 1-char red homophone glitches inside a word (e.g. 科学[立]法) are healed into clean whole phrases.
 * - ONLY genuine exam-winning keywords (cloze / underlined / key answers) get refined vermilion-ink emphasis.
 */
function buildEditorialTokens(line: CardLine, isClozeMode: boolean): RenderToken[] {
  const segs = line.segments;

  // Detect if the line has any genuine focus markers (cloze or underline)
  const hasRealCloze = segs.some((s) => s.cloze);

  // Build normalized items first
  const raw: { kind: 'lead' | 'key' | 'muted' | 'body'; text: string; cloze: boolean }[] = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const txt = cleanSegmentText(s);
    if (!txt) continue;

    if (s.tone === 'icon' && KEYCAP_MAP[s.t]) {
      raw.push({ kind: 'lead', text: txt, cloze: false });
      continue;
    }

    // Determine whether this segment is a true exam keyword:
    // Prefer our surgical cloze anchors whenever the line has them (avoids full-line PDF underline bloat)
    const isStrongKey = hasRealCloze ? Boolean(s.cloze) : Boolean(s.ul);

    // Avoid highlighting entire uniform-color lines or single stray homophone chars
    const isSecondaryMuted = s.tone === 'muted' && !isStrongKey;

    raw.push({
      kind: isStrongKey ? 'key' : isSecondaryMuted ? 'muted' : 'body',
      text: txt,
      cloze: Boolean(s.cloze),
    });
  }

  // Merge adjacent tokens of the same emphasis level (and heal 1-2 char glue bridges between key phrases)
  const tokens: RenderToken[] = [];
  for (let i = 0; i < raw.length; i++) {
    const cur = raw[i];
    const isTarget = isClozeMode ? cur.cloze : cur.kind === 'key';
    const targetType: RenderToken['type'] = isClozeMode
      ? cur.cloze
        ? 'cloze'
        : cur.kind === 'lead'
        ? 'lead'
        : cur.kind === 'muted'
        ? 'muted'
        : 'body'
      : cur.kind;

    if (isTarget) {
      if (tokens.length > 0 && tokens[tokens.length - 1].type === targetType) {
        tokens[tokens.length - 1].text += cur.text;
      } else {
        tokens.push({ type: targetType, text: cur.text });
      }
    } else if (
      tokens.length > 0 &&
      (tokens[tokens.length - 1].type === 'cloze' || tokens[tokens.length - 1].type === 'key') &&
      i + 1 < raw.length &&
      (isClozeMode ? raw[i + 1].cloze : raw[i + 1].kind === 'key') &&
      cur.kind !== 'lead' &&
      cur.text.trim().length <= 2 &&
      /^[的与和及、（）()“”"·\s]+$/.test(cur.text)
    ) {
      // Bridge short glue characters between adjacent exam phrases into one clean highlight/blank
      tokens[tokens.length - 1].text += cur.text;
    } else if (tokens.length > 0 && tokens[tokens.length - 1].type === targetType) {
      tokens[tokens.length - 1].text += cur.text;
    } else {
      tokens.push({ type: targetType, text: cur.text });
    }
  }

  // Aesthetic guardrail: in reading mode, if >85% of a long line was marked 'key', soften it to bold body so only surgical highlights stand out
  if (!isClozeMode && hasRealCloze) {
    const totalLen = tokens.reduce((acc, t) => acc + t.text.trim().length, 0);
    const keyLen = tokens
      .filter((t) => t.type === 'key')
      .reduce((acc, t) => acc + t.text.trim().length, 0);
    if (totalLen > 24 && keyLen / totalLen > 0.88 && line.kind !== 'rhyme') {
      return tokens.map((t) => (t.type === 'key' ? { ...t, type: 'body' } : t));
    }
  }

  return tokens;
}

export function RichLine({
  line,
  lineKey,
  studyMode,
  revealAll,
  revealedKeys,
  onToggleBlank,
}: RichLineProps) {
  const kindClass = `kind-${line.kind}`;
  const tokens = buildEditorialTokens(line, studyMode === 'cloze');

  if (tokens.length === 0) return null;

  const prefixBadge =
    line.kind === 'trap' ? '避坑' : line.kind === 'warning' ? '辨析' : null;

  return (
    <p className={`rich-line ${kindClass}`}>
      {prefixBadge && <span className={`line-role-tag is-${line.kind}`}>{prefixBadge}</span>}
      {tokens.map((tok, idx) => {
        const blankKey = `${lineKey}-${idx}`;
        if (tok.type === 'cloze') {
          const isOpen = revealAll || Boolean(revealedKeys[blankKey]);
          return (
            <button
              key={blankKey}
              type="button"
              className={`cloze-blank ${isOpen ? 'is-revealed' : ''}`}
              onClick={() => onToggleBlank(blankKey)}
              aria-pressed={isOpen}
              title={isOpen ? '点击重新遮盖' : '点击翻开核对关键词'}
            >
              {tok.text}
            </button>
          );
        }

        if (tok.type === 'key') {
          return (
            <mark key={blankKey} className="seg-key">
              {tok.text}
            </mark>
          );
        }

        if (tok.type === 'lead') {
          return (
            <span key={blankKey} className="seg-lead">
              {tok.text}
            </span>
          );
        }

        if (tok.type === 'muted') {
          return (
            <span key={blankKey} className="seg-muted">
              {tok.text}
            </span>
          );
        }

        return (
          <span key={blankKey} className="seg-body">
            {tok.text}
          </span>
        );
      })}
    </p>
  );
}
