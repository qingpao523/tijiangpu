export type WeaponTierId = 1 | 2 | 3 | 4 | 5 | 6;

export interface WeaponVariant {
  id: string;
  name: string;
  tagline: string;
  styleKey:
    | 'cleaver'
    | 'rebar'
    | 'greatsword'
    | 'stool'
    | 'pliers'
    | 'gatling'
    | 'neon'
    | 'crane'
    | 'brick'
    | 'router'
    | 'blackhole'
    | 'dyson';
}

export interface WeaponTierDef {
  tier: WeaponTierId;
  minForgeLevel: number;
  baseLengthMeters: number;
  maxPreviewMeters: number;
  baseAtkMultiplier: number;
  evolveIronCost: number;
  furnaceName: string;
  furnaceDesc: string;
  accentColor: string;
  variants: [WeaponVariant, WeaponVariant];
}

export const WEAPON_TIERS: WeaponTierDef[] = [
  {
    tier: 1,
    minForgeLevel: 0,
    baseLengthMeters: 0.3,
    maxPreviewMeters: 1.5,
    baseAtkMultiplier: 1,
    evolveIronCost: 0,
    furnaceName: '村口红砖土窑',
    furnaceDesc: '手拉风箱呼哧响，出炉自带铁锈渣',
    accentColor: '#D97706',
    variants: [
      { id: 'cleaver', name: '生锈大菜刀', tagline: '切菜砍铁两不误，刀背打着铁补丁', styleKey: 'cleaver' },
      { id: 'rebar', name: '工地生锈钢筋', tagline: '拆迁队严选螺纹钢，敲起来直掉渣', styleKey: 'rebar' },
    ],
  },
  {
    tier: 2,
    minForgeLevel: 30,
    baseLengthMeters: 1.4,
    maxPreviewMeters: 4.0,
    baseAtkMultiplier: 3.5,
    evolveIronCost: 120,
    furnaceName: '五金厂电焊台',
    furnaceDesc: '焊花四溅，万物皆可满焊加固',
    accentColor: '#F59E0B',
    variants: [
      { id: 'greatsword', name: '物理超度大宝剑', tagline: '焊着钢筋与活动扳手，挥舞自带哐当声', styleKey: 'greatsword' },
      { id: 'stool', name: '满焊钢板折凳', tagline: '十大武器之首，实心钢板加厚版', styleKey: 'stool' },
    ],
  },
  {
    tier: 3,
    minForgeLevel: 80,
    baseLengthMeters: 3.6,
    maxPreviewMeters: 10.0,
    baseAtkMultiplier: 12,
    evolveIronCost: 850,
    furnaceName: '重工高频感应炉',
    furnaceDesc: '工业级电磁加热，敲出排气管轰鸣',
    accentColor: '#EA580C',
    variants: [
      { id: 'pliers', name: '工业液压大铁钳', tagline: '双排气管冒黑烟，长度突破三米大关', styleKey: 'pliers' },
      { id: 'gatling', name: '加特林重工铁锤', tagline: '六管旋转锤头，一锤顶十锤', styleKey: 'gatling' },
    ],
  },
  {
    tier: 4,
    minForgeLevel: 160,
    baseLengthMeters: 9.5,
    maxPreviewMeters: 24.0,
    baseAtkMultiplier: 48,
    evolveIronCost: 6500,
    furnaceName: '赛博等离子熔炉',
    furnaceDesc: '高压电弧奔涌，直接捅穿打铁铺房顶',
    accentColor: '#38BDF8',
    variants: [
      { id: 'neon', name: '40米霓虹灯管光剑', tagline: '捅穿屋顶钢梁，自带高亮度离子拖尾', styleKey: 'neon' },
      { id: 'crane', name: '塔吊吊臂巨剑', tagline: '工地天际线霸主，一挥掀起钢铁飓风', styleKey: 'crane' },
    ],
  },
  {
    tier: 5,
    minForgeLevel: 280,
    baseLengthMeters: 22.0,
    maxPreviewMeters: 38.0,
    baseAtkMultiplier: 220,
    evolveIronCost: 52000,
    furnaceName: '聚变反应堆火炉',
    furnaceDesc: '托卡马克磁约束，锻造概念级神兵',
    accentColor: '#A855F7',
    variants: [
      { id: 'brick', name: '概念级大板砖', tagline: '表面流淌量子代码，朴实无华但必拍晕', styleKey: 'brick' },
      { id: 'router', name: '量子断网路由器巨斧', tagline: '八根高频天线雷电护体，专治高延迟', styleKey: 'router' },
    ],
  },
  {
    tier: 6,
    minForgeLevel: 450,
    baseLengthMeters: 40.0,
    maxPreviewMeters: 120.0,
    baseAtkMultiplier: 1200,
    evolveIronCost: 420000,
    furnaceName: '恒星锻造核心',
    furnaceDesc: '戴森球能量直供，刀身扭曲周围星空',
    accentColor: '#F43F5E',
    variants: [
      { id: 'blackhole', name: '黑洞斩舰刀', tagline: '刀锋引力透镜扭曲星海，横跨半个Boss房', styleKey: 'blackhole' },
      { id: 'dyson', name: '戴森球引力重剑', tagline: '内置微型恒星炉心，一剑改写重力法则', styleKey: 'dyson' },
    ],
  },
];

