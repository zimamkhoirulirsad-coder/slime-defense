import React, { memo, useId } from 'react';
import coinIconUrl from '../assets/images/icon_coin.png';
import crystalIconUrl from '../assets/images/icon_crystal.png';
import gemIconUrl from '../assets/images/icon_gem.png';
import { ENEMY_ARCHETYPE_MAP } from '../game/battleEngine';
import { ENEMY_SPRITE_META, getEnemySpriteSheetUrl } from '../game/enemySprites';
import { getSlimeGlowProfile, getSlimeSpriteSheetUrl } from '../game/slimeCatalog';
import type { EnemyVariant, SlimeDefinition, SlimeStarLevel } from '../game/types';
import { renderUniqueSlimeArtwork } from './slimeArtwork';

export const TicketIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M3 5h18v5h-3v4h3v5H3v-5h3v-4H3z"
      fill="#fbbf24"
      stroke="#78350f"
      strokeWidth="1.8"
    />
    <path d="M9 6v12" stroke="#92400e" strokeWidth="1.5" strokeDasharray="2 2" />
    <path d="M12 10h4v4h-4z" fill="#fef3c7" />
  </svg>
);

export const CoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <img
    src={coinIconUrl}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`${className} object-contain [image-rendering:pixelated]`}
  />
);

export const OrichalcumIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <img
    src={crystalIconUrl}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`${className} object-contain [image-rendering:pixelated]`}
  />
);

export const CrystalIcon = OrichalcumIcon;

export const GemIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <img
    src={gemIconUrl}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`${className} object-contain [image-rendering:pixelated]`}
  />
);

export const HeartIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M3 5h6v3h6V5h6v9h-3v3h-3v3H9v-3H6v-3H3z"
      fill="#fb7185"
      stroke="#881337"
      strokeWidth="1.8"
    />
    <path d="M5 7h3v3H5z" fill="#ffe4e6" />
  </svg>
);

const SPRITE_TRANSFORM_BY_TIER: Record<1 | 2 | 3 | 4 | 5, { scale: number; offsetY: string }> = {
  1: { scale: 1.34, offsetY: '-33%' },
  2: { scale: 1.26, offsetY: '-25%' },
  3: { scale: 1.21, offsetY: '-22%' },
  4: { scale: 1.16, offsetY: '-17%' },
  5: { scale: 1.14, offsetY: '-13%' },
};

const SPRITE_ROW_TOP_PCT: Record<'idle' | 'walk' | 'ranged', string> = {
  idle: '-1.5625%',
  walk: '-103.125%',
  ranged: '-204.6875%',
};

interface SlimeSpriteProps {
  slime: SlimeDefinition;
  size?: number | string;
  starLevel?: SlimeStarLevel;
  visualTier?: SlimeStarLevel;
  stackCount?: number;
  animationMode?: 'idle' | 'walk' | 'ranged';
  unitLevel?: number;
  glow?: boolean;
  animate?: boolean;
  staticMode?: boolean;
  animationDelay?: string;
  className?: string;
}

