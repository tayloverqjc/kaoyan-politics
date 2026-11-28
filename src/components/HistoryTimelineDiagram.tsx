interface HistoryTimelineDiagramProps {
  onSelectSection?: (section: string) => void;
}

const ERAS = [
  { label: ['对国家出路的', '早期探索'], x: 118, w: 114, section: '早期探索' },
  { label: ['大革命', '时期'], x: 232, w: 66, section: '大革命' },
  { label: ['土地革命', '战争时期'], x: 298, w: 80, section: '土地革命' },
  { label: ['抗日战争', '时期'], x: 378, w: 80, section: '抗日战争' },
  { label: ['解放战争', '时期'], x: 458, w: 72, section: '解放战争' },
  { label: ['完成民主革', '命遗留任务'], x: 530, w: 84, section: '建国后与改革开放' },
  { label: ['社会主义', '改造'], x: 614, w: 72, section: '建国后与改革开放' },
  { label: ['社会主义建设', '初步探索'], x: 686, w: 94, section: '建国后与改革开放' },
  { label: ['改革开放', '与新时代'], x: 780, w: 94, section: '会议大观' },
];

const YEARS = [
  { y: '1840', x: 118 },
  { y: '1919', x: 210 },
  { y: '1925', x: 244 },
  { y: '1927', x: 298 },
  { y: '1937', x: 378 },
  { y: '1945', x: 458 },
  { y: '1949', x: 530 },
  { y: '1953', x: 614 },
  { y: '1956', x: 686 },
  { y: '1978', x: 780 },
];

