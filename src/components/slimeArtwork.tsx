import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SlimeDefinition } from '../game/types';

const OUTLINE = '#1e1b4b';

export function renderUniqueSlimeArtwork(slime: SlimeDefinition, gradId: string): React.ReactNode {
  switch (slime.id) {
    // 1. SUNNY HERO — Royal Captain with waving stubby arms, crimson cape, jeweled crown & starry eyes
    case 'sunny_hero':
      return (
        <>
          <ellipse cx="50" cy="89" rx="34" ry="7.5" fill="rgba(15,23,42,0.35)" />
          <path
            d="M23,54 C11,64 9,78 18,83 C28,85 33,77 32,70 Z"
            fill="#ef4444"
            stroke={OUTLINE}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M77,54 C89,64 91,78 82,83 C72,85 67,77 68,70 Z"
            fill="#dc2626"
            stroke={OUTLINE}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <ellipse
            cx="15"
            cy="58"
            rx="7"
            ry="5"
            transform="rotate(-28 15 58)"
            fill={slime.primaryColor}
            stroke={OUTLINE}
            strokeWidth="3"
          />
          <ellipse
            cx="85"
            cy="56"
            rx="7"
            ry="5"
            transform="rotate(24 85 56)"
            fill={slime.primaryColor}
            stroke={OUTLINE}
            strokeWidth="3"
          />
          <path
            d="M17,64 C16,35 30,24 50,24 C70,24 84,35 83,64 C83,81 70,86 50,86 C30,86 17,81 17,64 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <ellipse cx="50" cy="76" rx="18" ry="8" fill="#fef9c3" opacity="0.55" />
          <g transform="rotate(-7 50 22)">
            <path
              d="M33,26 L36,11 L45,18 L50,8 L55,18 L64,11 L67,26 Z"
              fill="#facc15"
              stroke="#78350f"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <circle cx="36" cy="10" r="2.2" fill="#fef08a" stroke="#78350f" strokeWidth="1.4" />
            <circle cx="50" cy="7.5" r="2.6" fill="#fef08a" stroke="#78350f" strokeWidth="1.4" />
            <circle cx="64" cy="10" r="2.2" fill="#fef08a" stroke="#78350f" strokeWidth="1.4" />
            <polygon points="50,17 53,21 50,24 47,21" fill="#fb7185" stroke="#881337" strokeWidth="1.2" />
          </g>
          <ellipse cx="34" cy="38" rx="9" ry="5" transform="rotate(-24 34 38)" fill="#ffffff" opacity="0.82" />
          <circle cx="25" cy="46" r="2.8" fill="#ffffff" opacity="0.65" />
          <ellipse cx="38" cy="53" rx="6" ry="7.2" fill="#0f172a" />
          <ellipse cx="62" cy="53" rx="6" ry="7.2" fill="#0f172a" />
          <polygon points="36.5,48.5 37.5,51 40,51.8 37.5,52.8 36.5,55 35.5,52.8 33,51.8 35.5,51" fill="#ffffff" />
          <polygon points="60.5,48.5 61.5,51 64,51.8 61.5,52.8 60.5,55 59.5,52.8 57,51.8 59.5,51" fill="#ffffff" />
          <circle cx="40" cy="56" r="1.4" fill="#fde047" />
          <circle cx="64" cy="56" r="1.4" fill="#fde047" />
          <ellipse cx="27" cy="61" rx="4.5" ry="2.5" fill="#fb7185" opacity="0.6" />
          <ellipse cx="73" cy="61" rx="4.5" ry="2.5" fill="#fb7185" opacity="0.6" />
          <path d="M43,62 Q50,70 57,62 Z" fill="#9f1239" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M46,66 Q50,64 54,66" stroke="#fda4af" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      );

    // 2. FROST BLOSSOM — Tall snowdrop shape with fluffy earmuffs, snow bangs & crystal spire
    case 'frost_blossom':
      return (
        <>
          <ellipse cx="50" cy="89" rx="31" ry="7" fill="rgba(15,23,42,0.34)" />
          <polygon points="15,31 17,35 21,37 17,39 15,43 13,39 9,37 13,35" fill="#e0f2fe" opacity="0.85" />
          <circle cx="85" cy="38" r="2.6" fill="#bae6fd" opacity="0.9" />
          <path
            d="M21,67 C20,42 32,21 50,21 C68,21 80,42 79,67 C79,82 67,86 50,86 C33,86 21,82 21,67 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <path
            d="M27,42 C31,32 39,23 50,23 C61,23 69,32 73,42 C68,45 64,39 59,43 C54,47 48,40 42,44 C37,47 32,40 27,42 Z"
            fill="#f0f9ff"
            opacity="0.88"
          />
          <path d="M23,50 C25,21 75,21 77,50" fill="none" stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round" />
          <circle cx="19" cy="54" r="8.5" fill="#f8fafc" stroke={OUTLINE} strokeWidth="2.8" />
          <circle cx="17" cy="52" r="2.6" fill="#bae6fd" />
          <circle cx="81" cy="54" r="8.5" fill="#f8fafc" stroke={OUTLINE} strokeWidth="2.8" />
          <circle cx="79" cy="52" r="2.6" fill="#bae6fd" />
          <polygon points="50,6 57,19 50,25 43,19" fill="#7dd3fc" stroke="#0c4a6e" strokeWidth="2.2" />
          <polygon points="62,10 66,20 59,24 56,17" fill="#bae6fd" stroke="#0c4a6e" strokeWidth="1.9" />
          <ellipse cx="37" cy="35" rx="7.5" ry="4" transform="rotate(-28 37 35)" fill="#ffffff" opacity="0.85" />
          <ellipse cx="40" cy="55" rx="5.2" ry="6.6" fill="#0f172a" />
          <ellipse cx="60" cy="55" rx="5.2" ry="6.6" fill="#0f172a" />
          <path d="M34,50 L36.5,52" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
          <path d="M66,50 L63.5,52" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
          <circle cx="38.5" cy="52.5" r="2.2" fill="#ffffff" />
          <circle cx="58.5" cy="52.5" r="2.2" fill="#ffffff" />
          <circle cx="41.5" cy="57.5" r="1.2" fill="#7dd3fc" />
          <circle cx="61.5" cy="57.5" r="1.2" fill="#7dd3fc" />
          <ellipse cx="30" cy="63" rx="4.2" ry="2.4" fill="#f472b6" opacity="0.55" />
          <ellipse cx="70" cy="63" rx="4.2" ry="2.4" fill="#f472b6" opacity="0.55" />
          <path d="M44,64 Q47,68 50,64 Q53,68 56,64" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );

    // 3. EMBER PUP — Puppy-eared fiery slime with curled flame tail & cute fang grin
    case 'ember_pup':
      return (
        <>
          <ellipse cx="50" cy="89" rx="33" ry="7.5" fill="rgba(15,23,42,0.35)" />
          <path
            d="M78,72 C92,69 94,54 86,50 C88,57 83,61 78,61 Z"
            fill="#fb923c"
            stroke={OUTLINE}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M42,27 C37,15 47,12 50,5 C56,12 65,16 58,27 Z"
            fill="#fb923c"
            stroke="#9a3412"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M46,24 C45,18 49,15 51,11 C53,16 56,19 53,24 Z" fill="#fde047" />
          <path
            d="M18,65 C17,37 31,24 50,24 C69,24 83,37 82,65 C82,81 69,86 50,86 C31,86 18,81 18,65 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <path
            d="M23,36 C11,35 7,52 14,61 C20,63 24,52 24,44 Z"
            fill={slime.secondaryColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M77,36 C89,35 93,52 86,61 C80,63 76,52 76,44 Z"
            fill={slime.secondaryColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <ellipse cx="50" cy="76" rx="19" ry="8.5" fill="#ffe4e6" opacity="0.65" />
          <ellipse cx="36" cy="37" rx="8.5" ry="4.5" transform="rotate(-22 36 37)" fill="#ffffff" opacity="0.78" />
          <ellipse cx="39" cy="52" rx="5.2" ry="6.2" fill="#0f172a" />
          <ellipse cx="61" cy="52" rx="5.2" ry="6.2" fill="#0f172a" />
          <circle cx="37.5" cy="49.5" r="2.2" fill="#ffffff" />
          <circle cx="59.5" cy="49.5" r="2.2" fill="#ffffff" />
          <ellipse cx="50" cy="57.5" rx="3.2" ry="2.2" fill="#4c0519" />
          <path d="M40,62 Q50,71 60,62 Z" fill="#881337" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="53,62.5 56.5,62.5 55,66.5" fill="#ffffff" />
          <ellipse cx="29" cy="60" rx="4" ry="2.4" fill="#fda4af" opacity="0.7" />
          <ellipse cx="71" cy="60" rx="4" ry="2.4" fill="#fda4af" opacity="0.7" />
        </>
      );

    // 4. SPROUT HOP — Wide squishy frog-mochi bun with eye bumps, twin sprout + flower & rosy freckles
    case 'sprout_hop':
      return (
        <>
          <ellipse cx="50" cy="89" rx="36" ry="7.5" fill="rgba(15,23,42,0.34)" />
          <path d="M50,30 Q49,17 61,12" stroke="#14532d" strokeWidth="3" fill="none" strokeLinecap="round" />
          <ellipse cx="64" cy="13" rx="9" ry="5" transform="rotate(-18 64 13)" fill="#86efac" stroke="#14532d" strokeWidth="2.2" />
          <path d="M47,30 Q41,18 33,16" stroke="#14532d" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <circle cx="32" cy="15" r="4.8" fill="#fef08a" stroke="#14532d" strokeWidth="2" />
          <circle cx="32" cy="15" r="1.8" fill="#f97316" />
          <path
            d="M12,67 C11,45 22,36 31,35 C32,26 42,25 46,32 C48,32 52,32 54,32 C58,25 68,26 69,35 C78,36 89,45 88,67 C88,82 72,86 50,86 C28,86 12,82 12,67 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <ellipse cx="26" cy="85" rx="7" ry="4" fill={slime.secondaryColor} stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="74" cy="85" rx="7" ry="4" fill={slime.secondaryColor} stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="50" cy="74" rx="22" ry="9" fill="#dcfce7" opacity="0.7" />
          <ellipse cx="28" cy="46" rx="7" ry="3.8" transform="rotate(-24 28 46)" fill="#ffffff" opacity="0.75" />
          <circle cx="38" cy="41" r="7.2" fill="#ffffff" stroke={OUTLINE} strokeWidth="2.2" />
          <circle cx="62" cy="41" r="7.2" fill="#ffffff" stroke={OUTLINE} strokeWidth="2.2" />
          <circle cx="38.5" cy="41.5" r="4.6" fill="#0f172a" />
          <circle cx="61.5" cy="41.5" r="4.6" fill="#0f172a" />
          <circle cx="37" cy="39.5" r="1.8" fill="#ffffff" />
          <circle cx="60" cy="39.5" r="1.8" fill="#ffffff" />
          <ellipse cx="24" cy="58" rx="5.5" ry="3" fill="#fb7185" opacity="0.55" />
          <ellipse cx="76" cy="58" rx="5.5" ry="3" fill="#fb7185" opacity="0.55" />
          <circle cx="22" cy="57" r="1" fill="#14532d" opacity="0.5" />
          <circle cx="26" cy="59" r="1" fill="#14532d" opacity="0.5" />
          <circle cx="78" cy="57" r="1" fill="#14532d" opacity="0.5" />
          <circle cx="74" cy="59" r="1" fill="#14532d" opacity="0.5" />
          <path d="M39,57 Q44.5,63 50,58 Q55.5,63 61,57" fill="none" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
        </>
      );

    // 5. VOLT SPARK — Zippy electric mouse-slime with twin antennae ears, lightning tail & wink!
    case 'volt_spark':
      return (
        <>
          <ellipse cx="50" cy="89" rx="33" ry="7" fill="rgba(15,23,42,0.34)" />
          <polygon
            points="22,68 7,58 14,52 4,41 19,49 13,55 24,62"
            fill="#facc15"
            stroke="#854d0e"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M29,34 L17,8 L39,25 Z" fill="#fde047" stroke={OUTLINE} strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="22,20 17,8 28,16" fill="#1e1b4b" />
          <path d="M71,34 L83,8 L61,25 Z" fill="#fde047" stroke={OUTLINE} strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="78,20 83,8 72,16" fill="#1e1b4b" />
          <path
            d="M19,65 C18,36 32,24 50,24 C68,24 82,36 81,65 C81,81 68,86 50,86 C32,86 19,81 19,65 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <polygon points="52,27 46,35 50,35 48,42 56,33 52,33" fill="#f97316" stroke="#7c2d12" strokeWidth="1.4" />
          <ellipse cx="34" cy="38" rx="7.5" ry="4" transform="rotate(-24 34 38)" fill="#ffffff" opacity="0.82" />
          <path d="M32,51 L41,54 L32,57" fill="none" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="62" cy="54" rx="5.5" ry="6.8" fill="#0f172a" />
          <circle cx="60.5" cy="51.5" r="2.3" fill="#ffffff" />
          <circle cx="28" cy="63" r="5" fill="#f97316" stroke="#9a3412" strokeWidth="1.6" opacity="0.9" />
          <circle cx="72" cy="63" r="5" fill="#f97316" stroke="#9a3412" strokeWidth="1.6" opacity="0.9" />
          <path d="M44,64 Q50,70 56,64" fill="none" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
        </>
      );

    // 6. AQUA SHELL (Bubble Guard) — Diver/turtle slime with swim goggles, fin ears & floating bubbles
    case 'aqua_shell':
      return (
        <>
          <ellipse cx="50" cy="89" rx="34" ry="7.5" fill="rgba(15,23,42,0.34)" />
          <path
            d="M14,66 C13,44 26,33 50,33 C74,33 87,44 86,66 L80,72 L20,72 Z"
            fill="#0284c7"
            stroke={OUTLINE}
            strokeWidth="3"
          />
          <circle cx="15" cy="28" r="5.5" fill="#bae6fd" fillOpacity="0.6" stroke="#38bdf8" strokeWidth="1.8" />
          <circle cx="13.5" cy="26.5" r="1.6" fill="#ffffff" />
          <circle cx="84" cy="24" r="4" fill="#bae6fd" fillOpacity="0.6" stroke="#38bdf8" strokeWidth="1.6" />
          <path d="M19,53 C10,48 8,59 17,63 Z" fill="#38bdf8" stroke={OUTLINE} strokeWidth="2.6" />
          <path d="M81,53 C90,48 92,59 83,63 Z" fill="#38bdf8" stroke={OUTLINE} strokeWidth="2.6" />
          <path
            d="M18,65 C18,37 31,26 50,26 C69,26 82,37 82,65 C82,81 69,86 50,86 C31,86 18,81 18,65 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <path d="M27,76 Q38,71 50,76 Q62,81 73,76 C69,83 60,85 50,85 C40,85 31,83 27,76 Z" fill="#dbeafe" opacity="0.65" />
          <path d="M22,36 L78,36" stroke="#0c4a6e" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="38" cy="34" r="8.5" fill="#0ea5e9" stroke="#0c4a6e" strokeWidth="2.8" />
          <circle cx="38" cy="34" r="5.8" fill="#bae6fd" />
          <ellipse cx="36" cy="32" rx="2.5" ry="1.4" transform="rotate(-25 36 32)" fill="#ffffff" />
          <circle cx="62" cy="34" r="8.5" fill="#0ea5e9" stroke="#0c4a6e" strokeWidth="2.8" />
          <circle cx="62" cy="34" r="5.8" fill="#bae6fd" />
          <ellipse cx="60" cy="32" rx="2.5" ry="1.4" transform="rotate(-25 60 32)" fill="#ffffff" />
          <ellipse cx="38" cy="56" rx="5.2" ry="6.2" fill="#0f172a" />
          <ellipse cx="62" cy="56" rx="5.2" ry="6.2" fill="#0f172a" />
          <circle cx="36.5" cy="53.8" r="2.1" fill="#ffffff" />
          <circle cx="60.5" cy="53.8" r="2.1" fill="#ffffff" />
          <ellipse cx="27" cy="63" rx="4.5" ry="2.8" fill="#f472b6" opacity="0.48" />
          <ellipse cx="73" cy="63" rx="4.5" ry="2.8" fill="#f472b6" opacity="0.48" />
          <path d="M45,64 Q48,62 50,65 Q52,62 55,64" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );

    // 7. TERRA BOULDER (Pebble Knight)
    case 'terra_boulder':
      return (
        <>
          <ellipse cx="50" cy="89" rx="37" ry="7.5" fill="rgba(15,23,42,0.36)" />
          <path d="M10,64 L19,49 L25,68 Z" fill="#94a3b8" stroke={OUTLINE} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M90,64 L81,49 L75,68 Z" fill="#94a3b8" stroke={OUTLINE} strokeWidth="2.8" strokeLinejoin="round" />
          <path
            d="M15,72 C14,50 20,30 34,27 L66,27 C80,30 86,50 85,72 C85,83 72,86 50,86 C28,86 15,83 15,72 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.5"
          />
          <path d="M27,31 C22,22 17,22 16,13 C23,16 28,21 31,26 Z" fill="#fef3c7" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M73,31 C78,22 83,22 84,13 C77,16 72,21 69,26 Z" fill="#fef3c7" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M24,37 C28,19 72,19 76,37 L69,40 L31,40 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="2.8" />
          <rect x="47" y="21" width="6" height="19" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1.8" />
          <path d="M58,24 C60,18 67,19 67,25 Z" fill="#4ade80" stroke="#14532d" strokeWidth="1.8" />
          <g transform="rotate(-20 71 66)">
            <rect x="64" y="63" width="13" height="6" rx="2.5" fill="#fef3c7" stroke="#9a3412" strokeWidth="1.6" />
            <line x1="69" y1="64" x2="69" y2="68" stroke="#d97706" strokeWidth="1" />
            <line x1="72" y1="64" x2="72" y2="68" stroke="#d97706" strokeWidth="1" />
          </g>
          <path d="M30,48 L43,52" stroke="#0f172a" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M70,48 L57,52" stroke="#0f172a" strokeWidth="3.4" strokeLinecap="round" />
          <ellipse cx="38" cy="57" rx="5" ry="5.5" fill="#0f172a" />
          <ellipse cx="62" cy="57" rx="5" ry="5.5" fill="#0f172a" />
          <circle cx="36.5" cy="55" r="2" fill="#ffffff" />
          <circle cx="60.5" cy="55" r="2" fill="#ffffff" />
          <path d="M43,69 Q51,66 57,70" fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );

    // 8. NEBULA WISH (Nebula Star)
    case 'nebula_wish':
      return (
        <>
          <ellipse cx="50" cy="89" rx="33" ry="7" fill="rgba(15,23,42,0.36)" />
          <ellipse cx="50" cy="14" rx="19" ry="5" fill="none" stroke="#f5d0fe" strokeWidth="2.8" opacity="0.9" />
          <path d="M50,4 A6.5,6.5 0 1,0 56,14 A5,5 0 1,1 50,4 Z" fill="#fde047" stroke="#854d0e" strokeWidth="1.5" />
          <circle cx="28" cy="14" r="2.2" fill="#fde047" />
          <circle cx="73" cy="15" r="2" fill="#7dd3fc" />
          <path d="M18,52 C8,46 8,62 18,65 Z" fill="#e879f9" stroke={OUTLINE} strokeWidth="2.6" />
          <path d="M82,52 C92,46 92,62 82,65 Z" fill="#e879f9" stroke={OUTLINE} strokeWidth="2.6" />
          <path
            d="M17,65 C17,45 23,33 28,28 L25,16 L39,24 C42,23 46,23 50,23 C54,23 58,23 61,24 L75,16 L72,28 C77,33 83,45 83,65 C83,81 70,86 50,86 C30,86 17,81 17,65 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <polygon points="28,21 36,25 30,28" fill="#f0abfc" />
          <polygon points="72,21 64,25 70,28" fill="#f0abfc" />
          <circle cx="31" cy="72" r="1.7" fill="#fef08a" opacity="0.85" />
          <circle cx="67" cy="70" r="1.5" fill="#bae6fd" opacity="0.85" />
          <circle cx="51" cy="78" r="1.3" fill="#ffffff" opacity="0.8" />
          <ellipse cx="36" cy="37" rx="8.5" ry="4.5" transform="rotate(-24 36 37)" fill="#ffffff" opacity="0.78" />
          <ellipse cx="38" cy="54" rx="5.8" ry="6.8" fill="#0f172a" />
          <ellipse cx="62" cy="54" rx="5.8" ry="6.8" fill="#0f172a" />
          <polygon points="37.5,49.5 38.7,52.2 41.5,53 38.7,53.8 37.5,56.5 36.3,53.8 33.5,53 36.3,52.2" fill="#7dd3fc" />
          <polygon points="61.5,49.5 62.7,52.2 65.5,53 62.7,53.8 61.5,56.5 60.3,53.8 57.5,53 60.3,52.2" fill="#f0abfc" />
          <path d="M22,57 L27,58 M22,61 L27,61" stroke="#f5d0fe" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M78,57 L73,58 M78,61 L73,61" stroke="#f5d0fe" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M44,63 Q47,67 50,63 Q53,67 56,63" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );

    // 9. CRIMSON KING (Blaze Rex)
    case 'crimson_king':
      return (
        <>
          <ellipse cx="50" cy="89" rx="35" ry="7.5" fill="rgba(15,23,42,0.36)" />
          <path
            d="M21,54 L6,39 L9,53 L4,60 L19,63 Z"
            fill="#991b1b"
            stroke={OUTLINE}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M79,54 L94,39 L91,53 L96,60 L81,63 Z"
            fill="#991b1b"
            stroke={OUTLINE}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M31,32 C22,22 21,11 28,7 C27,15 33,21 38,26 Z" fill="#fef08a" stroke="#78350f" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M69,32 C78,22 79,11 72,7 C73,15 67,21 62,26 Z" fill="#fef08a" stroke="#78350f" strokeWidth="2.5" strokeLinejoin="round" />
          <path
            d="M17,65 C16,35 30,23 50,23 C70,23 84,35 83,65 C83,81 70,86 50,86 C30,86 17,81 17,65 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.5"
          />
          <path
            d="M32,71 Q50,66 68,71 L65,83 Q50,86 35,83 Z"
            fill="#fde68a"
            stroke="#9a3412"
            strokeWidth="1.8"
            opacity="0.85"
          />
          <path d="M36,76 Q50,73 64,76" stroke="#b45309" strokeWidth="1.6" fill="none" />
          <path
            d="M36,25 L39,13 L46,19 L50,10 L54,19 L61,13 L64,25 Z"
            fill="#fbbf24"
            stroke="#451a03"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="19" r="2.3" fill="#ef4444" />
          <ellipse cx="34" cy="37" rx="8" ry="4.2" transform="rotate(-24 34 37)" fill="#ffffff" opacity="0.72" />
          <path d="M29,46 L43,50" stroke="#1e1b4b" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M71,46 L57,50" stroke="#1e1b4b" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="38" cy="54" rx="5.5" ry="6.2" fill="#0f172a" />
          <ellipse cx="62" cy="54" rx="5.5" ry="6.2" fill="#0f172a" />
          <ellipse cx="38" cy="54" rx="2.4" ry="4" fill="#fde047" />
          <ellipse cx="62" cy="54" rx="2.4" ry="4" fill="#fde047" />
          <circle cx="37" cy="51.5" r="1.4" fill="#ffffff" />
          <circle cx="61" cy="51.5" r="1.4" fill="#ffffff" />
          <path d="M38,63 Q50,70 62,63" fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="41,64 44.5,64.8 42.5,68.5" fill="#ffffff" />
          <polygon points="59,64 55.5,64.8 57.5,68.5" fill="#ffffff" />
        </>
      );

    // 10. CLOVER BLOOM
    case 'clover_bloom':
      return (
        <>
          <ellipse cx="50" cy="89" rx="32" ry="7" fill="rgba(15,23,42,0.34)" />
          <ellipse cx="15" cy="54" rx="10" ry="6" transform="rotate(-25 15 54)" fill="#a7f3d0" stroke="#065f46" strokeWidth="2.4" />
          <ellipse cx="85" cy="54" rx="10" ry="6" transform="rotate(25 85 54)" fill="#a7f3d0" stroke="#065f46" strokeWidth="2.4" />
          <path
            d="M19,65 C19,40 31,26 50,26 C69,26 81,40 81,65 C81,81 68,86 50,86 C32,86 19,81 19,65 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <path
            d="M24,74 Q32,68 40,75 Q50,68 60,75 Q68,68 76,74 C72,82 62,85 50,85 C38,85 28,82 24,74 Z"
            fill="#d1fae5"
            opacity="0.72"
          />
          <g transform="rotate(-8 50 22)">
            <circle cx="43" cy="18" r="7.5" fill="#4ade80" stroke="#064e3b" strokeWidth="2.2" />
            <circle cx="57" cy="18" r="7.5" fill="#22c55e" stroke="#064e3b" strokeWidth="2.2" />
            <circle cx="50" cy="11" r="7.5" fill="#86efac" stroke="#064e3b" strokeWidth="2.2" />
            <circle cx="50" cy="23" r="6" fill="#16a34a" stroke="#064e3b" strokeWidth="2" />
            <circle cx="60" cy="15" r="3.4" fill="#ef4444" stroke="#450a0a" strokeWidth="1.4" />
            <circle cx="61.5" cy="13.5" r="1.2" fill="#0f172a" />
          </g>
          <ellipse cx="35" cy="39" rx="8" ry="4.5" transform="rotate(-24 35 39)" fill="#ffffff" opacity="0.78" />
          <ellipse cx="38" cy="54" rx="5.5" ry="6.8" fill="#0f172a" />
          <ellipse cx="62" cy="54" rx="5.5" ry="6.8" fill="#0f172a" />
          <path d="M31,49 L34,51 M32,46 L35.5,48.5" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
          <path d="M69,49 L66,51 M68,46 L64.5,48.5" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
          <circle cx="36.5" cy="51.5" r="2.3" fill="#ffffff" />
          <circle cx="60.5" cy="51.5" r="2.3" fill="#ffffff" />
          <circle cx="39.5" cy="56.5" r="1.2" fill="#a7f3d0" />
          <circle cx="63.5" cy="56.5" r="1.2" fill="#a7f3d0" />
          <ellipse cx="28" cy="62" rx="4.5" ry="2.6" fill="#fb7185" opacity="0.58" />
          <ellipse cx="72" cy="62" rx="4.5" ry="2.6" fill="#fb7185" opacity="0.58" />
          <path d="M45,63 Q50,68 55,63" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );

    // 11. CINDER POP
    case 'cinder_pop':
      return (
        <>
          <ellipse cx="50" cy="89" rx="33" ry="7" fill="rgba(15,23,42,0.34)" />
          <path d="M77,37 L92,31 L87,40 L94,44 L78,43 Z" fill="#dc2626" stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M50,24 Q47,14 55,10" stroke="#78350f" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <polygon points="56,4 58,9 63,10 59,13 60,18 56,15 51,18 52,13 48,10 53,9" fill="#fde047" stroke="#ea580c" strokeWidth="1.5" />
          <path
            d="M17,62 C17,34 31,24 50,24 C69,24 83,34 83,62 C83,80 70,86 50,86 C30,86 17,80 17,62 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <path
            d="M21,42 C34,35 66,35 79,42 L77,35 C65,29 35,29 23,35 Z"
            fill="#ef4444"
            stroke={OUTLINE}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <ellipse cx="50" cy="76" rx="17" ry="7.5" fill="#ffedd5" opacity="0.58" />
          <ellipse cx="33" cy="30" rx="6" ry="3" transform="rotate(-18 33 30)" fill="#ffffff" opacity="0.72" />
          <circle cx="38" cy="54" r="6.8" fill="#ffffff" stroke={OUTLINE} strokeWidth="2.2" />
          <circle cx="39" cy="54" r="3.8" fill="#0f172a" />
          <circle cx="37.5" cy="52.5" r="1.4" fill="#ffffff" />
          <ellipse cx="62" cy="54" rx="5" ry="5.5" fill="#0f172a" />
          <circle cx="60.5" cy="52" r="2" fill="#ffffff" />
          <path d="M41,64 L59,64 C59,74 41,74 41,64 Z" fill="#991b1b" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M45,69 Q50,67 55,69" stroke="#fda4af" strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx="27" cy="60" r="1.2" fill="#7c2d12" opacity="0.55" />
          <circle cx="30" cy="63" r="1.2" fill="#7c2d12" opacity="0.55" />
          <circle cx="72" cy="60" r="1.2" fill="#7c2d12" opacity="0.55" />
        </>
      );

    // 12. DUSTY PEBBLE
    case 'dusty_pebble':
      return (
        <>
          <ellipse cx="50" cy="89" rx="37" ry="7.5" fill="rgba(15,23,42,0.34)" />
          <path d="M14,62 L7,59 M14,67 L6,68" stroke="#57534e" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M86,62 L93,59 M86,67 L94,68" stroke="#57534e" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M13,68 C13,43 27,31 50,31 C73,31 87,43 87,68 C87,82 72,86 50,86 C28,86 13,82 13,68 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <circle cx="25" cy="74" r="2.2" fill="#78716c" opacity="0.5" />
          <circle cx="76" cy="73" r="2.5" fill="#78716c" opacity="0.5" />
          <circle cx="69" cy="78" r="1.6" fill="#78716c" opacity="0.45" />
          <path
            d="M22,36 C25,14 75,14 78,36 Z"
            fill="#facc15"
            stroke="#78350f"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <rect x="18" y="34" width="64" height="6.5" rx="3.2" fill="#eab308" stroke="#78350f" strokeWidth="2.4" />
          <rect x="43" y="19" width="14" height="12" rx="3.5" fill="#475569" stroke="#1e293b" strokeWidth="2" />
          <circle cx="50" cy="25" r="4" fill="#bae6fd" />
          <circle cx="49" cy="24" r="1.5" fill="#ffffff" />
          <circle cx="38" cy="56" r="8.2" fill="#f8fafc" fillOpacity="0.45" stroke="#334155" strokeWidth="2.6" />
          <circle cx="62" cy="56" r="8.2" fill="#f8fafc" fillOpacity="0.45" stroke="#334155" strokeWidth="2.6" />
          <line x1="46" y1="56" x2="54" y2="56" stroke="#334155" strokeWidth="2.6" />
          <circle cx="38" cy="56" r="4.2" fill="#0f172a" />
          <circle cx="62" cy="56" r="4.2" fill="#0f172a" />
          <circle cx="36.8" cy="54.5" r="1.6" fill="#ffffff" />
          <circle cx="60.8" cy="54.5" r="1.6" fill="#ffffff" />
          <ellipse cx="50" cy="61" rx="3.4" ry="2.4" fill="#fb7185" stroke="#881337" strokeWidth="1.4" />
          <path d="M45,68 Q50,71 55,68" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="32" cy="84" rx="7" ry="4" fill="#a8a29e" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="68" cy="84" rx="7" ry="4" fill="#a8a29e" stroke={OUTLINE} strokeWidth="2.4" />
        </>
      );

    // 13. STORM LYNX
    case 'storm_lynx':
      return (
        <>
          <ellipse cx="50" cy="89" rx="33" ry="7" fill="rgba(15,23,42,0.34)" />
          <path
            d="M78,70 C90,62 92,47 84,41 L88,49 L81,51 L86,58 L77,61 Z"
            fill="#fde047"
            stroke="#854d0e"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M27,36 L17,11 L39,25 Z" fill={slime.primaryColor} stroke={OUTLINE} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M17,11 L13,5 M17,11 L21,6" stroke="#f97316" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M73,36 L83,11 L61,25 Z" fill={slime.primaryColor} stroke={OUTLINE} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M83,11 L87,5 M83,11 L79,6" stroke="#f97316" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M18,65 C18,36 32,24 50,24 C68,24 82,36 82,65 C82,81 69,86 50,86 C31,86 18,81 18,65 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <ellipse cx="50" cy="76" rx="18" ry="7.5" fill="#fef9c3" opacity="0.6" />
          <polygon points="50,28 54,34 50,40 46,34" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.6" />
          <ellipse cx="34" cy="37" rx="7.5" ry="4" transform="rotate(-24 34 37)" fill="#ffffff" opacity="0.82" />
          <ellipse cx="38" cy="54" rx="5.5" ry="6.5" fill="#0f172a" />
          <ellipse cx="62" cy="54" rx="5.5" ry="6.5" fill="#0f172a" />
          <ellipse cx="38" cy="54" rx="2" ry="4.2" fill="#38bdf8" />
          <ellipse cx="62" cy="54" rx="2" ry="4.2" fill="#38bdf8" />
          <circle cx="36.8" cy="51.5" r="1.4" fill="#ffffff" />
          <circle cx="60.8" cy="51.5" r="1.4" fill="#ffffff" />
          <path d="M22,56 L29,58 M22,61 L29,61" stroke="#a16207" strokeWidth="2" strokeLinecap="round" />
          <path d="M78,56 L71,58 M78,61 L71,61" stroke="#a16207" strokeWidth="2" strokeLinecap="round" />
          <path d="M44,63 Q47,67 50,63 Q53,67 56,63" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );

    // 14. GLACIAL ARCHON
    case 'glacial_archon':
      return (
        <>
          <ellipse cx="50" cy="89" rx="34" ry="7.5" fill="rgba(15,23,42,0.36)" />
          <polygon points="12,48 16,38 20,48 16,58" fill="#a5f3fc" stroke="#0e7490" strokeWidth="2" />
          <polygon points="88,48 84,38 80,48 84,58" fill="#a5f3fc" stroke="#0e7490" strokeWidth="2" />
          <path
            d="M17,65 C17,36 30,22 50,22 C70,22 83,36 83,65 C83,81 70,86 50,86 C30,86 17,81 17,65 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.4"
          />
          <path
            d="M24,69 L34,76 L42,70 L50,78 L58,70 L66,76 L76,69 L72,82 Q50,86 28,82 Z"
            fill="#cffafe"
            opacity="0.78"
          />
          <polygon points="50,4 56,19 50,25 44,19" fill="#67e8f9" stroke="#164e63" strokeWidth="2.2" />
          <polygon points="36,11 43,21 38,25 32,19" fill="#a5f3fc" stroke="#164e63" strokeWidth="2" />
          <polygon points="64,11 68,19 62,25 57,21" fill="#a5f3fc" stroke="#164e63" strokeWidth="2" />
          <ellipse cx="35" cy="36" rx="8" ry="4.2" transform="rotate(-24 35 36)" fill="#ffffff" opacity="0.82" />
          <ellipse cx="38" cy="53" rx="5.5" ry="6.4" fill="#0f172a" />
          <ellipse cx="62" cy="53" rx="5.5" ry="6.4" fill="#0f172a" />
          <circle cx="38" cy="53" r="2.6" fill="#67e8f9" />
          <circle cx="62" cy="53" r="2.6" fill="#67e8f9" />
          <circle cx="36.6" cy="50.8" r="1.4" fill="#ffffff" />
          <circle cx="60.6" cy="50.8" r="1.4" fill="#ffffff" />
          <path d="M44,63 Q50,67 56,63" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );

    default:
      return (
        <>
          <ellipse cx="50" cy="88" rx="34" ry="8" fill="rgba(15,23,42,0.35)" />
          <path
            d="M15,64 C14,34 30,22 50,22 C70,22 86,34 85,64 C85,80 71,86 50,86 C29,86 15,80 15,64 Z"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.5"
          />
          <ellipse cx="35" cy="37" rx="10" ry="5.5" transform="rotate(-24 35 37)" fill="#ffffff" opacity="0.78" />
          <ellipse cx="38" cy="54" rx="5.5" ry="7" fill="#0f172a" />
          <ellipse cx="62" cy="54" rx="5.5" ry="7" fill="#0f172a" />
          <circle cx="36.5" cy="51.5" r="2.2" fill="#ffffff" />
          <circle cx="60.5" cy="51.5" r="2.2" fill="#ffffff" />
          <path d="M44,63 Q50,69 56,63" fill="none" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
        </>
      );
  }
}

export function buildStandaloneSlimeSvgDataUrl(slime: SlimeDefinition): string {
  const gradId = `g_${slime.id}`;
  const markup = renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="128" height="128">
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor={slime.highlightColor} />
          <stop offset="45%" stopColor={slime.primaryColor} />
          <stop offset="100%" stopColor={slime.secondaryColor} />
        </radialGradient>
      </defs>
      {renderUniqueSlimeArtwork(slime, gradId)}
    </svg>,
  );
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}