export type AffixRarity = 'white' | 'blue' | 'purple' | 'gold' | 'red' | 'prismatic';

export interface AffixRarityMeta {
  rarity: AffixRarity;
  label: string;
  color: string;
  bgTint: string;
  weight: number;
}

export const AFFIX_RARITY_META: Record<AffixRarity, AffixRarityMeta> = {
  white: { rarity: 'white', label: '白', color: '#E2DDD5', bgTint: 'rgba(226,221,213,0.08)', weight: 36 },
  blue: { rarity: 'blue', label: '蓝', color: '#38BDF8', bgTint: 'rgba(56,189,248,0.12)', weight: 27 },
  purple: { rarity: 'purple', label: '紫', color: '#C084FC', bgTint: 'rgba(192,132,252,0.14)', weight: 18 },
  gold: { rarity: 'gold', label: '金', color: '#FBBF24', bgTint: 'rgba(251,191,36,0.16)', weight: 12 },
  red: { rarity: 'red', label: '红', color: '#FB7185', bgTint: 'rgba(251,113,133,0.18)', weight: 5 },
  prismatic: { rarity: 'prismatic', label: '彩', color: '#34D399', bgTint: 'rgba(52,211,153,0.20)', weight: 2 },
};

export type AffixEffectKey =
  | 'length_40m'
  | 'armor_shred'
  | 'heavy_crit'
  | 'peer_siphon'
  | 'rapid_click_crit'
  | 'low_hp_execute'
  | 'atk_flat_pct'
  | 'crit_dmg'
  | 'forge_iron_gain'
  | 'boss_loot'
  | 'prismatic_overdrive';

export interface AffixTemplate {
  id: string;
  name: string;
  rarity: AffixRarity;
  description: string;
  effectKey: AffixEffectKey;
  value: number;
}

