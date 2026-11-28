import type { CardLine, LineSegment, StudyMode } from '../types';

interface RichLineProps {
  line: CardLine;
  lineKey: string;
  studyMode: StudyMode;
  revealAll: boolean;
  revealedKeys: Record<string, boolean>;
  onToggleBlank: (blankKey: string) => void;
}

function getToneClass(seg: LineSegment): string {
  const classes: string[] = [];
  switch (seg.tone) {
    case 'red':
      classes.push('seg-red');
      break;
    case 'blue':
      classes.push('seg-blue');
      break;
    case 'green':
      classes.push('seg-green');
      break;
    case 'muted':
      classes.push('seg-muted');
      break;
    case 'icon':
      classes.push('seg-icon');
      break;
    default:
      classes.push('seg-body');
  }
  if (seg.ul) classes.push('seg-underline');
  if (seg.hl === 'yellow') classes.push('seg-hl-yellow');
  else if (seg.hl === 'cyan') classes.push('seg-hl-cyan');
  else if (seg.hl === 'green') classes.push('seg-hl-green');
  else if (seg.hl === 'blue') classes.push('seg-hl-blue');
  return classes.join(' ');
}

interface RenderToken {
  type: 'cloze' | 'span';
  text: string;
  seg?: LineSegment;
}

function buildRenderTokens(segments: LineSegment[], isClozeMode: boolean): RenderToken[] {
  if (!isClozeMode) {
    return segments.map((seg) => ({ type: 'span', text: seg.t, seg }));
  }

  const tokens: RenderToken[] = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg.cloze) {
      // Coalesce consecutive cloze segments into ONE crisp continuous blank
      if (tokens.length > 0 && tokens[tokens.length - 1].type === 'cloze') {
        tokens[tokens.length - 1].text += seg.t;
      } else {
        tokens.push({ type: 'cloze', text: seg.t });
      }
    } else if (
      tokens.length > 0 &&
      tokens[tokens.length - 1].type === 'cloze' &&
      i + 1 < segments.length &&
      segments[i + 1].cloze &&
      seg.tone !== 'icon' &&
      seg.t.trim().length <= 2 &&
      /^[的与和及、（）()“”"·\s]+$/.test(seg.t)
    ) {
      // Bridge short glue characters between adjacent cloze segments into one natural phrase
      tokens[tokens.length - 1].text += seg.t;
    } else {
      tokens.push({ type: 'span', text: seg.t, seg });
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
  const tokens = buildRenderTokens(line.segments, studyMode === 'cloze');

  return (
    <p className={`rich-line ${kindClass}`}>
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

        return (
          <span key={blankKey} className={getToneClass(tok.seg!)}>
            {tok.text}
          </span>
        );
      })}
    </p>
  );
}
