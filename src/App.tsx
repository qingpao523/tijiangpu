import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Hammer,
  Pause,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  ArrowUpCircle,
  BookOpen,
  ChevronDown,
  Crown,
  Trophy,
  MapPin,
} from 'lucide-react';
import { AffixPanel } from './components/AffixPanel';
import { BossArenaCanvas, DpsLeaderboardEntry } from './components/BossArenaCanvas';
import { BossSidebar, BossSidebarSection } from './components/BossSidebar';
import { BroadcastTicker } from './components/BroadcastTicker';
import { EnhancePanel } from './components/EnhancePanel';
import { ForgeCanvas, ForgeVisualEvent } from './components/ForgeCanvas';
import {
  BossSettlementModal,
  BroadcastHistoryModal,
  FusionBuyoutModal,
  PauseModal,
  SupplyBoostModal,
} from './components/GameModals';
import { TitleScreen } from './components/TitleScreen';
import { WorkshopShopPanel } from './components/WorkshopShopPanel';
import { formatBigNumber, formatMeters } from './game/bigNumber';
import { BossId, FUNNY_BROADCAST_TEMPLATES, SIMULATED_PEERS, WEAPON_TIERS, WORLD_BOSSES, WeaponTierId } from './game/constants';
import {
  BossSettlementSummary,
  BroadcastMessage,
  GameSaveState,
  computeStats,
  createInitialState,
  evolveWeapon,
  exportSaveCode,
  importSaveCode,
  loadAffixPreset,
  loadSavedState,
  performRebirth,
  resolveEnhance,
  resolveForgeStrike,
  rollAffixes,
  saveAffixPreset,
  saveGameState,
  unlockDualWield,
} from './game/engine';
import { soundEngine } from './game/sound';

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
type ArenaMode = 'forge' | 'boss';
type ForgeTab = 'forge' | 'enhance' | 'affix' | 'shop' | 'gallery';

interface PendingSupply {
  title: string;
  rewardDesc: string;
  onReward: () => void;
}

const INITIAL_BROADCAST: BroadcastMessage = {
  id: 'welcome_bc',
  kind: 'silver',
  text: '【惨案】铁匠[狂徒张三]头铁硬冲+16，【满焊钢板折凳】当场炸成铁沫子，大家快去围观！',
  timestamp: Date.now(),
};

const FORGE_TAB_META: ReadonlyArray<{ id: ForgeTab; label: string; drawerTitle: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'forge', label: '进化', drawerTitle: '铸魂进化 · 神兵总览', Icon: ArrowUpCircle },
  { id: 'enhance', label: '淬火', drawerTitle: '淬火强化 · 冲星防爆', Icon: Flame },
  { id: 'affix', label: '洗炼', drawerTitle: '抽象词条洗炼与方案', Icon: Sparkles },
  { id: 'shop', label: '补给', drawerTitle: '激励补给 · 派对币工坊', Icon: ShoppingBag },
  { id: 'gallery', label: '图鉴', drawerTitle: '神兵图鉴 · 双持与转生', Icon: BookOpen },
];

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return isDesktop;
}

