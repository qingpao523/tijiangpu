import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Crown,
  Download,
  Megaphone,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Upload,
  User,
  X,
  Zap,
} from 'lucide-react';
import { formatBigNumber } from '../game/bigNumber';
import { BossSettlementSummary, BroadcastMessage } from '../game/engine';

interface PauseModalProps {
  playerName: string;
  onUpdatePlayerName: (name: string) => void;
  onExportSaveCode: () => string;
  onImportSaveCode: (code: string) => { ok: boolean; message: string };
  onResume: () => void;
  onReturnTitle: () => void;
  onResetSave: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  playerName,
  onUpdatePlayerName,
  onExportSaveCode,
  onImportSaveCode,
  onResume,
  onReturnTitle,
  onResetSave,
}) => {
  const [nameInput, setNameInput] = useState(playerName);
  const [nameSaved, setNameSaved] = useState(false);
  const [codeValue, setCodeValue] = useState('');
  const [codeStatus, setCodeStatus] = useState<string | null>(null);

  const handleSaveName = () => {
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    onUpdatePlayerName(cleaned.slice(0, 12));
    setNameSaved(true);
    window.setTimeout(() => setNameSaved(false), 1800);
  };

  const handleExport = () => {
    const code = onExportSaveCode();
    setCodeValue(code);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
      setCodeStatus('已生成并复制存档码，请妥善保存！');
    } else {
      setCodeStatus('存档码已生成，请全选复制保存！');
    }
  };

  const handleImport = () => {
    if (!codeValue.trim()) {
      setCodeStatus('请先粘贴以 OH40M_ 开头的存档码');
      return;
    }
    const res = onImportSaveCode(codeValue);
    setCodeStatus(res.message);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="游戏已暂停"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="forge-panel w-full max-w-md max-h-[90vh] overflow-y-auto rounded-lg p-5 flex flex-col gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#F5EFE6]">打铁工坊已暂停</h2>
          <p className="text-xs text-stone-400 mt-1">所有进度已实时自动保存至本地存档</p>
        </div>

        {/* Custom Blacksmith Nickname */}
        <div className="bg-[#151210] border border-[#342C26] rounded-md p-3 flex flex-col gap-2">
          <label htmlFor="blacksmith-name-input" className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>自定义铁匠昵称（实时同步伤害榜、雕像与大喇叭）</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              id="blacksmith-name-input"
              data-testid="nickname-input"
              type="text"
              maxLength={12}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-[#1E1915] border border-[#453B32] text-sm font-bold text-[#F5EFE6] focus:outline-none focus:border-amber-400"
              placeholder="输入你的铁匠名号"
            />
            <button
              type="button"
              onClick={handleSaveName}
              className="forge-btn px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-[#141210] text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer"
            >
              {nameSaved ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : null}
              <span>{nameSaved ? '已改名' : '保存昵称'}</span>
            </button>
          </div>
        </div>

        {/* Local Save Code Export / Import */}
        <div className="bg-[#151210] border border-[#342C26] rounded-md p-3 flex flex-col gap-2">
          <div className="text-xs font-bold text-stone-300">
            本地存档码备份与迁移（离线跨设备导入）
          </div>
          <textarea
            data-testid="save-code-textarea"
            rows={2}
            value={codeValue}
            onChange={(e) => setCodeValue(e.target.value)}
            placeholder="点击「导出存档码」生成备份，或粘贴 OH40M_ 存档码导入"
            className="w-full px-2.5 py-1.5 rounded bg-[#1E1915] border border-[#453B32] text-[11px] font-num text-stone-200 focus:outline-none focus:border-amber-400 resize-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="export-save-btn"
              onClick={handleExport}
              className="py-1.5 rounded bg-[#28221D] hover:bg-[#342C25] border border-[#463B32] text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>导出并复制存档码</span>
            </button>
            <button
              type="button"
              data-testid="import-save-btn"
              onClick={handleImport}
              className="py-1.5 rounded bg-[#1D252E] hover:bg-[#25303C] border border-sky-400/40 text-sky-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>导入存档码</span>
            </button>
          </div>
          {codeStatus && (
            <div role="status" className="text-[11px] font-semibold text-amber-200">
              {codeStatus}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="forge-btn w-full py-3 rounded-md bg-amber-500 hover:bg-amber-400 text-[#141210] font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>继续锻造 (P / Esc)</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReturnTitle}
              className="forge-btn py-2.5 rounded-md bg-[#2A241E] hover:bg-[#362E26] text-stone-200 font-bold text-xs cursor-pointer"
            >
              返回主标题
            </button>

            <button
              type="button"
              onClick={onResetSave}
              className="forge-btn py-2.5 rounded-md bg-[#221A18] hover:bg-[#312320] text-rose-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>清空存档重开</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface BossSettlementModalProps {
  summary: BossSettlementSummary;
  claimedTriple: boolean;
  onClaimTripleLoot: () => void;
  onFightAgain: () => void;
  onBackToForge: () => void;
}

export const BossSettlementModal: React.FC<BossSettlementModalProps> = ({
  summary,
  claimedTriple,
  onClaimTripleLoot,
  onFightAgain,
  onBackToForge,
}) => {
  const mult = claimedTriple ? 3 : 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="世界Boss战利品结算"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="forge-panel w-full max-w-md rounded-lg p-6 flex flex-col gap-4 border-amber-400">
        {/* Title Banner */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-amber-300">
              {summary.gotFirstBreak ? '欧皇夺首破 · 全服金榜播报!' : '世界 Boss 击溃结算'}
            </div>
            <h2 className="text-2xl font-black text-[#F5EFE6] mt-0.5">{summary.bossName}</h2>
          </div>
          <Trophy className="w-9 h-9 text-amber-400 shrink-0" aria-hidden="true" />
        </div>

        {/* 3 Mastery Stat Tiles */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-[#151210] border border-[#342C26] rounded p-2.5 text-center">
            <div className="text-[11px] text-stone-400">伤害排名</div>
            <div className="font-display text-2xl font-extrabold text-amber-400 font-num mt-0.5">
              第 {summary.playerRank} 名
            </div>
          </div>
          <div className="bg-[#151210] border border-[#342C26] rounded p-2.5 text-center">
            <div className="text-[11px] text-stone-400">总输出伤害</div>
            <div className="font-num text-lg font-black text-[#F5EFE6] mt-1">
              {formatBigNumber(summary.playerTotalDamage)}
            </div>
          </div>
          <div className="bg-[#151210] border border-[#342C26] rounded p-2.5 text-center">
            <div className="text-[11px] text-stone-400">首破归属</div>
            <div className="text-sm font-black text-amber-300 mt-1.5">
              {summary.gotFirstBreak ? '本尊夺得!' : '已被队友抢先'}
            </div>
          </div>
        </div>

        {/* 3 Reward Pools Summary */}
        <div className="bg-[#151210] border border-[#342C26] rounded-md p-3 flex flex-col gap-2 text-xs">
          <div className="flex items-center justify-between text-stone-300">
            <span className="flex items-center gap-1.5 font-bold">
              <Crown className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              DPS 霸榜奖 (前3名)
            </span>
            <span className={summary.gotTop3Award ? 'text-amber-300 font-bold' : 'text-stone-500'}>
              {summary.becameNewStatueHolder
                ? '已登顶立黄金雕像!'
                : summary.gotTop3Award
                  ? '神铸宝箱已入账'
                  : '再接再厉'}
            </span>
          </div>
          <div className="flex items-center justify-between text-stone-300">
            <span className="flex items-center gap-1.5 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              欧皇抢首破 (最后一击)
            </span>
            <span className={summary.gotFirstBreak ? 'text-sky-300 font-bold' : 'text-stone-500'}>
              {summary.gotFirstBreak ? `偷鸡神锤碎片 +${summary.stealthHammerShardsEarned}` : '未命中尾刀'}
            </span>
          </div>
          <div className="flex items-center justify-between text-stone-300">
            <span className="flex items-center gap-1.5 font-bold">
              <Award className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              打铁劳模奖 (伤害达标)
            </span>
            <span className={summary.gotLaborAward ? 'text-emerald-300 font-bold' : 'text-stone-500'}>
              {summary.gotLaborAward ? '达标保底已发放' : '基础参与奖'}
            </span>
          </div>
        </div>

        {/* Loot Totals */}
        <div className="bg-[#241E19] border border-[#3E352D] rounded-md p-3 flex flex-col gap-2">
          {summary.carnivalDoubled && (
            <div className="text-xs font-black text-sky-300 border-b border-[#3E352D] pb-1.5">
              百吨王狂欢 ×2 爆率已生效 · 所有战利品翻倍入账!
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 text-xs font-num font-bold text-[#F5EFE6]">
            <span>金币 +{formatBigNumber(summary.goldEarned * mult)}</span>
            <span>铁矿 +{formatBigNumber(summary.ironEarned * mult)}</span>
            <span className="text-sky-300">回火石 +{summary.temperStonesEarned * mult}</span>
            <span className="text-amber-300">强化石 +{summary.enhanceStonesEarned * mult}</span>
          </div>
        </div>

        {/* 3x Loot Incentive Button */}
        {!claimedTriple && (
          <button
            type="button"
            onClick={onClaimTripleLoot}
            className="forge-btn w-full py-3 rounded-md bg-amber-500 hover:bg-amber-400 text-[#141210] font-black text-sm cursor-pointer"
          >
            免费 3 倍翻倍领取战利品!
          </button>
        )}

        {/* Primary Action CTAs */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onFightAgain}
            className="forge-btn py-2.5 rounded-md bg-[#2E261F] hover:bg-[#3A3027] text-amber-200 font-black text-sm cursor-pointer"
          >
            再战一轮 Boss
          </button>
          <button
            type="button"
            onClick={onBackToForge}
            className="forge-btn py-2.5 rounded-md bg-[#1D1916] hover:bg-[#2A241E] text-stone-200 font-bold text-sm cursor-pointer"
          >
            回打铁铺强化
          </button>
        </div>
      </div>
    </div>
  );
};

interface SupplyBoostModalProps {
  title: string;
  rewardDesc: string;
  instantFree: boolean;
  onComplete: () => void;
  onCancel: () => void;
}

export const SupplyBoostModal: React.FC<SupplyBoostModalProps> = ({
  title,
  rewardDesc,
  instantFree,
  onComplete,
  onCancel,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(instantFree ? 0 : 2);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = window.setTimeout(() => setSecondsLeft((s) => s - 1), 850);
    return () => window.clearTimeout(t);
  }, [secondsLeft]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="forge-panel w-full max-w-sm rounded-lg p-5 flex flex-col gap-4 border-amber-400/70">
        <div>
          <div className="text-xs font-bold text-amber-300">
            {instantFree ? '免广告特权生效 · 立即领奖' : '工坊激励补给（完整看完发奖）'}
          </div>
          <h3 className="text-xl font-black text-[#F5EFE6] mt-1">{title}</h3>
          <p className="text-xs text-stone-300 mt-1">{rewardDesc}</p>
        </div>

        <div className="w-full h-2.5 bg-[#120F0D] rounded overflow-hidden border border-[#3A3129]">
          <div
            className="h-full bg-amber-400 transition-all duration-700"
            style={{ width: `${secondsLeft <= 0 ? 100 : secondsLeft === 1 ? 55 : 20}%` }}
          />
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={secondsLeft > 0}
            onClick={onComplete}
            className={`forge-btn flex-1 py-2.5 rounded-md font-black text-sm cursor-pointer disabled:opacity-50 ${
              secondsLeft <= 0
                ? 'bg-amber-500 hover:bg-amber-400 text-[#141210]'
                : 'bg-[#2C251F] text-stone-300'
            }`}
          >
            {secondsLeft > 0 ? `补给发放中 (${secondsLeft}s)...` : '确认领取奖励'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2.5 rounded-md bg-[#1B1714] border border-[#383029] text-stone-400 text-xs font-bold cursor-pointer"
          >
            取消
          </button>
        </div>
      </div>
    </div>
  );
};

interface BroadcastHistoryModalProps {
  history: BroadcastMessage[];
  onClose: () => void;
}

export const BroadcastHistoryModal: React.FC<BroadcastHistoryModalProps> = ({
  history,
  onClose,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label="全服大喇叭历史播报"
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
  >
    <div className="forge-panel w-full max-w-md max-h-[82vh] rounded-lg p-5 flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-2 border-b border-[#342C26] pb-2.5">
        <div className="flex items-center gap-2 text-base font-black text-amber-300">
          <Megaphone className="w-4 h-4" aria-hidden="true" />
          <span>全服大喇叭播报记录（吃瓜围观）</span>
        </div>
        <button
          type="button"
          aria-label="关闭播报记录"
          onClick={onClose}
          className="p-1.5 rounded bg-[#26201B] hover:bg-[#352C25] text-stone-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-0.5">
        {history.length === 0 ? (
          <div className="text-xs text-stone-500 py-6 text-center">暂无全服播报记录</div>
        ) : (
          history.map((item) => {
            const timeStr = new Date(item.timestamp).toLocaleTimeString('zh-CN', {
              hour12: false,
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
            return (
              <div
                key={item.id}
                className={`p-2.5 rounded border text-xs leading-relaxed ${
                  item.kind === 'gold'
                    ? 'bg-amber-500/10 border-amber-400/40 text-amber-100'
                    : item.kind === 'silver'
                      ? 'bg-slate-400/10 border-slate-400/35 text-slate-200'
                      : 'bg-sky-500/10 border-sky-400/40 text-sky-100'
                }`}
              >
                <div className="font-num text-[10px] opacity-70 mb-0.5">{timeStr}</div>
                <div className="font-semibold">{item.text}</div>
              </div>
            );
          })
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="forge-btn w-full py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#141210] font-black text-sm cursor-pointer"
      >
        我知道了，回去打铁
      </button>
    </div>
  </div>
);

interface FusionBuyoutModalProps {
  partyCoins: number;
  onBuyPermanent: () => void;
  onClose: () => void;
}

export const FusionBuyoutModal: React.FC<FusionBuyoutModalProps> = ({
  partyCoins,
  onBuyPermanent,
  onClose,
}) => {
  const canAfford = partyCoins >= 600;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="聚变十连敲光效大锤永久买断"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="forge-panel w-full max-w-sm rounded-lg p-5 flex flex-col gap-4 border-sky-400">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-sky-300 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>3 分钟体验已结束 · 限时顺手买断</span>
            </div>
            <h3 className="text-xl font-black text-[#F5EFE6] mt-1">
              聚变十连敲光效大锤
            </h3>
          </div>
          <Download className="w-6 h-6 text-sky-400 shrink-0" aria-hidden="true" />
        </div>

        <p className="text-xs text-stone-300 leading-relaxed">
          永久保留炫彩聚变大锤：每次敲铁双倍长度拉伸 + 自动连敲 + Boss 战 1.6 倍挥砍攻速！
        </p>

        <div className="text-xs font-num text-stone-400">
          当前派对币余额：<span className="text-amber-300 font-bold">{formatBigNumber(partyCoins)}</span>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={!canAfford}
            onClick={onBuyPermanent}
            className={`forge-btn w-full py-2.5 rounded-md font-black text-sm cursor-pointer disabled:opacity-50 ${
              canAfford
                ? 'bg-amber-500 hover:bg-amber-400 text-[#141210]'
                : 'bg-[#28221D] text-stone-400'
            }`}
          >
            {canAfford ? '600 派对币永久买断' : '派对币不足（需 600）'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 rounded-md bg-[#1B1714] border border-[#383029] text-stone-400 text-xs font-bold cursor-pointer"
          >
            先继续手敲，稍后再说
          </button>
        </div>
      </div>
    </div>
  );
};
