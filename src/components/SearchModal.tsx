import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { KnowledgeCard, MeetingItem } from '../types';
import { CARD_PLAIN_GUIDES, MEETING_PLAIN_GUIDES } from '../data/plainGuides';
import { cleanEditorialTitle } from './RichLine';

interface SearchModalProps {
  open: boolean;
  cards: KnowledgeCard[];
  meetings: MeetingItem[];
  onClose: () => void;
  onJumpCard: (cardId: number) => void;
  onJumpMeeting: (meetingId: string) => void;
}

export function SearchModal({
  open,
  cards,
  meetings,
  onClose,
  onJumpCard,
  onJumpMeeting,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 30);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { cards: cards.slice(0, 8), meetings: [] as MeetingItem[] };

    const matchedMeetings = meetings.filter((m) => {
      const mg = MEETING_PLAIN_GUIDES[m.id];
      return (
        m.name.toLowerCase().includes(q) ||
        m.year.includes(q) ||
        m.rhyme.toLowerCase().includes(q) ||
        (mg?.analogy.toLowerCase().includes(q) ?? false) ||
        m.lines.some((l) => l.text.toLowerCase().includes(q))
      );
    });

    const matchedCards = cards.filter((c) => {
      const g = CARD_PLAIN_GUIDES[c.id];
      return (
        c.code.includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.section.toLowerCase().includes(q) ||
        (g?.analogy.toLowerCase().includes(q) ?? false) ||
        (g?.logic.toLowerCase().includes(q) ?? false) ||
        c.lines.some((l) => l.text.toLowerCase().includes(q))
      );
    });

    return {
      cards: matchedCards.slice(0, 14),
      meetings: matchedMeetings.slice(0, 6),
    };
  }, [query, cards, meetings]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="全册速查">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 className="section-h2">速查知识点与会议</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭搜索">
            <X size={18} />
          </button>
        </div>

        <div className="search-input-wrap">
          <Search size={18} className="search-input-icon" />
          <input
            ref={inputRef}
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="输入关键词、会议名、年份或口诀（如 遵义、剩余价值、科比、缝衣服）"
          />
          {query && (
            <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="清空">
              <X size={16} />
            </button>
          )}
        </div>

        <div className="search-results-list">
          {results.meetings.map((m) => (
            <button
              key={m.id}
              type="button"
              className="search-result-item"
              onClick={() => {
                onJumpMeeting(m.id);
                onClose();
              }}
            >
              <span className="search-res-title">
                会议大观 · {m.year} {m.name}
              </span>
              <span className="search-res-snippet">
                {m.rhyme ? `口诀：${m.rhyme}` : m.lines[0]?.text ?? ''}
              </span>
            </button>
          ))}

          {results.cards.map((c) => {
            const q = query.trim().toLowerCase();
            const matchLine = q
              ? c.lines.find((l) => l.text.toLowerCase().includes(q))?.text ?? c.lines[0]?.text ?? ''
              : c.lines[0]?.text ?? '';
            return (
              <button
                key={c.id}
                type="button"
                className="search-result-item"
                onClick={() => {
                  onJumpCard(c.id);
                  onClose();
                }}
              >
                <span className="search-res-title">
                  知识点 {c.code} · {cleanEditorialTitle(c.title)}
                </span>
                <span className="search-res-snippet">
                  {c.subject} · {c.section} · {CARD_PLAIN_GUIDES[c.id]?.analogy ?? matchLine}
                </span>
              </button>
            );
          })}

          {results.cards.length === 0 && results.meetings.length === 0 && (
            <p className="mnemonic-empty" style={{ padding: '18px 8px' }}>
              没有找到与“{query}”匹配的内容，试试更短的关键词。
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