const SlimeSpriteInner: React.FC<SlimeSpriteProps> = ({
  slime,
  size = 56,
  starLevel,
  visualTier,
  stackCount = 1,
  animationMode = 'idle',
  unitLevel,
  glow,
  animate = false,
  staticMode = false,
  animationDelay,
  className = '',
}) => {
  const reactUid = useId().replace(/:/g, '_');
  const gradId = `slime_grad_${slime.id}_${reactUid}`;
  const gradIdBack = `slime_grad_back_${slime.id}_${reactUid}`;
  const effectiveTier: 1 | 2 | 3 | 4 | 5 = visualTier ?? starLevel ?? 1;
  const spriteSheetUrl = getSlimeSpriteSheetUrl(slime, effectiveTier);
  const spriteFrame = SPRITE_TRANSFORM_BY_TIER[effectiveTier];
  const showGlow = glow ?? Boolean(starLevel || unitLevel);
  const glowProfile = showGlow
    ? getSlimeGlowProfile(slime, { starLevel, unitLevel })
    : null;
  const clampedStack = Math.max(1, Math.min(3, Math.round(stackCount)));

  const wrapperStyle: React.CSSProperties = {
    width: size,
    height: size,
    ...(animationDelay ? { animationDelay } : {}),
    ...(glowProfile
      ? ({
          '--slime-glow-color': glowProfile.color,
          '--slime-glow-blur-min': `${glowProfile.blurMinPx}px`,
          '--slime-glow-blur-max': `${glowProfile.blurMaxPx}px`,
          '--slime-glow-op-min': String(glowProfile.haloOpacityMin),
          '--slime-glow-op-max': String(glowProfile.haloOpacityMax),
          '--slime-glow-scale-min': String(glowProfile.haloScaleMin),
          '--slime-glow-scale-max': String(glowProfile.haloScaleMax),
          '--slime-glow-duration': `${glowProfile.durationSec}s`,
        } as React.CSSProperties)
      : {}),
  };

  const renderSlimeBody = (bodyGradId: string, delayOverride?: string) =>
    spriteSheetUrl ? (
      <div className="relative w-full h-full overflow-hidden">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[5%] left-1/2 -translate-x-1/2 w-[66%] h-[16%] rounded-full bg-slate-950/40"
        />
        <div
          className="relative w-full h-full"
          style={{
            transform: `translateY(${spriteFrame.offsetY}) scale(${spriteFrame.scale})`,
            transformOrigin: '50% 50%',
          }}
        >
          <img
            src={spriteSheetUrl}
            alt={slime.name}
            draggable={false}
            className={staticMode ? '' : `slime-sheet-anim-${animationMode}`}
            style={{
              position: 'absolute',
              maxWidth: 'none',
              width: '610.9375%',
              height: slime.spriteRows === 4 ? '407.8125%' : '306.25%',
              left: '-1.5625%',
              top: SPRITE_ROW_TOP_PCT[animationMode],
              imageRendering: 'pixelated',
              ...(staticMode
                ? { transform: 'translate3d(0, 0, 0)' }
                : delayOverride ?? animationDelay
                  ? { animationDelay: delayOverride ?? animationDelay }
                  : {}),
            }}
          />
        </div>
      </div>
    ) : (
      <svg
        viewBox="0 0 100 100"
        className={`relative w-full h-full ${
          staticMode
            ? ''
            : glowProfile
              ? 'slime-svg-glow'
              : 'drop-shadow-[0_5px_6px_rgba(0,0,0,0.38)]'
        }`}
      >
        <defs>
          <radialGradient id={bodyGradId} cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor={slime.highlightColor} />
            <stop offset="45%" stopColor={slime.primaryColor} />
            <stop offset="100%" stopColor={slime.secondaryColor} />
          </radialGradient>
        </defs>

        {renderUniqueSlimeArtwork(slime, bodyGradId)}
      </svg>
    );

  return (
    <div
      data-glow-tier={glowProfile ? String(glowProfile.tier) : undefined}
      data-element={slime.element}
      data-slime-model={slime.id}
      data-sprite-tier={spriteSheetUrl ? String(effectiveTier) : undefined}
      data-stack-count={clampedStack > 1 ? String(clampedStack) : undefined}
      className={`relative inline-flex items-center justify-center select-none ${
        animate && !staticMode ? 'animate-slime-bounce' : ''
      } ${className}`}
      style={wrapperStyle}
    >
      {glowProfile && (
        <span
          aria-hidden="true"
          className={staticMode ? 'slime-aura-halo-static' : 'slime-aura-halo'}
        />
      )}

      {starLevel && (
        <div
          className={`absolute top-[1%] left-1/2 -translate-x-1/2 w-full flex items-center justify-center z-10 pointer-events-none ${
            starLevel >= 5 ? 'gap-[1.5%]' : starLevel === 4 ? 'gap-[2%]' : 'gap-[3%]'
          }`}
          aria-label={`${starLevel} stars`}
        >
          {Array.from({ length: starLevel }).map((_, i) => (
            <svg
              key={i}
              viewBox="0 0 16 16"
              style={{
                width: starLevel >= 5 ? '17%' : starLevel === 4 ? '19.5%' : '24%',
                height: 'auto',
                minWidth: starLevel >= 5 ? 6 : starLevel === 4 ? 7 : 8,
                maxWidth: starLevel >= 5 ? 10 : starLevel === 4 ? 11 : 13,
              }}
              className="aspect-square shrink-0"
            >
              <polygon
                points="8,1 10.2,5.4 15,6.1 11.5,9.5 12.3,14.3 8,12 3.7,14.3 4.5,9.5 1,6.1 5.8,5.4"
                fill="#fde047"
                stroke="#78350f"
                strokeWidth="1.5"
              />
            </svg>
          ))}
        </div>
      )}

      {clampedStack >= 2 ? (
        <div className="relative z-[1] w-full h-full">
          <div
            data-stack-unit="1"
            className="absolute left-[-4%] top-[10%] w-[68%] h-[68%] z-[1] brightness-95"
          >
            {renderSlimeBody(gradIdBack, '0.18s')}
          </div>
          <div
            data-stack-unit="2"
            className="absolute right-[-4%] bottom-[-2%] w-[74%] h-[74%] z-[2]"
          >
            {renderSlimeBody(gradId)}
          </div>
          {clampedStack >= 3 && (
            <div
              data-stack-unit="3"
              className="absolute left-[14%] bottom-[-4%] w-[68%] h-[68%] z-[3]"
            >
              {renderSlimeBody(`${gradId}_3`, '0.32s')}
            </div>
          )}
        </div>
      ) : (
        <div className="relative z-[1] w-full h-full">{renderSlimeBody(gradId)}</div>
      )}
    </div>
  );
};

