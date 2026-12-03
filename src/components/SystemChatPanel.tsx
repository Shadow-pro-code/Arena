import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, Users, Wifi, WifiOff, X, Zap } from 'lucide-react';
import type { AppLanguage, ChatMessage, ConnectionMode, OnlineRoomSummary } from '../types/game';
import { QUICK_CHAT_PHRASES, getRankLabel } from '../data/gameCatalog';
import { trQuickChat } from '../i18n/translations';

interface SystemChatPanelProps {
  language?: AppLanguage;
  playerName: string;
  playerRating: number;
  connected: boolean;
  connectionMode?: ConnectionMode;
  activeRoom?: OnlineRoomSummary | null;
  activeDimension?: string | null;
  worldMessages: ChatMessage[];
  roomMessages: ChatMessage[];
  dimensionMessages?: ChatMessage[];
  onSendChat: (
    channel: 'world' | 'room' | 'dimension',
    text: string,
    senderName: string,
    senderRank: string,
    isQuick?: boolean
  ) => void;
  manaCostPerSend?: number;
  currentMana?: number;
  inSafeCity?: boolean;
  onBeforeSend?: () => boolean;
  compact?: boolean;
  onClose?: () => void;
}

export const SystemChatPanel: React.FC<SystemChatPanelProps> = ({
  language = 'ar',
  playerName,
  playerRating,
  connected,
  connectionMode,
  activeRoom,
  activeDimension,
  worldMessages,
  roomMessages,
  dimensionMessages = [],
  onSendChat,
  manaCostPerSend = 0,
  currentMana,
  inSafeCity = true,
  onBeforeSend,
  compact = false,
  onClose,
}) => {
  const isEn = language === 'en';
  const [channel, setChannel] = useState<'world' | 'room' | 'dimension'>(
    activeRoom ? 'room' : activeDimension ? 'dimension' : 'world'
  );
  const [draft, setDraft] = useState('');
  const [manaWarning, setManaWarning] = useState('');
  const feedRef = useRef<HTMLDivElement | null>(null);

  const effectiveMode: ConnectionMode = connectionMode || (connected ? 'live_server' : 'static_local');
  const chatReady = connected || effectiveMode === 'p2p_peer' || effectiveMode === 'static_local';
  const effectiveManaCost = inSafeCity ? 0 : manaCostPerSend;
  const insufficientMana =
    effectiveManaCost > 0 && typeof currentMana === 'number' && currentMana < effectiveManaCost;

  const activeRoomId = activeRoom?.id ?? null;
  const prevRoomIdRef = useRef<string | null>(activeRoomId);

  useEffect(() => {
    if (activeRoomId && prevRoomIdRef.current !== activeRoomId) {
      setChannel('room');
    } else if (!activeRoomId) {
      setChannel((prev) => (prev === 'room' ? (activeDimension ? 'dimension' : 'world') : prev));
    }
    prevRoomIdRef.current = activeRoomId;
  }, [activeRoomId, activeDimension]);

  const activeList =
    channel === 'room'
      ? roomMessages
      : channel === 'dimension'
      ? dimensionMessages
      : worldMessages;

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [activeList.length, channel]);

  const senderRank = getRankLabel(playerRating, language);

  const tryCommitSend = (text: string, isQuick: boolean): boolean => {
    if (onBeforeSend && !onBeforeSend()) {
      setManaWarning(
        isEn
          ? `Insufficient Mana! Distant Whisper Crystal projection requires ${effectiveManaCost} Mana outside Safe Cities.`
          : `المانا غير كافية! بث الهمس الأثيري خارج المدن الآمنة يستهلك ${effectiveManaCost} مانا.`
      );
      return false;
    }
    setManaWarning('');
    onSendChat(channel, text, playerName, senderRank, isQuick);
    return true;
  };

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = draft.trim();
    if (!clean || !chatReady) return;
    if (channel === 'room' && !activeRoom) return;
    if (channel === 'dimension' && !activeDimension) return;
    if (tryCommitSend(clean, false)) {
      setDraft('');
    }
  };

  const handleQuick = (phrase: string) => {
    if (!chatReady) return;
    if (channel === 'room' && !activeRoom) return;
    if (channel === 'dimension' && !activeDimension) return;
    tryCommitSend(trQuickChat(language, phrase), true);
  };

  return (
    <div
      className={`system-window rounded-xl flex flex-col overflow-hidden ${
        compact ? 'm-auto w-full max-w-md max-h-full landscape-modal-card' : 'w-full'
      }`}
    >
      {/* Header */}
      <div className="px-3 sm:px-4 py-2.5 sm:py-3 border-b border-white/10 bg-[#070B16]/75 flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 shrink-0 text-[#38BDF8]" />
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-bold text-[#F8FAFC] truncate">
              {isEn ? 'Etheric Whisper Crystal' : 'بلورة الهمس الأثيرية'}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {effectiveMode === 'live_server' && connected ? (
                <span className="flex items-center gap-1 text-[#10B981]">
                  <Wifi className="w-3 h-3" /> {isEn ? 'Aether Relay Synced' : 'رابط الأثير متّصل'}
                </span>
              ) : effectiveMode === 'p2p_peer' ? (
                <span className="flex items-center gap-1 text-[#10B981]">
                  <Wifi className="w-3 h-3" />{' '}
                  {activeRoom
                    ? isEn
                      ? 'PeerJS P2P Direct Link'
                      : 'اتصال PeerJS مباشر بالغرفة'
                    : isEn
                    ? 'PeerJS P2P Ready'
                    : 'شبكة PeerJS P2P جاهزة'}
                </span>
              ) : effectiveMode === 'connecting' ? (
                <span className="flex items-center gap-1 text-[#F59E0B]">
                  <WifiOff className="w-3 h-3" /> {isEn ? 'Attuning Crystal...' : 'جارٍ ضبط البلورة...'}
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[#38BDF8]">
                  <Wifi className="w-3 h-3" />{' '}
                  {isEn ? 'Local Crystal Resonance' : 'رنين بلوري محلي نشط'}
                </span>
              )}
              <span className="text-[#475569]">·</span>
              <span
                className={`font-mono-num font-bold ${
                  effectiveManaCost === 0
                    ? 'text-[#34D399]'
                    : insufficientMana
                    ? 'text-[#F87171]'
                    : 'text-[#38BDF8]'
                }`}
              >
                {effectiveManaCost === 0
                  ? isEn
                    ? '0 Mana (Safe Sanctuary)'
                    : '0 مانا (مدينة آمنة)'
                  : isEn
                  ? `${effectiveManaCost} Mana / Whisper (Wilderness)`
                  : `${effectiveManaCost} مانا / همسة (برية أو معركة)`}
              </span>
              {activeDimension && !activeRoom && (
                <>
                  <span className="text-[#475569]">·</span>
                  <span dir="ltr" className="font-mono-num text-[#38BDF8] truncate">
                    {activeDimension}
                  </span>
                </>
              )}
              {activeRoom && (
                <>
                  <span className="text-[#475569]">·</span>
                  <span dir="ltr" className="font-mono-num text-[#E6B85C] truncate">
                    {isEn ? 'Room' : 'ميثاق'} {activeRoom.code}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Channel Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#080D18] border border-white/10">
            <button
              type="button"
              onClick={() => setChannel('world')}
              className={`min-h-[30px] px-2.5 py-1 text-[11px] font-bold rounded transition-colors cursor-pointer whitespace-nowrap ${
                channel === 'world'
                  ? 'system-btn-primary'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {isEn ? 'Continent' : 'القارة'}
            </button>
            {activeDimension && (
              <button
                type="button"
                onClick={() => setChannel('dimension')}
                title={isEn ? 'Peaceful Dimension Realm Channel' : 'قناة عالم البُعد المشترك السلمي'}
                className={`min-h-[30px] px-2.5 py-1 text-[11px] font-bold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  channel === 'dimension'
                    ? 'system-btn-primary'
                    : 'text-[#7DD3FC] hover:text-[#F1F5F9]'
                }`}
              >
                {isEn ? 'Dimension' : 'البُعد'}
              </button>
            )}
            <button
              type="button"
              disabled={!activeRoom}
              onClick={() => setChannel('room')}
              title={
                activeRoom
                  ? isEn
                    ? 'Current party whisper channel'
                    : 'قناة همس الفرقة الحالية'
                  : isEn
                  ? 'Join a party pact first to enable room whisper'
                  : 'انضم لميثاق فرقة أولاً لتفعيل همس الغرفة'
              }
              className={`min-h-[30px] px-2.5 py-1 text-[11px] font-bold rounded transition-colors flex items-center gap-1 whitespace-nowrap ${
                !activeRoom
                  ? 'opacity-40 text-[#64748B] cursor-not-allowed'
                  : channel === 'room'
                    ? 'system-btn-primary cursor-pointer'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer'
              }`}
            >
              <Users className="w-3 h-3" />
              <span>{isEn ? 'Party' : 'الفرقة'}</span>
            </button>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close Whisper Crystal' : 'إغلاق بلورة الهمس'}
              className="min-w-[36px] min-h-[36px] p-1.5 rounded-lg bg-[#141E33] hover:bg-[#1E2C4A] text-[#F1F5F9] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {manaWarning && (
        <div className="px-3 py-1.5 bg-[#2A1419] border-b border-[#EF4444]/35 text-[11px] font-bold text-[#FCA5A5] shrink-0">
          {manaWarning}
        </div>
      )}

      {/* Messages Feed */}
      <div
        ref={feedRef}
        className={`flex-1 overflow-y-auto p-3 space-y-2 bg-[#060A13]/65 ${
          compact ? 'min-h-[90px] max-h-[165px]' : 'min-h-[210px] max-h-[280px]'
        }`}
      >
        {activeList.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-6 text-xs text-[#94A3B8] gap-1.5">
            <Sparkles className="w-5 h-5" style={{ color: 'var(--sys-primary)' }} />
            <span>
              {channel === 'room'
                ? isEn
                  ? 'Party whisper crystal attuned — transmit a sigil or greeting!'
                  : 'بلورة الفرقة مضبوطة — أرسل إشارة سريعة أو همسة للرفاق!'
                : channel === 'dimension'
                ? isEn
                  ? `Dimension [${activeDimension}] crystal attuned — chat with fellow explorers!`
                  : `بلورة البُعد [${activeDimension}] متّصلة — تواصل مع المستكشفين في نفس البُعد!`
                : isEn
                ? 'Continent crystal clear — project your voice across Etheria!'
                : 'موجة القارة صافية — أرسل همستك الأثيرية عبر إيثيريا!'}
            </span>
          </div>
        ) : (
          activeList.map((msg) => {
            const isSelf = msg.senderName === playerName;
            const timeLabel = new Date(msg.timestamp).toLocaleTimeString(isEn ? 'en-US' : 'ar-EG', {
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <div
                key={msg.id}
                className={`p-2.5 rounded-lg border text-xs space-y-1 ${
                  isSelf
                    ? 'bg-[#121F38]/85 border-[var(--sys-primary)]/40'
                    : 'bg-[#0C1322]/90 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="font-display font-bold truncate"
                      style={{ color: isSelf ? 'var(--sys-accent)' : 'var(--sys-primary)' }}
                    >
                      {msg.senderName}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#080D18] border border-white/10 text-[10px] text-[#CBD5E1] shrink-0">
                      {msg.senderRank}
                    </span>
                    {msg.isQuick && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-[#10B981] shrink-0">
                        <Zap className="w-2.5 h-2.5" /> {isEn ? 'Sigil' : 'إشارة'}
                      </span>
                    )}
                  </div>
                  <span className="font-mono-num text-[10px] text-[#64748B] shrink-0">
                    {timeLabel}
                  </span>
                </div>
                <p className="text-[#F1F5F9] leading-relaxed break-words">{msg.text}</p>
              </div>
            );
          })
        )}
      </div>

      {/* Quick Phrases Strip */}
      <div className="px-3 py-1.5 border-t border-white/10 bg-[#080D18]/85 flex flex-wrap gap-1 shrink-0">
        {QUICK_CHAT_PHRASES.map((phrase) => {
          const label = trQuickChat(language, phrase);
          return (
            <button
              key={phrase}
              type="button"
              disabled={!chatReady || insufficientMana || (channel === 'room' && !activeRoom) || (channel === 'dimension' && !activeDimension)}
              onClick={() => handleQuick(phrase)}
              className="px-2 py-1 text-[10px] sm:text-[11px] font-semibold rounded-md bg-[#111A2E] hover:bg-[#192846] disabled:opacity-40 text-[#CBD5E1] hover:text-[#F8FAFC] border border-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Message Input Bar */}
      <form
        onSubmit={handleSend}
        className="p-2.5 sm:p-3 border-t border-white/10 bg-[#070B16] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={draft}
          maxLength={180}
          disabled={!chatReady || (channel === 'room' && !activeRoom) || (channel === 'dimension' && !activeDimension)}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            channel === 'room'
              ? isEn
                ? 'Transmit whisper to party crystal...'
                : 'همسة أثيرية لأعضاء الفرقة...'
              : channel === 'dimension'
              ? isEn
                ? `Whisper inside Dimension ${activeDimension || ''}...`
                : `همسة لمستكشفي البُعد ${activeDimension || ''}...`
              : isEn
              ? 'Send Etheric Whisper across Etheria...'
              : 'أرسل همسة عبر بلورة الأثير...'
          }
          className="flex-1 min-w-0 min-h-[42px] px-3 py-2 text-xs sm:text-sm bg-[#0D1526] border border-white/15 rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[var(--sys-primary)]"
        />
        <button
          type="submit"
          disabled={!chatReady || insufficientMana || !draft.trim() || (channel === 'room' && !activeRoom) || (channel === 'dimension' && !activeDimension)}
          className="min-h-[42px] px-4 py-2 text-xs font-bold system-btn-primary disabled:opacity-40 rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>
            {effectiveManaCost > 0
              ? isEn
                ? `Send (${effectiveManaCost}M)`
                : `بث (${effectiveManaCost}م)`
              : isEn
              ? 'Whisper'
              : 'همس'}
          </span>
        </button>
      </form>
    </div>
  );
};