export function HistoryTimelineDiagram({ onSelectSection }: HistoryTimelineDiagramProps) {
  return (
    <div className="diagram-wrap">
      <svg
        className="diagram-svg"
        viewBox="0 0 900 328"
        role="img"
        aria-label="史纲整体脉络：1840年至改革开放历史阶段、革命性质、国情与历史时期对照图"
      >
        {/* Row 1: Top Historical Phases (interactive) */}
        {ERAS.map((era, idx) => (
          <g
            key={era.label.join('')}
            className={onSelectSection ? 'diagram-era-btn' : undefined}
            onClick={() => onSelectSection?.(era.section)}
          >
            <rect
              x={era.x}
              y={14}
              width={era.w}
              height={54}
              rx={idx === 0 || idx === ERAS.length - 1 ? 8 : 2}
              fill="var(--accent-soft)"
              stroke="var(--accent-border)"
              strokeWidth={1.2}
            />
            <text
              x={era.x + era.w / 2}
              y={37}
              textAnchor="middle"
              fill="var(--ink)"
              fontSize={12.5}
              fontWeight={600}
            >
              {era.label[0]}
            </text>
            <text
              x={era.x + era.w / 2}
              y={55}
              textAnchor="middle"
              fill="var(--ink)"
              fontSize={12.5}
              fontWeight={600}
            >
              {era.label[1]}
            </text>
          </g>
        ))}

        {/* Year Axis Line */}
        <line x1={118} y1={82} x2={874} y2={82} stroke="var(--accent)" strokeWidth={1.6} />
        {YEARS.map((item) => (
          <g key={item.y}>
            <line
              x1={item.x}
              y1={68}
              x2={item.x}
              y2={90}
              stroke="var(--accent)"
              strokeWidth={1.2}
            />
            <text
              x={item.x}
              y={107}
              textAnchor="middle"
              fill="var(--ink)"
              fontSize={12}
              fontWeight={700}
            >
              {item.y}
            </text>
          </g>
        ))}

        {/* Vertical key turning guides: 1840, 1919, 1949, 1956, 1978 */}
        {[118, 210, 530, 686, 780].map((gx) => (
          <line
            key={gx}
            x1={gx}
            y1={114}
            x2={gx}
            y2={312}
            stroke="var(--border)"
            strokeDasharray="4 4"
            strokeWidth={1}
          />
        ))}

        {/* Left Track Headers */}
        {[
          { y: 132, h: 42, lines: ['革命'] },
          { y: 196, h: 46, lines: ['国情'] },
          { y: 262, h: 46, lines: ['历史', '时期'] },
        ].map((hdr) => (
          <g key={hdr.lines.join('')}>
            <rect
              x={22}
              y={hdr.y}
              width={74}
              height={hdr.h}
              rx={8}
              fill="var(--bg-subtle)"
              stroke="var(--accent-border)"
              strokeWidth={1.2}
            />
            {hdr.lines.length === 1 ? (
              <text
                x={59}
                y={hdr.y + hdr.h / 2 + 5}
                textAnchor="middle"
                fill="var(--ink)"
                fontSize={13}
                fontWeight={700}
              >
                {hdr.lines[0]}
              </text>
            ) : (
              <>
                <text
                  x={59}
                  y={hdr.y + 19}
                  textAnchor="middle"
                  fill="var(--ink)"
                  fontSize={13}
                  fontWeight={700}
                >
                  {hdr.lines[0]}
                </text>
                <text
                  x={59}
                  y={hdr.y + 37}
                  textAnchor="middle"
                  fill="var(--ink)"
                  fontSize={13}
                  fontWeight={700}
                >
                  {hdr.lines[1]}
                </text>
              </>
            )}
          </g>
        ))}

        {/* Track 2: 革命性质 */}
        <line x1={96} y1={153} x2={874} y2={153} stroke="var(--accent-border)" strokeWidth={1.5} />
        <g>
          <rect x={126} y={128} width={76} height={50} rx={8} fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth={1.3} />
          <text x={164} y={148} textAnchor="middle" fill="var(--ink)" fontSize={12.5} fontWeight={600}>旧民主</text>
          <text x={164} y={166} textAnchor="middle" fill="var(--ink)" fontSize={12.5} fontWeight={600}>主义革命</text>
        </g>
        <g>
          <rect x={280} y={134} width={180} height={38} rx={8} fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth={1.3} />
          <text x={370} y={158} textAnchor="middle" fill="var(--ink)" fontSize={13} fontWeight={700}>新民主主义革命</text>
        </g>
        <g>
          <rect x={548} y={134} width={120} height={38} rx={8} fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth={1.3} />
          <text x={608} y={158} textAnchor="middle" fill="var(--ink)" fontSize={13} fontWeight={700}>社会主义革命</text>
        </g>
        <g>
          <rect x={788} y={126} width={86} height={54} rx={8} fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth={1.3} />
          <text x={831} y={148} textAnchor="middle" fill="var(--ink)" fontSize={12} fontWeight={700}>改革开放</text>
          <text x={831} y={166} textAnchor="middle" fill="var(--ink)" fontSize={12} fontWeight={700}>新的伟大革命</text>
        </g>

        {/* Track 3: 国情 / 社会性质 */}
        <line x1={96} y1={219} x2={874} y2={219} stroke="var(--accent-border)" strokeWidth={1.5} />
        <g>
          <rect x={228} y={200} width={196} height={38} rx={8} fill="var(--bg-surface)" stroke="var(--cobalt)" strokeWidth={1.3} />
          <text x={326} y={224} textAnchor="middle" fill="var(--ink)" fontSize={13} fontWeight={700}>半殖民地半封建社会</text>
        </g>
        <g>
          <rect x={546} y={196} width={124} height={46} rx={8} fill="var(--bg-surface)" stroke="var(--cobalt)" strokeWidth={1.3} />
          <text x={608} y={216} textAnchor="middle" fill="var(--ink)" fontSize={12.5} fontWeight={700}>新民主主义</text>
          <text x={608} y={234} textAnchor="middle" fill="var(--ink)" fontSize={12.5} fontWeight={700}>社会</text>
        </g>
        <g>
          <rect x={706} y={200} width={164} height={38} rx={8} fill="var(--bg-surface)" stroke="var(--jade)" strokeWidth={1.3} />
          <text x={788} y={224} textAnchor="middle" fill="var(--ink)" fontSize={13} fontWeight={700}>社会主义初级阶段</text>
        </g>

        {/* Track 4: 历史时期 */}
        <line x1={96} y1={285} x2={874} y2={285} stroke="var(--accent-border)" strokeWidth={1.5} />
        <g>
          <rect x={282} y={266} width={86} height={38} rx={8} fill="var(--bg-surface)" stroke="var(--border-strong)" strokeWidth={1.3} />
          <text x={325} y={290} textAnchor="middle" fill="var(--ink)" fontSize={13} fontWeight={700}>近代</text>
        </g>
        <g>
          <rect x={658} y={266} width={86} height={38} rx={8} fill="var(--bg-surface)" stroke="var(--border-strong)" strokeWidth={1.3} />
          <text x={701} y={290} textAnchor="middle" fill="var(--ink)" fontSize={13} fontWeight={700}>现代</text>
        </g>
      </svg>
      <p className="diagram-caption">
        关键分界点：1840 鸦片战争（近代开端）· 1919 五四运动（新民主主义开端）· 1949 新中国成立（现代开端）· 1956 三大改造完成（进入社会主义初级阶段）· 1978 十一届三中全会（改革开放）。点击上方任意阶段可直达对应专题。
      </p>
    </div>
  );
}