export const AFFIX_POOL: AffixTemplate[] = [
  // White
  { id: 'heavy_iron', name: '十斤加厚铁胚', rarity: 'white', description: '基础攻击 +12%，挥舞更有分量', effectKey: 'atk_flat_pct', value: 0.12 },
  { id: 'scrap_collector', name: '顺手捡铁渣', rarity: 'white', description: '每次敲铁额外产出 +18% 铁矿', effectKey: 'forge_iron_gain', value: 0.18 },
  { id: 'sharp_edge', name: '磨刀石开刃', rarity: 'white', description: '暴击伤害 +25%', effectKey: 'crit_dmg', value: 0.25 },
  // Blue
  { id: 'wrench_weld', name: '祖传扳手加焊', rarity: 'blue', description: '基础攻击 +28%，结构更结实', effectKey: 'atk_flat_pct', value: 0.28 },
  { id: 'site_feast', name: '工地蹭盒饭', rarity: 'blue', description: '世界Boss掉落金币与回火石 +25%', effectKey: 'boss_loot', value: 0.25 },
  { id: 'boss_pie', name: '老板画大饼', rarity: 'blue', description: '每次敲铁铁矿 +35%，画得越大铁越多', effectKey: 'forge_iron_gain', value: 0.35 },
  { id: 'arc_spark', name: '电焊强光刺眼', rarity: 'blue', description: '暴击伤害 +55%', effectKey: 'crit_dmg', value: 0.55 },
  // Purple
  { id: 'siphon_purple', name: '蹭饭之王·初阶', rarity: 'purple', description: '联机房前3大佬打出伤害时，白嫖 1% 溅射分红', effectKey: 'peer_siphon', value: 0.01 },
  { id: 'steel_temper', name: '三昧柴油淬火', rarity: 'purple', description: '基础攻击 +55%，炉火更猛烈', effectKey: 'atk_flat_pct', value: 0.55 },
  { id: 'crane_hook', name: '工地塔吊外挂', rarity: 'purple', description: '暴击伤害 +115%，吊臂配重压顶', effectKey: 'crit_dmg', value: 1.15 },
  // Gold
  { id: 'heavy_miracle', name: '大力出奇迹', rarity: 'gold', description: '攻速降低 40%，但每次重劈必触发 8 倍暴击', effectKey: 'heavy_crit', value: 8 },
  { id: 'client_rush', name: '甲方连环催', rarity: 'gold', description: '连点越快暴击率越高，最高叠加 100 层 (+100% 暴击)', effectKey: 'rapid_click_crit', value: 100 },
  { id: 'siphon_gold', name: '蹭饭之王·至尊', rarity: 'gold', description: '联机房前3大佬打出伤害时，白嫖 1.8% 溅射分红', effectKey: 'peer_siphon', value: 0.018 },
  { id: 'weld_god', name: '满焊老师傅', rarity: 'gold', description: '基础攻击 +110%，世界 Boss 掉落 +45%', effectKey: 'atk_flat_pct', value: 1.1 },
  // Red
  { id: 'forty_meters', name: '四十米先跑三十九米', rarity: 'red', description: '武器视觉长度额外 +60%，攻击范围翻倍，攻击 +80%', effectKey: 'length_40m', value: 0.6 },
  { id: 'physical_enlighten', name: '物理超度', rarity: 'red', description: '对机械护甲与护盾类 Boss 伤害 ×3.5，破盾全屏震动', effectKey: 'armor_shred', value: 3.5 },
  { id: 'last_hit_snipe', name: '偷鸡摸狗抢尾刀', rarity: 'red', description: 'Boss 血量低于 15% 时，单次伤害 ×3.2 专抢首破', effectKey: 'low_hp_execute', value: 3.2 },
  // Prismatic
  { id: 'dyson_magnet', name: '焊死油门·戴森共振', rarity: 'prismatic', description: '全局攻击 ×2.2，武器视觉长度 +40%，全属性暴涨', effectKey: 'prismatic_overdrive', value: 2.2 },
  { id: 'blackhole_gold', name: '黑洞吸金磁场', rarity: 'prismatic', description: '全局攻击 ×1.9，Boss 掉落与铁矿产出 ×2', effectKey: 'boss_loot', value: 1.0 },
];

export interface EnhanceRule {
  nextLevel: number;
  successRate: number; // 0..1
  stageLabel: string;
  failOutcome: 'none' | 'minus_one' | 'reset_10' | 'reset_15';
  failDesc: string;
  ironCost: number;
  stoneCost: number;
  needsTensionBeat: boolean;
}