export default function App() {
  const isDesktop = useIsDesktop();
  const [saveState, setSaveState] = useState<GameSaveState>(() => loadSavedState());
  const [phase, setPhase] = useState<GamePhase>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });
  const [arenaMode, setArenaMode] = useState<ArenaMode>('forge');
  const [forgeTab, setForgeTab] = useState<ForgeTab>('forge');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileBossSection, setMobileBossSection] = useState<Exclude<BossSidebarSection, 'all'>>('rooms');
  const [activeBossId, setActiveBossId] = useState<BossId>('truck_king');
  const [bossSessionKey, setBossSessionKey] = useState(1);
  const [muted, setMuted] = useState(false);

  const [visualEvent, setVisualEvent] = useState<ForgeVisualEvent | null>(null);
  const [broadcastHistory, setBroadcastHistory] = useState<BroadcastMessage[]>([INITIAL_BROADCAST]);
  const [showBroadcastHistory, setShowBroadcastHistory] = useState(false);
  const [showFusionBuyoutOffer, setShowFusionBuyoutOffer] = useState(false);

  const [leaderboard, setLeaderboard] = useState<DpsLeaderboardEntry[]>([]);
  const [rapidClickStacks, setRapidClickStacks] = useState(0);
  const [burstActiveUntil, setBurstActiveUntil] = useState(0);
  const [bossSettlement, setBossSettlement] = useState<BossSettlementSummary | null>(null);
  const [settlementTripled, setSettlementTripled] = useState(false);
  const [pendingSupply, setPendingSupply] = useState<PendingSupply | null>(null);

  const eventSeqRef = useRef(1);
  const prevFusionTrialActiveRef = useRef(false);
  const [tickNow, setTickNow] = useState(() => Date.now());

  const latestBroadcast = broadcastHistory[0] ?? null;

  const pushBroadcast = useCallback((msg: BroadcastMessage) => {
    setBroadcastHistory((prev) => [msg, ...prev].slice(0, 20));
  }, []);

  // Mirror game state to document.body.dataset.state for deterministic verification
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // 1-second UI tick for active buff timers & periodic auto-save
  useEffect(() => {
    const id = window.setInterval(() => {
      setTickNow(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Detect when 3-minute fusion trial finishes -> prompt permanent buyout once cleanly
  useEffect(() => {
    const isTrialRunning = !saveState.fusionBuyoutOwned && saveState.fusionTrialUntil > tickNow;
    if (prevFusionTrialActiveRef.current && !isTrialRunning && !saveState.fusionBuyoutOwned && phase === 'playing') {
      setShowFusionBuyoutOffer(true);
    }
    prevFusionTrialActiveRef.current = isTrialRunning;
  }, [saveState.fusionTrialUntil, saveState.fusionBuyoutOwned, tickNow, phase]);

  // Auto-save whenever state meaningfully changes (throttled cleanly)
  const saveRef = useRef(saveState);
  saveRef.current = saveState;
  useEffect(() => {
    const t = window.setTimeout(() => saveGameState(saveRef.current), 400);
    return () => window.clearTimeout(t);
  }, [saveState]);

  // Lively ambient global server broadcasts every 22s while playing
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      const peer = SIMULATED_PEERS[Math.floor(Math.random() * SIMULATED_PEERS.length)];
      const tier = WEAPON_TIERS[peer.weaponTier - 1] ?? WEAPON_TIERS[0];
      const weaponName = tier.variants[Math.floor(Math.random() * 2)].name;
      const isWin = Math.random() < 0.42;
      const templates = isWin
        ? FUNNY_BROADCAST_TEMPLATES.enhanceWin
        : FUNNY_BROADCAST_TEMPLATES.blowup;
      const tpl = templates[Math.floor(Math.random() * templates.length)];
      pushBroadcast({
        id: `ambient_${Date.now()}`,
        kind: isWin ? 'gold' : 'silver',
        text: tpl
          .replace('{player}', peer.name)
          .replace('{weapon}', weaponName)
          .replace('{level}', String(Math.max(15, peer.enhanceLevel))),
        timestamp: Date.now(),
      });
    }, 22000);
    return () => window.clearInterval(id);
  }, [phase, pushBroadcast]);

  // Global keyboard shortcuts: P / Escape -> Pause or close active overlay, M -> Mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'KeyM' && !e.repeat) {
        setMuted((prev) => {
          const next = !prev;
          soundEngine.setMuted(next);
          return next;
        });
      } else if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
        if (pendingSupply) {
          setPendingSupply(null);
          return;
        }
        if (showBroadcastHistory) {
          setShowBroadcastHistory(false);
          return;
        }
        if (showFusionBuyoutOffer) {
          setShowFusionBuyoutOffer(false);
          return;
        }
        if (e.code === 'Escape' && mobileDrawerOpen) {
          setMobileDrawerOpen(false);
          return;
        }
        setPhase((cur) => (cur === 'playing' ? 'paused' : cur === 'paused' ? 'playing' : cur));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingSupply, showBroadcastHistory, showFusionBuyoutOffer, mobileDrawerOpen]);

  const stats = useMemo(
    () => computeStats(saveState, tickNow, rapidClickStacks),
    [saveState, tickNow, rapidClickStacks]
  );

  const emitVisual = useCallback((type: ForgeVisualEvent['type'], label?: string) => {
    eventSeqRef.current += 1;
    setVisualEvent({ id: eventSeqRef.current, type, label });
  }, []);

  const handleStartGame = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setPhase('playing');
    soundEngine.playStrike(true);
  }, []);

  const handleResetSave = useCallback(() => {
    const fresh = createInitialState();
    setSaveState(fresh);
    saveGameState(fresh);
    setArenaMode('forge');
    setForgeTab('forge');
    setMobileDrawerOpen(false);
    setBossSettlement(null);
    setPhase('playing');
  }, []);

  const handleForgeStrike = useCallback((inSweetSpot: boolean) => {
    let wasCrit = false;
    setSaveState((prev) => {
      const res = resolveForgeStrike(prev, inSweetSpot);
      wasCrit = res.isCritForge;
      return res.nextState;
    });
    soundEngine.playStrike(wasCrit || inSweetSpot);
  }, []);

  const handleEvolve = useCallback(() => {
    let evolvedName: string | null = null;
    setSaveState((prev) => {
      const { nextState, evolvedTo } = evolveWeapon(prev);
      if (evolvedTo) {
        evolvedName = evolvedTo.variants[0].name;
      }
      return nextState;
    });
    if (evolvedName) {
      soundEngine.playEvolution();
      emitVisual('evolve', `铸魂进化 · ${evolvedName}!`);
      pushBroadcast({
        id: `evo_${Date.now()}`,
        kind: 'gold',
        text: `【神兵跃迁】铁匠[${saveRef.current.playerName}]完成铸魂进化，解锁【${evolvedName}】！`,
        timestamp: Date.now(),
      });
    }
  }, [emitVisual, pushBroadcast]);

  const handleAttemptEnhance = useCallback(
    (useCharm: boolean) => {
      const outcome = resolveEnhance(saveRef.current, useCharm);
      if (outcome.error) {
        return { message: outcome.error, kind: 'error' as const };
      }
      setSaveState(outcome.nextState);
      if (outcome.broadcast) {
        pushBroadcast(outcome.broadcast);
      }
      if (outcome.succeeded) {
        soundEngine.playEnhanceSuccess(outcome.newLevel);
        emitVisual('enhance_win', `淬火成功 +${outcome.newLevel}!`);
        return {
          message: `剑鸣金光！武器成功淬火至 +${outcome.newLevel}！`,
          kind: 'win' as const,
        };
      }
      if (outcome.protectedByCharm) {
        soundEngine.playEnhanceFail(false);
        emitVisual('enhance_fail', '防爆符生效 · 等级无损!');
        return {
          message: `【玄学防爆符】显灵！挡住一次炸膛，等级稳稳保留在 +${outcome.newLevel}！`,
          kind: 'protected' as const,
        };
      }
      soundEngine.playEnhanceFail(outcome.exploded);
      emitVisual('enhance_fail', outcome.exploded ? '啪叽！炸膛回退!' : '强化滑铁卢 -1');
      return {
        message: outcome.exploded
          ? `啪叽炸膛回退至 +${outcome.newLevel}！已补偿【铁匠的怨念】永久加攻${
              outcome.triggeredBrokenBlade ? '，并触发【战损半截断刃】+20% 攻击彩蛋！' : '！'
            }`
          : `强化失败倒退至 +${outcome.newLevel}，获得 1 层【铁匠的怨念】(+3% 攻击)！`,
        kind: 'fail' as const,
      };
    },
    [emitVisual, pushBroadcast]
  );

  const handleToggleAffixLock = useCallback((slotIndex: number) => {
    setSaveState((prev) => ({
      ...prev,
      affixes: prev.affixes.map((a) =>
        a.slotIndex === slotIndex ? { ...a, locked: !a.locked } : a
      ),
    }));
  }, []);

  const handleRollAffixes = useCallback(() => {
    const res = rollAffixes(saveRef.current);
    if (res.error) {
      return { ok: false, message: res.error };
    }
    setSaveState(res.nextState);
    if (res.highRarityRolled) {
      soundEngine.playEnhanceSuccess(14);
      return { ok: true, message: '洗出金/红/彩极品抽象词条！快点击锁头保护起来！' };
    }
    soundEngine.playStrike(false);
    return { ok: true, message: '词条洗炼完成！' };
  }, []);

  const handleSavePreset = useCallback((slotId: number) => {
    const res = saveAffixPreset(saveRef.current, slotId);
    if (res.error) {
      return { ok: false, message: res.error };
    }
    setSaveState(res.nextState);
    soundEngine.playCoinPickup();
    return { ok: true, message: `已将当前词条保存至【方案 ${slotId}】！` };
  }, []);

  const handleLoadPreset = useCallback((slotId: number) => {
    const res = loadAffixPreset(saveRef.current, slotId);
    if (res.error) {
      return { ok: false, message: res.error };
    }
    setSaveState(res.nextState);
    soundEngine.playEnhanceSuccess(8);
    return { ok: true, message: `已一键切换至【方案 ${slotId}】！` };
  }, []);

  const handleUnlockDualWield = useCallback(() => {
    const res = unlockDualWield(saveRef.current);
    if (res.error) {
      return { ok: false, message: res.error };
    }
    setSaveState(res.nextState);
    soundEngine.playEvolution();
    emitVisual('evolve', '双持槽位解锁 · 副手上架!');
    pushBroadcast({
      id: `dw_${Date.now()}`,
      kind: 'gold',
      text: `【双持狂人】铁匠[${saveRef.current.playerName}]解锁双武器双持槽位，左右开弓横扫 Boss 房！`,
      timestamp: Date.now(),
    });
    return { ok: true, message: '已成功解锁双持副手槽位！铁砧旁已架起副手神兵！' };
  }, [emitVisual, pushBroadcast]);

  const openSupplyFlow = useCallback(
    (title: string, rewardDesc: string, onReward: () => void) => {
      if (saveRef.current.hasAdFreeCard) {
        onReward();
        soundEngine.playEnhanceSuccess(10);
        return;
      }
      setPendingSupply({ title, rewardDesc, onReward });
    },
    []
  );

  const handleActivateCarnival = useCallback(() => {
    openSupplyFlow(
      '百吨王狂欢号角（10分钟 ×2 爆率）',
      '激活后 10 分钟内，所有百吨王狂欢房间掉落金币、铁矿、回火石、强化石全部翻倍！',
      () => {
        setSaveState((prev) => ({
          ...prev,
          carnivalEventUntil: Date.now() + 10 * 60 * 1000,
        }));
        pushBroadcast({
          id: `carnival_${Date.now()}`,
          kind: 'cyan',
          text: `【狂欢号角】铁匠[${saveRef.current.playerName}]吹响百吨王狂欢号角，全服百吨王房间双倍爆率开启 10 分钟！`,
          timestamp: Date.now(),
        });
      }
    );
  }, [openSupplyFlow, pushBroadcast]);

  const handleBuyPack = useCallback(
    (packId: 'first_topup' | 'auto_forge' | 'ad_free' | 'rainbow_skin' | 'fusion_buyout') => {
      setSaveState((prev) => {
        if (packId === 'first_topup' && !prev.hasFirstTopup && prev.partyCoins >= 100) {
          soundEngine.playEvolution();
          return {
            ...prev,
            partyCoins: prev.partyCoins - 100,
            hasFirstTopup: true,
            protectionCharms: prev.protectionCharms + 10,
          };
        }
        if (packId === 'fusion_buyout' && !prev.fusionBuyoutOwned && prev.partyCoins >= 600) {
          soundEngine.playEvolution();
          setShowFusionBuyoutOffer(false);
          return {
            ...prev,
            partyCoins: prev.partyCoins - 600,
            fusionBuyoutOwned: true,
            fusionTrialUsed: true,
          };
        }
        if (packId === 'auto_forge' && !prev.hasAutoForgeLine && prev.partyCoins >= 600) {
          soundEngine.playEvolution();
          return {
            ...prev,
            partyCoins: prev.partyCoins - 600,
            hasAutoForgeLine: true,
            autoForgeEnabled: true,
          };
        }
        if (packId === 'ad_free' && !prev.hasAdFreeCard && prev.partyCoins >= 1200) {
          soundEngine.playEvolution();
          return {
            ...prev,
            partyCoins: prev.partyCoins - 1200,
            hasAdFreeCard: true,
            protectionCharms: prev.protectionCharms + 5,
          };
        }
        if (packId === 'rainbow_skin' && !prev.hasRainbowSkin && prev.partyCoins >= 1800) {
          soundEngine.playEvolution();
          pushBroadcast({
            id: `skin_${Date.now()}`,
            kind: 'gold',
            text: `【全服排面】大佬[${prev.playerName}]解锁【炫彩黑洞神兵幻化】与霓虹雕像底座！`,
            timestamp: Date.now(),
          });
          return {
            ...prev,
            partyCoins: prev.partyCoins - 1800,
            hasRainbowSkin: true,
            statue:
              prev.statue.holderName === prev.playerName
                ? { ...prev.statue, hasNeonPedestal: true }
                : prev.statue,
          };
        }
        return prev;
      });
    },
    [pushBroadcast]
  );

  const handleWorshipStatue = useCallback(() => {
    setSaveState((prev) => {
      if (prev.statue.worshipedToday) return prev;
      soundEngine.playCoinPickup();
      const giftGold = Math.max(500, prev.weaponTier * 800);
      return {
        ...prev,
        gold: prev.gold + giftGold,
        statue: {
          ...prev.statue,
          likes: prev.statue.likes + 1,
          worshipedToday: true,
        },
      };
    });
  }, []);

  const handleUpdatePlayerName = useCallback((nextName: string) => {
    setSaveState((prev) => ({
      ...prev,
      playerName: nextName,
      statue:
        prev.statue.holderName === prev.playerName
          ? { ...prev.statue, holderName: nextName }
          : prev.statue,
    }));
  }, []);

  const handleImportSave = useCallback((code: string) => {
    const res = importSaveCode(code);
    if (!res.state) {
      return { ok: false, message: res.error ?? '存档码无效' };
    }
    setSaveState(res.state);
    saveGameState(res.state);
    soundEngine.playEvolution();
    return { ok: true, message: '存档导入成功！关闭暂停界面即可继续打铁！' };
  }, []);

  const handleBossDefeated = useCallback(
    (summary: BossSettlementSummary) => {
      setBossSettlement(summary);
      setSettlementTripled(false);
      setMobileDrawerOpen(false);
      setPhase('gameover');

      setSaveState((prev) => {
        const ds = computeStats(prev);
        const nextStatue = summary.becameNewStatueHolder
          ? {
              holderName: prev.playerName,
              weaponName: ds.currentWeaponName,
              weaponTier: prev.weaponTier,
              enhanceLevel: prev.enhanceLevel,
              lengthMeters: ds.visualLengthMeters,
              likes: prev.statue.likes + 12,
              worshipedToday: false,
              hasNeonPedestal: prev.hasRainbowSkin,
            }
          : prev.statue;

        return {
          ...prev,
          gold: prev.gold + summary.goldEarned,
          iron: prev.iron + summary.ironEarned,
          temperStones: prev.temperStones + summary.temperStonesEarned,
          enhanceStones: prev.enhanceStones + summary.enhanceStonesEarned,
          stealthHammerShards: prev.stealthHammerShards + summary.stealthHammerShardsEarned,
          firstBreaks: prev.firstBreaks + (summary.gotFirstBreak ? 1 : 0),
          bossClears: {
            ...prev.bossClears,
            [summary.bossId]: (prev.bossClears[summary.bossId] ?? 0) + 1,
          },
          statue: nextStatue,
        };
      });

      if (summary.gotFirstBreak) {
        const tpl = FUNNY_BROADCAST_TEMPLATES.firstBreak[0];
        pushBroadcast({
          id: `fb_${Date.now()}`,
          kind: 'gold',
          text: tpl
            .replace('{player}', saveRef.current.playerName)
            .replace('{boss}', summary.bossName),
          timestamp: Date.now(),
        });
      }
    },
    [pushBroadcast]
  );

  const handleClaimTripleSettlement = useCallback(() => {
    if (!bossSettlement || settlementTripled) return;
    openSupplyFlow(
      '战利品 3 倍翻倍领',
      `额外补发 2 倍 Boss 战利品（金币 +${formatBigNumber(bossSettlement.goldEarned * 2)} 等）`,
      () => {
        setSettlementTripled(true);
        setSaveState((prev) => ({
          ...prev,
          gold: prev.gold + bossSettlement.goldEarned * 2,
          iron: prev.iron + bossSettlement.ironEarned * 2,
          temperStones: prev.temperStones + bossSettlement.temperStonesEarned * 2,
          enhanceStones: prev.enhanceStones + bossSettlement.enhanceStonesEarned * 2,
        }));
      }
    );
  }, [bossSettlement, settlementTripled, openSupplyFlow]);

  const handleClaimOffline = useCallback(
    (triple: boolean) => {
      const grant = (mult: number) => {
        setSaveState((prev) => ({
          ...prev,
          iron: prev.iron + prev.pendingOfflineIron * mult,
          gold: prev.gold + prev.pendingOfflineGold * mult,
          pendingOfflineIron: 0,
          pendingOfflineGold: 0,
          pendingOfflineSeconds: 0,
        }));
      };
      if (triple) {
        openSupplyFlow('离线打铁 3 倍领', '补领剩余 2 倍离线铁矿与金币', () => grant(3));
      } else {
        grant(1);
        soundEngine.playCoinPickup();
      }
    },
    [openSupplyFlow]
  );

  // Render Title Screen when in 'title' phase
  if (phase === 'title') {
    return (
      <TitleScreen
        hasProgress={saveState.forgeLevel > 0 || saveState.enhanceLevel > 0}
        savedLengthMeters={stats.visualLengthMeters}
        savedEnhanceLevel={saveState.enhanceLevel}
        onStart={handleStartGame}
        onResetSave={handleResetSave}
      />
    );
  }

  const nextEvolution = stats.nextTierDef;

  const switchArenaMode = (mode: ArenaMode) => {
    setArenaMode(mode);
    setMobileDrawerOpen(false);
    if (mode === 'boss') {
      setBossSessionKey((k) => k + 1);
    }
  };

  const renderForgeTabBody = () => {
    if (forgeTab === 'forge') {
      return (
        <div className="flex flex-col gap-3.5">
          {/* Weapon Stats Summary */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-[#151210] border border-[#342C26] rounded-md p-3">
              <div className="text-xs text-stone-400">单锤攻击力</div>
              <div className="font-num text-xl font-black text-[#F5EFE6] mt-0.5">
                {formatBigNumber(stats.effectiveAtk)}
              </div>
            </div>
            <div className="bg-[#151210] border border-[#342C26] rounded-md p-3">
              <div className="text-xs text-stone-400">视觉总长度</div>
              <div className="font-num text-xl font-black text-amber-400 mt-0.5">
                {formatMeters(stats.visualLengthMeters)}
              </div>
            </div>
            <div className="bg-[#151210] border border-[#342C26] rounded-md p-3">
              <div className="text-xs text-stone-400">暴击率 / 爆伤</div>
              <div className="font-num text-sm font-bold text-stone-200 mt-1">
                {Math.round(stats.critChance * 100)}% / ×{stats.critMultiplier.toFixed(1)}
              </div>
            </div>
            <div className="bg-[#151210] border border-[#342C26] rounded-md p-3">
              <div className="text-xs text-stone-400">当前防爆符</div>
              <div className="font-num text-sm font-bold text-amber-300 mt-1 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{saveState.protectionCharms} 张</span>
              </div>
            </div>
          </div>

          {/* Weapon Evolution Card (铸魂进化) */}
          <div className="bg-[#161310] border border-[#3C332B] rounded-md p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-[#F5EFE6]">铸魂进化 · 炉具跃迁</span>
              <span className="font-num text-xs text-amber-300 font-bold">
                {saveState.weaponTier} / 6 阶
              </span>
            </div>

            {nextEvolution ? (
              <>
                <div className="text-xs text-stone-300 leading-relaxed">
                  下一形态：<strong className="text-amber-300">{nextEvolution.variants[0].name}</strong>
                  {' '}（解锁 {nextEvolution.furnaceName}，基础攻击 ×{nextEvolution.baseAtkMultiplier}）
                </div>

                <div className="flex flex-col gap-1 text-xs font-num">
                  <div className="flex justify-between">
                    <span className="text-stone-400">锻造等级进度</span>
                    <span className={saveState.forgeLevel >= nextEvolution.minForgeLevel ? 'text-emerald-300 font-bold' : 'text-stone-200'}>
                      Lv.{saveState.forgeLevel} / {nextEvolution.minForgeLevel}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">进化铁矿需求</span>
                    <span className={saveState.iron >= nextEvolution.evolveIronCost ? 'text-emerald-300 font-bold' : 'text-stone-200'}>
                      {formatBigNumber(saveState.iron)} / {formatBigNumber(nextEvolution.evolveIronCost)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!stats.canEvolve}
                  onClick={handleEvolve}
                  className={`forge-btn w-full py-3 rounded-md font-black text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    stats.canEvolve
                      ? 'bg-amber-500 hover:bg-amber-400 text-[#141210]'
                      : 'bg-[#2A241E] text-stone-400'
                  }`}
                >
                  {stats.canEvolve ? `立即铸魂进化 → ${nextEvolution.tier}阶` : '继续敲铁满足条件后进化'}
                </button>
              </>
            ) : (
              <div className="text-xs text-amber-200 font-bold">
                已达最高 6 阶恒星锻造形态！继续敲铁可无限拉伸长度，或前往图鉴页【转生重铸】。
              </div>
            )}
          </div>

          {/* Quick Jump Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                openSupplyFlow(
                  '白炽炉温暴走（3分钟）',
                  '开启 3 分钟 100% 暴击锻造 ×5 + 自动狂敲！',
                  () =>
                    setSaveState((prev) => ({
                      ...prev,
                      incandescentOverdriveUntil: Date.now() + 3 * 60 * 1000,
                    }))
                )
              }
              className="forge-btn py-3 px-3 rounded-md bg-[#2A2017] hover:bg-[#36291D] text-amber-300 font-black text-xs cursor-pointer"
            >
              开启白炽暴走 ×5
            </button>

            <button
              type="button"
              onClick={() => switchArenaMode('boss')}
              className="forge-btn py-3 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-[#141210] font-black text-xs cursor-pointer"
            >
              进 Boss 房抢首破
            </button>
          </div>
        </div>
      );
    }

    if (forgeTab === 'enhance') {
      return (
        <EnhancePanel
          state={saveState}
          stats={stats}
          onAttemptEnhance={handleAttemptEnhance}
          onRequestFreeCharms={() =>
            openSupplyFlow(
              '玄学防爆符补给',
              '免费领取 3 张【玄学防爆保护符】，冲高阶稳如老狗！',
              () =>
                setSaveState((prev) => ({
                  ...prev,
                  protectionCharms: prev.protectionCharms + 3,
                }))
            )
          }
        />
      );
    }

    if (forgeTab === 'affix') {
      return (
        <AffixPanel
          state={saveState}
          stats={stats}
          onToggleLock={handleToggleAffixLock}
          onRollAffixes={handleRollAffixes}
          onRequestLockCharges={() =>
            openSupplyFlow(
              '红字词条锁补给',
              '免费领取 5 次极品词条锁定次数！',
              () =>
                setSaveState((prev) => ({
                  ...prev,
                  affixLockCharges: prev.affixLockCharges + 5,
                }))
            )
          }
          onSavePreset={handleSavePreset}
          onLoadPreset={handleLoadPreset}
        />
      );
    }

    return (
      <WorkshopShopPanel
        mode={forgeTab}
        state={saveState}
        stats={stats}
        onTriggerOverdrive={() =>
          openSupplyFlow(
            '白炽炉温暴走（3分钟）',
            '3 分钟 100% 暴击锻造 ×5 + 自动高速连敲！',
            () =>
              setSaveState((prev) => ({
                ...prev,
                incandescentOverdriveUntil: Date.now() + 3 * 60 * 1000,
              }))
          )
        }
        onTriggerFusionTrial={() => {
          soundEngine.playEvolution();
          setSaveState((prev) => ({
            ...prev,
            fusionTrialUntil: Date.now() + 3 * 60 * 1000,
            fusionTrialUsed: true,
          }));
        }}
        onActivateCarnival={handleActivateCarnival}
        onBuyPack={handleBuyPack}
        onToggleAutoForge={() =>
          setSaveState((prev) => ({
            ...prev,
            autoForgeEnabled: !prev.autoForgeEnabled,
          }))
        }
        onSelectVariant={(tier: WeaponTierId, variantIdx: 0 | 1) => {
          setSaveState((prev) => ({
            ...prev,
            weaponTier: tier,
            weaponVariantIndex: variantIdx,
          }));
        }}
        onUnlockDualWield={handleUnlockDualWield}
        onSelectOffhand={(tier: WeaponTierId, variantIdx: 0 | 1) => {
          setSaveState((prev) => ({
            ...prev,
            offhandTier: tier,
            offhandVariantIndex: variantIdx,
          }));
        }}
        onRebirth={() => {
          const next = performRebirth(saveRef.current);
          if (next) {
            soundEngine.playEvolution();
            setSaveState(next);
            setForgeTab('forge');
            emitVisual('evolve', `转生重铸 #${next.rebirthCount} 完成!`);
          }
        }}
        onClaimOffline={handleClaimOffline}
      />
    );
  };

  const activeMobileDrawerTitle =
    arenaMode === 'forge'
      ? FORGE_TAB_META.find((t) => t.id === forgeTab)?.drawerTitle ?? '打铁工坊'
      : mobileBossSection === 'rooms'
        ? '世界 Boss 房间 (8 阶梯)'
        : mobileBossSection === 'leaderboard'
          ? '实时伤害榜 (Top 10)'
          : '榜一 1:1 黄金雕像';

  return (
    <div className="w-full h-full flex flex-col bg-[#141210] text-[#F5EFE6] overflow-hidden">
      {/* === TOP GAME HUD BAR (Dedicated 2-Row Mobile Layout vs 1-Row Desktop Layout) === */}
      {isDesktop ? (
        <div className="shrink-0 bg-[#1B1714] border-b-2 border-[#0D0B09] px-4 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => switchArenaMode('forge')}
              className={`px-3 py-1.5 rounded text-sm font-black whitespace-nowrap flex items-center gap-1.5 cursor-pointer border-2 transition-colors ${
                arenaMode === 'forge'
                  ? 'bg-amber-500 text-[#141210] border-[#0D0B09]'
                  : 'bg-[#26201B] text-stone-300 border-[#383029] hover:text-white'
              }`}
            >
              <Hammer className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>打铁工坊</span>
            </button>

            <button
              type="button"
              onClick={() => switchArenaMode('boss')}
              className={`px-3 py-1.5 rounded text-sm font-black whitespace-nowrap flex items-center gap-1.5 cursor-pointer border-2 transition-colors ${
                arenaMode === 'boss'
                  ? 'bg-amber-500 text-[#141210] border-[#0D0B09]'
                  : 'bg-[#26201B] text-stone-300 border-[#383029] hover:text-white'
              }`}
            >
              <Swords className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>世界 Boss</span>
            </button>
          </div>

          <div className="flex items-center gap-5 text-sm font-bold">
            <div className="flex items-baseline gap-1.5 whitespace-nowrap shrink-0">
              <span className="text-[11px] text-stone-400">铁矿</span>
              <span data-testid="hud-iron" className="font-num text-stone-100">
                {formatBigNumber(saveState.iron)}
              </span>
            </div>
            <span className="text-stone-600" aria-hidden="true">·</span>
            <div className="flex items-baseline gap-1.5 whitespace-nowrap shrink-0">
              <span className="text-[11px] text-stone-400">金币</span>
              <span data-testid="hud-gold" className="font-num text-amber-300">
                {formatBigNumber(saveState.gold)}
              </span>
            </div>
            <span className="text-stone-600" aria-hidden="true">·</span>
            <div className="flex items-baseline gap-1.5 whitespace-nowrap shrink-0">
              <span className="text-[11px] text-stone-400">强化石</span>
              <span className="font-num text-orange-300">{saveState.enhanceStones}</span>
            </div>
            <span className="text-stone-600" aria-hidden="true">·</span>
            <div className="flex items-baseline gap-1.5 whitespace-nowrap shrink-0">
              <span className="text-[11px] text-stone-400">回火石</span>
              <span className="font-num text-sky-300">{saveState.temperStones}</span>
            </div>
            <span className="text-stone-600" aria-hidden="true">·</span>
            <div className="flex items-baseline gap-1.5 whitespace-nowrap shrink-0">
              <span className="text-[11px] text-stone-400">神兵长度</span>
              <span data-testid="hud-length" className="font-num text-amber-400">
                {formatMeters(stats.visualLengthMeters)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? '取消静音 (M)' : '静音 (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                setMuted((prev) => {
                  const next = !prev;
                  soundEngine.setMuted(next);
                  return next;
                });
              }}
              className="w-9 h-9 rounded bg-[#26201B] hover:bg-[#342C25] border border-[#3E352D] flex items-center justify-center text-stone-200 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="暂停游戏 (P)"
              onClick={(e) => {
                e.currentTarget.blur();
                setPhase('paused');
              }}
              className="w-9 h-9 rounded bg-[#26201B] hover:bg-[#342C25] border border-[#3E352D] flex items-center justify-center text-stone-200 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <header className="shrink-0 bg-[#1B1714] border-b-2 border-[#0D0B09] flex flex-col">
          {/* Mobile Row 1: Mode Toggle + Weapon Length + Mute/Pause */}
          <div className="px-2.5 py-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => switchArenaMode('forge')}
                className={`px-2.5 py-1.5 rounded text-xs font-black whitespace-nowrap flex items-center gap-1 cursor-pointer border-2 ${
                  arenaMode === 'forge'
                    ? 'bg-amber-500 text-[#141210] border-[#0D0B09]'
                    : 'bg-[#26201B] text-stone-300 border-[#383029]'
                }`}
              >
                <Hammer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>打铁</span>
              </button>

              <button
                type="button"
                onClick={() => switchArenaMode('boss')}
                className={`px-2.5 py-1.5 rounded text-xs font-black whitespace-nowrap flex items-center gap-1 cursor-pointer border-2 ${
                  arenaMode === 'boss'
                    ? 'bg-amber-500 text-[#141210] border-[#0D0B09]'
                    : 'bg-[#26201B] text-stone-300 border-[#383029]'
                }`}
              >
                <Swords className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>世界 Boss</span>
              </button>
            </div>

            <div className="flex items-baseline gap-1 min-w-0 justify-center">
              <span className="text-[10px] text-stone-400 shrink-0">长</span>
              <span data-testid="hud-length" className="font-num text-sm font-black text-amber-400 truncate">
                {formatMeters(stats.visualLengthMeters)}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                aria-label={muted ? '取消静音 (M)' : '静音 (M)'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMuted((prev) => {
                    const next = !prev;
                    soundEngine.setMuted(next);
                    return next;
                  });
                }}
                className="w-9 h-9 rounded bg-[#26201B] border border-[#3E352D] flex items-center justify-center text-stone-200 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label="暂停游戏 (P)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setPhase('paused');
                }}
                className="w-9 h-9 rounded bg-[#26201B] border border-[#3E352D] flex items-center justify-center text-stone-200 cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile Row 2: All 4 Core Currencies Always Visible at a Glance */}
          <div className="bg-[#14110E] border-t border-[#2C241E] px-2.5 py-1 grid grid-cols-4 gap-1 text-[11px] font-bold">
            <div className="flex items-baseline justify-center gap-1 whitespace-nowrap">
              <span className="text-stone-400 text-[10px]">铁矿</span>
              <span data-testid="hud-iron" className="font-num text-stone-100">
                {formatBigNumber(saveState.iron)}
              </span>
            </div>
            <div className="flex items-baseline justify-center gap-1 whitespace-nowrap">
              <span className="text-stone-400 text-[10px]">金币</span>
              <span data-testid="hud-gold" className="font-num text-amber-300">
                {formatBigNumber(saveState.gold)}
              </span>
            </div>
            <div className="flex items-baseline justify-center gap-1 whitespace-nowrap">
              <span className="text-stone-400 text-[10px]">强化</span>
              <span className="font-num text-orange-300">{saveState.enhanceStones}</span>
            </div>
            <div className="flex items-baseline justify-center gap-1 whitespace-nowrap">
              <span className="text-stone-400 text-[10px]">回火</span>
              <span className="font-num text-sky-300">{saveState.temperStones}</span>
            </div>
          </div>
        </header>
      )}

      {/* Global Broadcast Banner (clickable to inspect history) */}
      <BroadcastTicker
        message={latestBroadcast}
        historyCount={broadcastHistory.length}
        onOpenHistory={() => setShowBroadcastHistory(true)}
      />

      {/* Mobile Always-Visible 1-Tap Boss Quick Switcher Strip (all 8 Bosses right at the top!) */}
      {!isDesktop && arenaMode === 'boss' && (
        <div
          data-testid="mobile-boss-strip"
          aria-label="快速切换世界 Boss"
          className="shrink-0 bg-[#171310] border-b border-[#2F2721] px-2 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        >
          {WORLD_BOSSES.map((b) => {
            const active = b.id === activeBossId;
            const showDouble = b.isCarnivalFeatured && stats.isCarnivalActive;
            return (
              <button
                key={b.id}
                type="button"
                data-testid={`mobile-boss-chip-${b.id}`}
                onClick={() => {
                  setActiveBossId(b.id);
                  setBossSessionKey((k) => k + 1);
                  setMobileDrawerOpen(false);
                }}
                className={`shrink-0 px-2 py-1 rounded border flex items-center gap-1.5 text-xs font-black whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-500 text-[#141210] border-amber-300'
                    : 'bg-[#231D18] text-stone-200 border-[#383029]'
                }`}
              >
                <img
                  src={b.imageUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-sm object-cover shrink-0 bg-[#141210]"
                />
                <span>{b.roomTier}·{b.name.split('·')[0]}</span>
                {showDouble && (
                  <span className={active ? 'text-[#141210] font-num' : 'text-sky-300 font-num'}>
                    ×2
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* === MAIN STAGE === */}
      <main className="relative flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Primary Live 2D Canvas Stage (Full-Height on Mobile Portrait, Flex-1 Left on Desktop) */}
        <section className="relative flex-1 min-h-0 flex flex-col bg-[#141210]">
          {arenaMode === 'forge' ? (
            <ForgeCanvas
              state={saveState}
              stats={stats}
              paused={phase !== 'playing' || showBroadcastHistory || showFusionBuyoutOffer}
              visualEvent={visualEvent}
              onForgeStrike={handleForgeStrike}
            />
          ) : (
            <BossArenaCanvas
              key={`${activeBossId}_${bossSessionKey}`}
              bossId={activeBossId}
              state={saveState}
              stats={stats}
              paused={phase !== 'playing' || showBroadcastHistory || showFusionBuyoutOffer}
              burstActiveUntil={burstActiveUntil}
              onTriggerBurstOffer={() =>
                openSupplyFlow(
                  '10秒 5倍攻速狂暴抢首破',
                  '攻速翻 5 倍 + 攻击额外 ×1.8，全力冲刺榜一与最后一击！',
                  () => setBurstActiveUntil(Date.now() + 10000)
                )
              }
              onLeaderboardUpdate={(entries, stacks) => {
                setLeaderboard(entries);
                setRapidClickStacks(stacks);
              }}
              onBonusCoinGain={(gold) => {
                setSaveState((prev) => ({ ...prev, gold: prev.gold + gold }));
              }}
              onBossDefeated={handleBossDefeated}
            />
          )}
        </section>

        {/* === DESKTOP RIGHT-SIDE INDUSTRIAL CONTROL DOCK (>= 1024px) === */}
        {isDesktop && (
          <aside className="w-[390px] xl:w-[410px] shrink-0 bg-[#1B1714] border-l-2 border-[#0D0B09] flex flex-col overflow-hidden">
            {arenaMode === 'boss' ? (
              <div className="flex-1 overflow-y-auto p-4">
                <BossSidebar
                  activeBossId={activeBossId}
                  state={saveState}
                  stats={stats}
                  leaderboard={leaderboard}
                  rapidClickStacks={rapidClickStacks}
                  section="all"
                  onSelectBoss={(id) => {
                    setActiveBossId(id);
                    setBossSessionKey((k) => k + 1);
                  }}
                  onWorshipStatue={handleWorshipStatue}
                  onToggleHideEffects={() =>
                    setSaveState((prev) => ({ ...prev, hideOtherEffects: !prev.hideOtherEffects }))
                  }
                  onActivateCarnival={handleActivateCarnival}
                />
              </div>
            ) : (
              <>
                <div
                  role="tablist"
                  aria-label="打铁铺系统切换"
                  className="shrink-0 grid grid-cols-5 bg-[#14110F] border-b border-[#342C26] p-1 gap-1"
                >
                  {FORGE_TAB_META.map(({ id, label, Icon }) => {
                    const active = forgeTab === id;
                    return (
                      <button
                        key={id}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => setForgeTab(id)}
                        className={`py-2 px-1 rounded text-xs font-black flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? 'bg-amber-500 text-[#141210]'
                            : 'text-stone-400 hover:text-stone-100 hover:bg-[#221D19]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex-1 overflow-y-auto p-4">{renderForgeTabBody()}</div>
              </>
            )}
          </aside>
        )}

        {/* === MOBILE SLIDE-UP BOTTOM SHEET DRAWER (< 1024px) === */}
        {!isDesktop && mobileDrawerOpen && (
          <div className="absolute inset-0 z-30 flex flex-col justify-end">
            {/* Tap upper dimmed canvas area to collapse drawer cleanly */}
            <button
              type="button"
              aria-label="收起功能抽屉"
              onClick={() => setMobileDrawerOpen(false)}
              className="flex-1 w-full bg-black/45 cursor-pointer"
            />

            <aside
              data-testid="mobile-drawer"
              aria-label={activeMobileDrawerTitle}
              className="w-full max-h-[64dvh] bg-[#1B1714] border-t-2 border-amber-500/70 rounded-t-xl flex flex-col overflow-hidden shadow-[0_-6px_24px_rgba(0,0,0,0.65)]"
            >
              {/* Drawer Header */}
              <div className="shrink-0 px-4 py-2.5 bg-[#151210] border-b border-[#342C26] flex items-center justify-between gap-2">
                <span className="text-sm font-black text-amber-300 truncate">
                  {activeMobileDrawerTitle}
                </span>
                <button
                  type="button"
                  data-testid="mobile-drawer-close"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="px-3 py-1.5 rounded bg-[#28221D] border border-[#42382F] text-xs font-bold text-stone-200 flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  <span>收起</span>
                </button>
              </div>

              {/* Drawer Scrollable Content */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 pb-5">
                {arenaMode === 'forge' ? (
                  renderForgeTabBody()
                ) : (
                  <BossSidebar
                    activeBossId={activeBossId}
                    state={saveState}
                    stats={stats}
                    leaderboard={leaderboard}
                    rapidClickStacks={rapidClickStacks}
                    section={mobileBossSection}
                    onSelectBoss={(id) => {
                      setActiveBossId(id);
                      setBossSessionKey((k) => k + 1);
                      setMobileDrawerOpen(false);
                    }}
                    onWorshipStatue={handleWorshipStatue}
                    onToggleHideEffects={() =>
                      setSaveState((prev) => ({ ...prev, hideOtherEffects: !prev.hideOtherEffects }))
                    }
                    onActivateCarnival={handleActivateCarnival}
                  />
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* === MOBILE FIXED BOTTOM NAVIGATION BAR (< 1024px) === */}
      {!isDesktop && (
        <nav
          data-testid="mobile-bottom-nav"
          aria-label="移动端底部快捷导航"
          className="shrink-0 bg-[#171310] border-t-2 border-[#0D0B09] px-1.5 pt-1.5 safe-bottom"
        >
          {arenaMode === 'forge' ? (
            <div role="tablist" aria-label="打铁铺系统切换" className="grid grid-cols-5 gap-1">
              {FORGE_TAB_META.map(({ id, label, Icon }) => {
                const isSelected = mobileDrawerOpen && forgeTab === id;
                const hasActionHint =
                  (id === 'forge' && stats.canEvolve) ||
                  (id === 'shop' && saveState.pendingOfflineIron > 0);
                return (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={isSelected}
                    type="button"
                    onClick={() => {
                      if (mobileDrawerOpen && forgeTab === id) {
                        setMobileDrawerOpen(false);
                      } else {
                        setForgeTab(id);
                        setMobileDrawerOpen(true);
                      }
                    }}
                    className={`relative min-h-[50px] py-1.5 px-1 rounded-md flex flex-col items-center justify-center gap-0.5 text-[11px] font-black cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-amber-500 text-[#141210]'
                        : hasActionHint
                          ? 'bg-[#282016] text-amber-300 border border-amber-400/60'
                          : 'bg-[#211C18] text-stone-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="leading-none">{label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'rooms' as const, label: '换Boss(8)', Icon: MapPin },
                  { id: 'leaderboard' as const, label: '伤害榜', Icon: Trophy },
                  { id: 'statue' as const, label: '黄金雕像', Icon: Crown },
                ] as const
              ).map(({ id, label, Icon }) => {
                const isSelected = mobileDrawerOpen && mobileBossSection === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (mobileDrawerOpen && mobileBossSection === id) {
                        setMobileDrawerOpen(false);
                      } else {
                        setMobileBossSection(id);
                        setMobileDrawerOpen(true);
                      }
                    }}
                    className={`min-h-[50px] py-1.5 px-1 rounded-md flex flex-col items-center justify-center gap-0.5 text-[11px] font-black cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-amber-500 text-[#141210]'
                        : 'bg-[#211C18] text-stone-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="leading-none">{label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => switchArenaMode('forge')}
                className="min-h-[50px] py-1.5 px-1 rounded-md bg-[#2A2016] border border-amber-500/50 text-amber-300 flex flex-col items-center justify-center gap-0.5 text-[11px] font-black cursor-pointer"
              >
                <Hammer className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="leading-none">回工坊</span>
              </button>
            </div>
          )}
        </nav>
      )}

      {/* Focused Modals */}
      {phase === 'paused' && (
        <PauseModal
          playerName={saveState.playerName}
          onUpdatePlayerName={handleUpdatePlayerName}
          onExportSaveCode={() => exportSaveCode(saveRef.current)}
          onImportSaveCode={handleImportSave}
          onResume={() => setPhase('playing')}
          onReturnTitle={() => setPhase('title')}
          onResetSave={handleResetSave}
        />
      )}

      {phase === 'gameover' && bossSettlement && (
        <BossSettlementModal
          summary={bossSettlement}
          claimedTriple={settlementTripled}
          onClaimTripleLoot={handleClaimTripleSettlement}
          onFightAgain={() => {
            setBossSettlement(null);
            setBossSessionKey((k) => k + 1);
            setPhase('playing');
          }}
          onBackToForge={() => {
            setBossSettlement(null);
            setArenaMode('forge');
            setPhase('playing');
          }}
        />
      )}

      {showBroadcastHistory && (
        <BroadcastHistoryModal
          history={broadcastHistory}
          onClose={() => setShowBroadcastHistory(false)}
        />
      )}

      {showFusionBuyoutOffer && !saveState.fusionBuyoutOwned && (
        <FusionBuyoutModal
          partyCoins={saveState.partyCoins}
          onBuyPermanent={() => handleBuyPack('fusion_buyout')}
          onClose={() => setShowFusionBuyoutOffer(false)}
        />
      )}

      {pendingSupply && (
        <SupplyBoostModal
          title={pendingSupply.title}
          rewardDesc={pendingSupply.rewardDesc}
          instantFree={saveState.hasAdFreeCard}
          onComplete={() => {
            const cb = pendingSupply.onReward;
            setPendingSupply(null);
            cb();
            soundEngine.playEnhanceSuccess(10);
          }}
          onCancel={() => setPendingSupply(null)}
        />
      )}
    </div>
  );
}