export const SlimeSprite = memo(
  SlimeSpriteInner,
  (prev, next) =>
    prev.slime.id === next.slime.id &&
    prev.size === next.size &&
    prev.starLevel === next.starLevel &&
    prev.visualTier === next.visualTier &&
    prev.stackCount === next.stackCount &&
    prev.animationMode === next.animationMode &&
    prev.unitLevel === next.unitLevel &&
    prev.glow === next.glow &&
    prev.animate === next.animate &&
    prev.staticMode === next.staticMode &&
    prev.animationDelay === next.animationDelay &&
    prev.className === next.className,
);

const DarkSlimeSpriteInner: React.FC<{
  variant: EnemyVariant;
  size?: number;
  hitFlash?: boolean;
  mode?: 'idle' | 'run';
}> = ({ variant, size = 42, hitFlash = false, mode = 'idle' }) => {
  const meta = ENEMY_SPRITE_META[variant] ?? ENEMY_SPRITE_META.standard;
  const archetype = ENEMY_ARCHETYPE_MAP[variant] ?? ENEMY_ARCHETYPE_MAP.standard;
  const sheetUrl = getEnemySpriteSheetUrl(variant);
  const isGhostly = variant === 'specter' || variant === 'boss_phantom';
  const rowTop = hitFlash ? '-204.6875%' : mode === 'run' ? '-103.125%' : '-1.5625%';
  const animClass = hitFlash
    ? ''
    : mode === 'run'
      ? 'slime-sheet-anim-ranged'
      : 'slime-sheet-anim-idle';

  return (
    <div
      data-enemy-variant={variant}
      className={`relative inline-flex items-center justify-center select-none overflow-hidden ${
        isGhostly ? 'opacity-85' : ''
      }`}
      style={{ width: size, height: size }}
    >
      <div
        className="relative w-full h-full"
        style={{
          transform: `translateY(${meta.uiOffsetY}) scale(${meta.uiScale})`,
          transformOrigin: '50% 50%',
        }}
      >
        <img
          src={sheetUrl}
          alt={archetype.name}
          draggable={false}
          className={animClass}
          style={{
            position: 'absolute',
            maxWidth: 'none',
            width: '610.9375%',
            height: '306.25%',
            left: '-1.5625%',
            top: rowTop,
            imageRendering: 'pixelated',
          }}
        />
      </div>
    </div>
  );
};

export const DarkSlimeSprite = memo(
  DarkSlimeSpriteInner,
  (prev, next) =>
    prev.variant === next.variant &&
    prev.size === next.size &&
    prev.hitFlash === next.hitFlash &&
    prev.mode === next.mode,
);