export function getEnhanceRule(currentLevel: number): EnhanceRule {
  const next = currentLevel + 1;
  if (next <= 7) {
    return {
      nextLevel: next,
      successRate: 1.0,
      stageLabel: '新手甜蜜期',
      failOutcome: 'none',
      failDesc: '100% 成功，无惩罚',
      ironCost: Math.round(35 * Math.pow(1.42, currentLevel)),
      stoneCost: Math.max(1, Math.floor(next / 2)),
      needsTensionBeat: false,
    };
  }
  if (next <= 12) {
    const rate = Math.max(0.4, 0.7 - (next - 8) * 0.075);
    return {
      nextLevel: next,
      successRate: Number(rate.toFixed(3)),
      stageLabel: '血压爬升期',
      failOutcome: 'minus_one',
      failDesc: '失败倒退 1 级',
      ironCost: Math.round(160 * Math.pow(1.48, currentLevel - 5)),
      stoneCost: Math.round(4 + (next - 7) * 3),
      needsTensionBeat: true,
    };
  }
  if (next <= 18) {
    const rate = Math.max(0.15, 0.35 - (next - 13) * 0.04);
    return {
      nextLevel: next,
      successRate: Number(rate.toFixed(3)),
      stageLabel: '赌狗高潮期',
      failOutcome: 'reset_10',
      failDesc: '未贴符炸膛回退至 +10（必爆铁匠怨念）',
      ironCost: Math.round(850 * Math.pow(1.52, currentLevel - 10)),
      stoneCost: Math.round(18 + (next - 12) * 6),
      needsTensionBeat: true,
    };
  }
  const rate = Math.max(0.03, 0.1 - (next - 19) * 0.006);
  return {
    nextLevel: next,
    successRate: Number(rate.toFixed(3)),
    stageLabel: '大佬装逼期',
    failOutcome: 'reset_15',
    failDesc: '未贴符炸膛回退至 +15（产出炫彩雷电特效）',
    ironCost: Math.round(4200 * Math.pow(1.45, Math.min(35, currentLevel - 15))),
    stoneCost: Math.round(55 + (next - 18) * 12),
    needsTensionBeat: true,
  };
}

export type BossArchetype = 'truck_king' | 'gold_vault' | 'signal_tower' | 'space_drill';

export type BossId =
  | 'truck_king'
  | 'gold_vault'
  | 'signal_tower'
  | 'space_drill'
  | 'truck_king_carnival'
  | 'gold_vault_ultra'
  | 'signal_tower_999'
  | 'space_drill_dyson';

export interface WorldBossDef {
  id: BossId;
  archetype: BossArchetype;
  roomTier: number;
  roomLabel: string;
  name: string;
  subtitle: string;
  imageUrl: string;
  recommendedPower: number;
  maxHp: number;
  maxShield: number;
  hasHeavyArmor: boolean;
  mechanicTitle: string;
  mechanicDesc: string;
  rewardGold: number;
  rewardIron: number;
  rewardTemperStones: number;
  rewardEnhanceStones: number;
  accentColor: string;
  isCarnivalFeatured?: boolean;
}

