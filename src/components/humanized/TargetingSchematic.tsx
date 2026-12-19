/**
 * Targeting schematic for a humanized strain.
 *
 * Drawn from the strain's own nomenclature: one track per targeted locus,
 * showing the mouse locus with the human coding sequence knocked in at the
 * endogenous site. Vector output, so it stays sharp at any size, and it is
 * drawn from design facts rather than reproduced from anywhere.
 */
import type { Allele } from '@/lib/humanizedModels';

const NAVY = '#0a253c';
const TEAL = '#00d4d4';
const MOUSE = '#9aa7b4';
const RULE = '#d7dde3';

type Props = {
  alleles: Allele[];
  strainName: string;
  background?: string | null;
};

const TRACK_H = 86;

export default function TargetingSchematic({ alleles, strainName, background }: Props) {
  const shown = alleles.slice(0, 3);
  if (!shown.length) return null;

  const width = 680;
  const height = 44 + shown.length * TRACK_H;

  return (
    <figure style={{ margin: 0 }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        role="img"
        aria-label={`Targeting schematic for ${strainName}: ${shown
          .map((a) => `human ${a.insert || 'coding sequence'} knocked in at the mouse ${a.locus} locus`)
          .join('; ')}`}
        style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
      >
        <text x="0" y="16" fill={NAVY} fontFamily="Poppins, sans-serif" fontSize="13" fontWeight={700}>
          Targeting strategy
        </text>
        {background ? (
          <text x="0" y="34" fill="#667" fontFamily="Poppins, sans-serif" fontSize="11">
            {background} background
          </text>
        ) : null}

        {shown.map((allele, i) => {
          const y = 54 + i * TRACK_H;
          const insert = allele.insert || 'human CDS';
          return (
            <g key={`${allele.locus}-${allele.tm}`}>
              {/* locus label */}
              <text x="0" y={y + 4} fill={NAVY} fontFamily="Poppins, sans-serif" fontSize="12" fontWeight={600}>
                {allele.locus}
                <tspan fill="#8a95a1" fontWeight={400}>
                  {` tm${allele.tm}`}
                </tspan>
              </text>

              {/* wild-type track */}
              <text x="0" y={y + 28} fill="#8a95a1" fontFamily="Poppins, sans-serif" fontSize="10">
                Mouse
              </text>
              <rect x="56" y={y + 18} width="560" height="13" rx="2" fill="#eef1f4" stroke={RULE} />
              <rect x="210" y={y + 18} width="150" height="13" rx="2" fill={MOUSE} />
              <text
                x="285"
                y={y + 28}
                fill="#ffffff"
                fontFamily="Poppins, sans-serif"
                fontSize="9"
                fontWeight={600}
                textAnchor="middle"
              >
                {allele.locus}
              </text>

              {/* humanized track */}
              <text x="0" y={y + 56} fill={NAVY} fontFamily="Poppins, sans-serif" fontSize="10" fontWeight={600}>
                Humanized
              </text>
              <rect x="56" y={y + 46} width="560" height="13" rx="2" fill="#eef1f4" stroke={RULE} />
              <rect x="210" y={y + 46} width="150" height="13" rx="2" fill={TEAL} />
              <text
                x="285"
                y={y + 56}
                fill={NAVY}
                fontFamily="Poppins, sans-serif"
                fontSize="9"
                fontWeight={700}
                textAnchor="middle"
              >
                {insert}
              </text>

              {/* swap marker */}
              <path
                d={`M 285 ${y + 33} L 285 ${y + 44}`}
                stroke={TEAL}
                strokeWidth="1.5"
                strokeDasharray="2 2"
              />
              <text x="624" y={y + 56} fill="#667" fontFamily="Poppins, sans-serif" fontSize="9">
                endogenous
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption
        style={{
          fontFamily: 'Poppins, sans-serif',
          fontSize: '.8rem',
          color: '#667',
          lineHeight: 1.6,
          marginTop: '10px',
        }}
      >
        Human sequence replaces the mouse coding region at the endogenous locus, so expression stays
        under the native promoter and regulatory elements.
        {alleles.length > shown.length
          ? ` ${shown.length} of ${alleles.length} targeted loci shown.`
          : ''}
      </figcaption>
    </figure>
  );
}
