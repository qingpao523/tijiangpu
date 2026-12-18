import React from 'react';
import { History, Megaphone } from 'lucide-react';
import { BroadcastMessage } from '../game/engine';

interface BroadcastTickerProps {
  message: BroadcastMessage | null;
  historyCount: number;
  onOpenHistory: () => void;
}

export const BroadcastTicker: React.FC<BroadcastTickerProps> = ({
  message,
  historyCount,
  onOpenHistory,
}) => {
  if (!message) return null;

  const isGold = message.kind === 'gold';
  const isSilver = message.kind === 'silver';

  return (
    <button
      type="button"
      data-testid="broadcast-ticker-btn"
      onClick={onOpenHistory}
      aria-label="查看全服大喇叭历史播报"
      className={`w-full px-3 py-1.5 border-b-2 border-[#0D0B09] flex items-center justify-between gap-2 text-xs md:text-sm font-bold cursor-pointer transition-colors ${
        isGold
          ? 'bg-amber-500/20 hover:bg-amber-500/25 text-amber-200'
          : isSilver
            ? 'bg-slate-400/15 hover:bg-slate-400/20 text-slate-200'
            : 'bg-sky-500/15 hover:bg-sky-500/20 text-sky-200'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1 justify-center">
        <Megaphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{message.text}</span>
      </div>
      <span className="shrink-0 flex items-center gap-1 text-[11px] opacity-80 font-num whitespace-nowrap">
        <History className="w-3.5 h-3.5" aria-hidden="true" />
        <span>记录({historyCount})</span>
      </span>
    </button>
  );
};