export const WORLD_BOSSES: WorldBossDef[] = [
  {
    id: 'truck_king',
    archetype: 'truck_king',
    roomTier: 1,
    roomLabel: '1号厂房 · 新手飙车区',
    name: '百吨王·失控泥头车尊者',
    subtitle: '血厚防高，每隔 20 秒鸣笛开冲，打爆轮胎触发双倍掉宝虚弱期',
    imageUrl: '/src/assets/images/boss_truck_king_1797597324018.jpg',
    recommendedPower: 150,
    maxHp: 45000,
    maxShield: 12000,
    hasHeavyArmor: true,
    mechanicTitle: '轮胎弱点破防',
    mechanicDesc: '点击高亮巨轮弱点打爆，进入 10 秒双倍掉宝虚弱期',
    rewardGold: 2400,
    rewardIron: 900,
    rewardTemperStones: 8,
    rewardEnhanceStones: 10,
    accentColor: '#F59E0B',
    isCarnivalFeatured: true,
  },
  {
    id: 'gold_vault',
    archetype: 'gold_vault',
    roomTier: 2,
    roomLabel: '2号金库 · 抢钱狂欢区',
    name: '吞金兽·百米黄金保险柜',
    subtitle: '每掉 10% 血量全屏喷射金币雨，狂点抢币解压感拉满',
    imageUrl: '/src/assets/images/boss_gold_vault_1797597323736.jpg',
    recommendedPower: 1800,
    maxHp: 380000,
    maxShield: 0,
    hasHeavyArmor: false,
    mechanicTitle: '10%血量喷金雨',
    mechanicDesc: '血条每跌破 10% 喷射大量可点击金币雨，手速越快赚越多',
    rewardGold: 16000,
    rewardIron: 5500,
    rewardTemperStones: 18,
    rewardEnhanceStones: 22,
    accentColor: '#FBBF24',
  },
  {
    id: 'signal_tower',
    archetype: 'signal_tower',
    roomTier: 3,
    roomLabel: '3号基站 · 460ms重灾区',
    name: '460ms 断网魔尊·巨型信号塔',
    subtitle: '每隔 30 秒释放卡顿波，敲碎头顶三根天线触发全屏破防',
    imageUrl: '/src/assets/images/boss_signal_tower_1797597325253.jpg',
    recommendedPower: 16000,
    maxHp: 2800000,
    maxShield: 800000,
    hasHeavyArmor: true,
    mechanicTitle: '三根天线破防',
    mechanicDesc: '点碎头顶三口高频雷达锅，直接解除卡顿并触发 2.5 倍破防易伤',
    rewardGold: 95000,
    rewardIron: 38000,
    rewardTemperStones: 35,
    rewardEnhanceStones: 45,
    accentColor: '#38BDF8',
  },
  {
    id: 'space_drill',
    archetype: 'space_drill',
    roomTier: 4,
    roomLabel: '4号星港 · 破甲验兵场',
    name: '宇宙拆迁办·深空巨型钻头',
    subtitle: '高阶星际钻机，厚重钛金护盾专考高强化与【物理超度】破甲流',
    imageUrl: '/src/assets/images/boss_space_drill_1797597329798.jpg',
    recommendedPower: 180000,
    maxHp: 28000000,
    maxShield: 14000000,
    hasHeavyArmor: true,
    mechanicTitle: '钛金钻盾考验',
    mechanicDesc: '拥有超厚护盾，【物理超度】词条可对其造成 3.5 倍毁灭破盾',
    rewardGold: 650000,
    rewardIron: 280000,
    rewardTemperStones: 80,
    rewardEnhanceStones: 110,
    accentColor: '#FB7185',
  },
  {
    id: 'truck_king_carnival',
    archetype: 'truck_king',
    roomTier: 5,
    roomLabel: '5号高速 · 狂欢双倍区',
    name: '超载百吨王·八轴重卡霸主',
    subtitle: '周末百吨王狂欢主场！双倍爆率加持，打爆重载双轮掉落成吨回火石',
    imageUrl: '/src/assets/images/boss_truck_king_1797597324018.jpg',
    recommendedPower: 1500000,
    maxHp: 240000000,
    maxShield: 95000000,
    hasHeavyArmor: true,
    mechanicTitle: '狂欢重载双轮',
    mechanicDesc: '百吨王狂欢期固定享双倍爆率，击破轮胎再叠虚弱易伤',
    rewardGold: 4200000,
    rewardIron: 1900000,
    rewardTemperStones: 170,
    rewardEnhanceStones: 230,
    accentColor: '#F97316',
    isCarnivalFeatured: true,
  },
  {
    id: 'gold_vault_ultra',
    archetype: 'gold_vault',
    roomTier: 6,
    roomLabel: '6号央库 · 亿金喷泉区',
    name: '黄金巨鳄·千亿钛金金库',
    subtitle: '满载金条的移动央库，每次掉血喷射天量暴富金雨',
    imageUrl: '/src/assets/images/boss_gold_vault_1797597323736.jpg',
    recommendedPower: 12000000,
    maxHp: 2100000000,
    maxShield: 350000000,
    hasHeavyArmor: false,
    mechanicTitle: '千亿金币狂潮',
    mechanicDesc: '每掉 10% 血喷射超高额金雨，单轮直接赚够双持解锁费',
    rewardGold: 32000000,
    rewardIron: 12500000,
    rewardTemperStones: 340,
    rewardEnhanceStones: 450,
    accentColor: '#FDE047',
  },
  {
    id: 'signal_tower_999',
    archetype: 'signal_tower',
    roomTier: 7,
    roomLabel: '7号超算 · 999ms深渊',
    name: '999ms 丢包魔尊·星际路由塔',
    subtitle: '跨星系信号干扰巨塔，击碎高压三锅天线引爆全图共振破防',
    imageUrl: '/src/assets/images/boss_signal_tower_1797597325253.jpg',
    recommendedPower: 95000000,
    maxHp: 18500000000,
    maxShield: 7500000000,
    hasHeavyArmor: true,
    mechanicTitle: '高压三锅破防',
    mechanicDesc: '顶住 999ms 卡顿波点碎三根天线，瞬间引爆 2.5 倍破防窗口',
    rewardGold: 220000000,
    rewardIron: 92000000,
    rewardTemperStones: 680,
    rewardEnhanceStones: 900,
    accentColor: '#22D3EE',
  },
  {
    id: 'space_drill_dyson',
    archetype: 'space_drill',
    roomTier: 8,
    roomLabel: '8号深空 · 榜一终极试炼',
    name: '戴森拆迁办·行星粉碎巨钻',
    subtitle: '40米黑洞神兵终极检阅场，全服榜一大哥的荣耀试金石',
    imageUrl: '/src/assets/images/boss_space_drill_1797597329798.jpg',
    recommendedPower: 800000000,
    maxHp: 180000000000,
    maxShield: 95000000000,
    hasHeavyArmor: true,
    mechanicTitle: '行星级钻盾',
    mechanicDesc: '双持神兵 + 高阶淬火 + 物理超度终极考场，首破掉落海量神锤碎片',
    rewardGold: 1800000000,
    rewardIron: 820000000,
    rewardTemperStones: 1500,
    rewardEnhanceStones: 2100,
    accentColor: '#F43F5E',
  },
];

export const TITLE_BG_IMAGE = '/src/assets/images/forge_title_bg_1797597324244.jpg';

export interface PeerBlacksmith {
  id: string;
  name: string;
  title: string;
  weaponTier: WeaponTierId;
  enhanceLevel: number;
  lengthMeters: number;
  baseDps: number;
  isNewbie?: boolean;
}

export const SIMULATED_PEERS: PeerBlacksmith[] = [
  { id: 'p1', name: '五金厂吴彦祖', title: '榜一大哥', weaponTier: 6, enhanceLevel: 21, lengthMeters: 52.4, baseDps: 4200 },
  { id: 'p2', name: '狂徒张三', title: '炸膛常客', weaponTier: 4, enhanceLevel: 15, lengthMeters: 18.8, baseDps: 1950 },
  { id: 'p3', name: '村口王铁柱', title: '电焊宗师', weaponTier: 5, enhanceLevel: 17, lengthMeters: 31.2, baseDps: 2800 },
  { id: 'p4', name: '打铁不加班', title: '洗炼欧皇', weaponTier: 3, enhanceLevel: 12, lengthMeters: 7.4, baseDps: 780 },
  { id: 'p5', name: '萌新小菜刀', title: '刚进服5分钟', weaponTier: 1, enhanceLevel: 2, lengthMeters: 0.22, baseDps: 45, isNewbie: true },
  { id: 'p6', name: '大锤八十', title: '炉温战神', weaponTier: 4, enhanceLevel: 14, lengthMeters: 14.5, baseDps: 1420 },
  { id: 'p7', name: '蹭饭第一名', title: '专业混子', weaponTier: 2, enhanceLevel: 8, lengthMeters: 2.3, baseDps: 290 },
  { id: 'p8', name: '蓝翔挖掘机', title: '重工领队', weaponTier: 3, enhanceLevel: 11, lengthMeters: 5.8, baseDps: 620 },
  { id: 'p9', name: '抢首破专员', title: '补刀老六', weaponTier: 2, enhanceLevel: 9, lengthMeters: 3.1, baseDps: 360 },
];

export const FUNNY_BROADCAST_TEMPLATES = {
  blowup: [
    '【惨案】铁匠[{player}]头铁硬冲+{level}，【{weapon}】当场炸成铁沫子，大家快去围观！',
    '【工伤快报】铁匠[{player}]没贴防爆符强怼+{level}，【{weapon}】当场啪叽碎成两截，获得1层铁匠怨念！',
    '【全服笑柄】铁匠[{player}]在+{level}门槛上倔强冲星失败，【{weapon}】炸出五彩烟花，贴符保平安啊兄弟！',
  ],
  enhanceWin: [
    '【神铸金榜】欧皇[{player}]一锤定音！将【{weapon}】淬火强化至 +{level}，全服铁砧都在共鸣！',
    '【大喇叭】大佬[{player}]逆天改命成功冲上 +{level}！【{weapon}】爆发出耀眼金光！',
  ],
  firstBreak: [
    '【欧皇夺首破】铁匠[{player}]精准偷下最后一击，成功夺得【{boss}】首破，掉落限定【偷鸡神锤】碎片！',
  ],
};
