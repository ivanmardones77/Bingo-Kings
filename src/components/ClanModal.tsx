import { RoyalClanEmblem } from './RoyalClanEmblem';
import { RoyalEmblem } from './RoyalEmblem';
import React, { useMemo, useState } from 'react';
import {
  X,
  Shield,
  Swords,
  Coins,
  Users,
  Crown,
  Medal,
  Clock,
  Plus,
  LogOut,
  Search,
  ScrollText,
} from 'lucide-react';
import {
  ClanEmblemId,
  ClanWarState,
  MedievalClan,
  PlayerProfile,
} from '../types/game';
import { AVATARS, CLAN_EMBLEMS, CLAN_WAR_REWARDS } from '../utils/bingoEngine';

interface ClanModalProps {
  profile: PlayerProfile;
  warState: ClanWarState;
  loading: boolean;
  onJoinClan: (clanId: string) => Promise<void>;
  onLeaveClan: () => Promise<void>;
  onCreateClan: (payload: {
    name: string;
    tag: string;
    motto: string;
    emblemId: ClanEmblemId;
  }) => Promise<boolean>;
  onDonateGold: (amount: number) => Promise<boolean>;
  onClose: () => void;
}

type ClanTab = 'my_clan' | 'war' | 'browse';

const CREATE_CLAN_COST = 250;
const DONATE_TIERS = [50, 150, 300];

function formatTimeRemaining(endsAtMs: number): string {
  const diff = Math.max(0, endsAtMs - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h ${mins}m`;
}

function formatAgo(ts: number): string {
  const mins = Math.max(1, Math.floor((Date.now() - ts) / 60000));
  if (mins < 60) return `hace ${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `hace ${hrs}h`;
  return `hace ${Math.floor(hrs / 24)}d`;
}

export function ClanModal({
  profile,
  warState,
  loading,
  onJoinClan,
  onLeaveClan,
  onCreateClan,
  onDonateGold,
  onClose,
}: ClanModalProps) {
  const myClan: MedievalClan | null = useMemo(
    () => warState.clans.find((c) => c.id === (warState.playerClanId || profile.clanId)) || null,
    [profile.clanId, warState.clans, warState.playerClanId]
  );

  const [tab, setTab] = useState<ClanTab>(() => (myClan ? 'my_clan' : 'war'));
  const [searchQuery, setSearchQuery] = useState('');
  const [busyAction, setBusyAction] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Create clan form state
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newMotto, setNewMotto] = useState('');
  const [newEmblem, setNewEmblem] = useState<ClanEmblemId>('dragon');

  const myClanRank = myClan
    ? warState.clans.findIndex((c) => c.id === myClan.id) + 1
    : null;
  const topWarPoints = Math.max(1, warState.clans[0]?.warPoints || 1);

  const filteredClans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return warState.clans;
    return warState.clans.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.tag.toLowerCase().includes(q) ||
        c.motto.toLowerCase().includes(q)
    );
  }, [searchQuery, warState.clans]);

  const handleJoin = async (clan: MedievalClan) => {
    setBusyAction(true);
    setStatusFeedback(null);
    try {
      await onJoinClan(clan.id);
      setStatusFeedback({
        type: 'ok',
        text: `¡Juramento sellado! Ahora luchas por [${clan.tag}] ${clan.name}.`,
      });
      setTab('my_clan');
    } catch {
      setStatusFeedback({ type: 'err', text: 'No se pudo unir a esta Hermandad.' });
    } finally {
      setBusyAction(false);
    }
  };

  const handleDonate = async (amount: number) => {
    if (profile.coins < amount || !myClan) return;
    setBusyAction(true);
    setStatusFeedback(null);
    const ok = await onDonateGold(amount);
    setBusyAction(false);
    if (ok) {
      const warPts = Math.round(amount * 1.5);
      setStatusFeedback({
        type: 'ok',
        text: `Donaste ${amount} oro al bastión · +${warPts} Puntos de Guerra para [${myClan.tag}]`,
      });
    } else {
      setStatusFeedback({ type: 'err', text: 'No se pudo completar la donación.' });
    }
  };

  const handleLeave = async () => {
    setBusyAction(true);
    setStatusFeedback(null);
    await onLeaveClan();
    setConfirmLeave(false);
    setBusyAction(false);
    setTab('browse');
    setStatusFeedback({ type: 'ok', text: 'Has abandonado la Hermandad.' });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profile.coins < CREATE_CLAN_COST) {
      setStatusFeedback({
        type: 'err',
        text: `Necesitas ${CREATE_CLAN_COST} de oro real para forjar una Hermandad.`,
      });
      return;
    }
    if (newName.trim().length < 3 || newTag.trim().length < 2) {
      setStatusFeedback({
        type: 'err',
        text: 'El nombre debe tener al menos 3 letras y la insignia 2–4 caracteres.',
      });
      return;
    }
    setBusyAction(true);
    setStatusFeedback(null);
    const ok = await onCreateClan({
      name: newName.trim(),
      tag: newTag.trim().toUpperCase(),
      motto: newMotto.trim() || 'Por la gloria del estandarte.',
      emblemId: newEmblem,
    });
    setBusyAction(false);
    if (ok) {
      setNewName('');
      setNewTag('');
      setNewMotto('');
      setTab('my_clan');
      setStatusFeedback({
        type: 'ok',
        text: '¡Hermandad forjada! Eres su Maestre en la Guerra Semanal.',
      });
    } else {
      setStatusFeedback({
        type: 'err',
        text: 'No se pudo fundar la Hermandad. Revisa los datos e intenta de nuevo.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clans-modal-title"
    >
      <div className="w-full max-w-3xl rounded-[26px] p-[3px] bg-gradient-to-b from-amber-300/80 via-amber-700/50 to-stone-950 shadow-[0_26px_60px_rgba(0,0,0,0.9)]">
        <div className="rounded-[23px] bg-gradient-to-b from-[#231B26] via-[#16121A] to-[#0D0A10] shadow-[inset_0_2px_4px_rgba(255,220,165,0.16)] overflow-hidden flex flex-col max-h-[88vh]">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-amber-400/20 bg-[#120E15] shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-amber-300 to-amber-600 border-b-2 border-amber-950 shadow flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-stone-950" />
              </div>
              <div>
                <h2
                  id="clans-modal-title"
                  className="font-display text-lg sm:text-xl font-black text-[#FAF3E0] drop-shadow leading-tight"
                >
                  Clanes Medievales · Hermandades
                </h2>
                <div className="text-xs text-stone-300 flex items-center gap-2 mt-0.5">
                  <span>{warState.weekLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300 font-mono-tabular font-bold">
                    Tu oro: {profile.coins.toLocaleString('es-ES')}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar clanes"
              className="p-2 rounded-xl bg-[#09070B] border border-amber-400/20 text-stone-300 hover:text-white hover:border-amber-400/60 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="px-5 py-3 bg-[#0E0B11] border-b border-amber-400/15 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 p-1 bg-[#08060A] rounded-xl border border-amber-400/15">
              {myClan && (
                <button
                  type="button"
                  onClick={() => setTab('my_clan')}
                  className={`px-3.5 py-1.5 text-xs font-display font-extrabold rounded-lg transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    tab === 'my_clan'
                      ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-stone-950 border-b-2 border-amber-900 shadow'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Mi Hermandad</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setTab('war')}
                className={`px-3.5 py-1.5 text-xs font-display font-extrabold rounded-lg transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  tab === 'war'
                    ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-stone-950 border-b-2 border-amber-900 shadow'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                <span>Guerra Semanal</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('browse')}
                className={`px-3.5 py-1.5 text-xs font-display font-extrabold rounded-lg transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  tab === 'browse'
                    ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-stone-950 border-b-2 border-amber-900 shadow'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Explorar y Forjar</span>
              </button>
            </div>

            <div className="text-xs text-stone-300 flex items-center gap-1.5 font-mono-tabular">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Cierre: {formatTimeRemaining(warState.endsAtMs)}</span>
            </div>
          </div>

          {/* Feedback Banner */}
          {statusFeedback && (
            <div
              className={`mx-5 mt-3 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-display font-bold ${
                statusFeedback.type === 'ok'
                  ? 'bg-emerald-950/65 border-emerald-400/50 text-emerald-200'
                  : 'bg-rose-950/65 border-rose-400/50 text-rose-200'
              }`}
            >
              {statusFeedback.text}
            </div>
          )}

          {/* Body */}
          <div className="overflow-y-auto p-5 space-y-5 flex-1">
            {loading && warState.clans.length === 0 ? (
              <div className="py-12 text-center text-sm text-stone-400">
                Reuniendo estandartes del reino...
              </div>
            ) : tab === 'my_clan' && myClan ? (
              <>
                {/* Brotherhood Banner */}
                {(() => {
                  const emblem = CLAN_EMBLEMS[myClan.emblemId] || CLAN_EMBLEMS.lion;
                  const levelProgress = Math.min(
                    100,
                    Math.round(((myClan.treasuryGold % 2000) / 2000) * 100)
                  );
                  return (
                    <div className="rounded-2xl bg-[#09070B] border border-amber-400/30 p-4 sm:p-5 shadow-[inset_0_4px_12px_rgba(0,0,0,0.85)]">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div
                            className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${emblem.bg} border-2 ${emblem.border} shadow-lg flex items-center justify-center text-3xl shrink-0`}
                          >
                            <RoyalClanEmblem id={emblem.id} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display text-lg sm:text-xl font-black text-[#FAF3E0] truncate">
                              [{myClan.tag}] {myClan.name}
                            </div>
                            <div className="text-xs text-stone-300 italic mt-0.5 truncate">
                              "{myClan.motto}"
                            </div>
                            <div className="text-xs text-stone-400 mt-1.5 flex flex-wrap items-center gap-2">
                              <span className="text-amber-300 font-bold">
                                Bastión Nv. {myClan.level}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">
                                {myClan.members.length}/{myClan.maxMembers} caballeros
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular text-emerald-300">
                                Puesto #{myClanRank} en Guerra
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 shrink-0">
                          <div className="rounded-xl bg-[#141018] border border-amber-400/20 px-3.5 py-2 text-right">
                            <div className="text-[11px] text-stone-400">Puntos Guerra</div>
                            <div className="font-mono-tabular font-black text-lg text-emerald-300">
                              {myClan.warPoints.toLocaleString('es-ES')}
                            </div>
                          </div>
                          <div className="rounded-xl bg-[#141018] border border-amber-400/20 px-3.5 py-2 text-right">
                            <div className="text-[11px] text-stone-400">Tesoro Común</div>
                            <div className="font-mono-tabular font-black text-lg text-amber-300">
                              {myClan.treasuryGold.toLocaleString('es-ES')}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-amber-400/15">
                        <div className="flex items-center justify-between text-xs text-stone-300 mb-1.5">
                          <span>Progreso al Bastión Nv. {myClan.level + 1}</span>
                          <span className="font-mono-tabular text-amber-300 font-bold">
                            {(myClan.treasuryGold % 2000).toLocaleString('es-ES')} / 2.000 oro
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#141018] p-0.5 border border-amber-400/15 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-300 via-amber-500 to-orange-600 transition-all duration-300"
                            style={{ width: `${levelProgress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Donate Gold to Treasury */}
                <div className="rounded-2xl bg-[#110D14] border border-amber-400/25 p-4 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <Coins className="w-4 h-4 text-amber-400" />
                      <h3 className="font-display font-extrabold text-sm text-[#FAF3E0]">
                        Donar Oro al Tesoro de Guerra
                      </h3>
                    </div>
                    <span className="text-xs text-stone-300 font-mono-tabular">
                      Cada 10 oro = +15 Puntos de Guerra
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {DONATE_TIERS.map((amt) => {
                      const canAfford = profile.coins >= amt && !busyAction;
                      const warGain = Math.round(amt * 1.5);
                      return (
                        <button
                          key={amt}
                          type="button"
                          disabled={!canAfford}
                          onClick={() => handleDonate(amt)}
                          className={`rounded-xl px-4 py-3 text-left transition-all border-b-4 flex items-center justify-between gap-2 ${
                            canAfford
                              ? 'bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 hover:from-amber-200 hover:to-orange-600 border-amber-950 text-stone-950 shadow active:translate-y-[2px] active:border-b-2'
                              : 'bg-[#09070B] border border-white/10 border-b-[#040306] text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          <div>
                            <div className="font-display font-black text-sm whitespace-nowrap">
                              Donar {amt} Oro
                            </div>
                            <div
                              className={`text-[11px] font-mono-tabular font-bold ${
                                canAfford ? 'text-stone-900' : 'text-stone-500'
                              }`}
                            >
                              +{warGain} guerra
                            </div>
                          </div>
                          <Coins className="w-5 h-5 shrink-0 opacity-85" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Members & War Log */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Roster */}
                  <div className="md:col-span-7 rounded-2xl bg-[#09070B] border border-amber-400/15 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-display font-extrabold text-sm text-[#FAF3E0] flex items-center gap-2">
                        <Crown className="w-4 h-4 text-amber-400" />
                        <span>Caballeros de la Hermandad</span>
                      </h3>
                      <span className="text-xs text-stone-400 font-mono-tabular">
                        {myClan.members.length}/{myClan.maxMembers}
                      </span>
                    </div>
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {[...myClan.members]
                        .sort((a, b) => b.weeklyWarPoints - a.weeklyWarPoints)
                        .map((m) => {
                          const av =
                            AVATARS.find((a) => a.id === m.avatarId) || AVATARS[0];
                          const isMe = m.id === profile.clientId;
                          return (
                            <div
                              key={m.id}
                              className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border ${
                                isMe
                                  ? 'bg-amber-500/15 border-amber-400/50'
                                  : 'bg-[#141018] border-white/5'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-lg bg-gradient-to-br ${av.bg} flex items-center justify-center text-sm shrink-0`}
                                >
                                  <RoyalEmblem id={av.id} />
                                </div>
                                <div className="min-w-0">
                                  <div className="font-display font-bold text-xs text-[#FAF3E0] truncate">
                                    {m.name}
                                    {isMe ? ' · Tú' : ''}
                                  </div>
                                  <div className="text-[11px] text-stone-400">
                                    {m.role} · {m.donatedGold.toLocaleString('es-ES')} oro donado
                                  </div>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="font-mono-tabular font-black text-xs text-emerald-300">
                                  {m.weeklyWarPoints.toLocaleString('es-ES')} pts
                                </div>
                                <div className="text-[10px] text-stone-400">guerra</div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Chronicle */}
                  <div className="md:col-span-5 rounded-2xl bg-[#09070B] border border-amber-400/15 p-4 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display font-extrabold text-sm text-[#FAF3E0] flex items-center gap-2 mb-3">
                        <ScrollText className="w-4 h-4 text-amber-400" />
                        <span>Crónica del Bastión</span>
                      </h3>
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                        {myClan.activities.map((act) => (
                          <div
                            key={act.id}
                            className="text-xs text-stone-300 bg-[#141018] border border-white/5 rounded-xl px-3 py-2"
                          >
                            <div className="text-[#EDE4D3]">{act.text}</div>
                            <div className="text-[10px] text-stone-400 mt-0.5 font-mono-tabular">
                              {formatAgo(act.timestamp)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 mt-3 border-t border-amber-400/15">
                      {!confirmLeave ? (
                        <button
                          type="button"
                          onClick={() => setConfirmLeave(true)}
                          className="w-full py-2 px-3 rounded-xl bg-[#141018] hover:bg-rose-950/50 border border-rose-400/25 text-xs font-display font-bold text-rose-300 flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Abandonar Hermandad</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={handleLeave}
                            className="flex-1 py-2 px-3 rounded-xl bg-rose-700 hover:bg-rose-600 text-xs font-display font-black text-white"
                          >
                            Confirmar salida
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmLeave(false)}
                            className="py-2 px-3 rounded-xl bg-[#141018] border border-white/10 text-xs font-display font-bold text-stone-300"
                          >
                            Cancelar
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : tab === 'war' ? (
              <>
                {/* Weekly Clan War Prizes */}
                <div className="rounded-2xl bg-[#09070B] border border-amber-400/25 p-4 shadow-[inset_0_4px_12px_rgba(0,0,0,0.85)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="font-display font-black text-sm text-[#FAF3E0] flex items-center gap-2">
                      <Swords className="w-4 h-4 text-amber-400" />
                      <span>Botín de la Guerra Semanal</span>
                    </h3>
                    <span className="text-xs text-stone-300">
                      Gana batallas o dona oro para impulsar a tu Hermandad
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {CLAN_WAR_REWARDS.map((tier, i) => (
                      <div
                        key={tier.rank}
                        className={`rounded-xl p-3 border ${
                          i === 0
                            ? 'bg-gradient-to-b from-amber-500/20 to-[#141018] border-amber-400/50'
                            : 'bg-[#141018] border-amber-400/15'
                        }`}
                      >
                        <div className="font-display font-extrabold text-xs text-amber-300">
                          {tier.rank}
                        </div>
                        <div className="font-mono-tabular font-black text-sm text-[#FAF3E0] mt-1">
                          +{tier.goldBonus.toLocaleString('es-ES')} oro · +{tier.trophiesBonus} 🏆
                        </div>
                        <div className="text-[11px] text-stone-400 mt-0.5">
                          +{tier.sealTokens} sellos rúnicos por miembro
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Clan War Standings */}
                <div className="space-y-2.5">
                  {warState.clans.map((clan, idx) => {
                    const rank = idx + 1;
                    const emblem = CLAN_EMBLEMS[clan.emblemId] || CLAN_EMBLEMS.lion;
                    const isMine = myClan?.id === clan.id;
                    const pct = Math.max(8, Math.round((clan.warPoints / topWarPoints) * 100));

                    return (
                      <div
                        key={clan.id}
                        className={`rounded-2xl p-3.5 border-b-4 transition-colors ${
                          isMine
                            ? 'bg-gradient-to-r from-amber-500/20 via-amber-800/15 to-[#16111B] border border-amber-400/70 border-b-amber-700'
                            : 'bg-[#120E16] border border-amber-400/15 border-b-[#07050A]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center font-mono-tabular font-black text-xs shrink-0 ${
                                rank === 1
                                  ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-stone-950'
                                  : rank === 2
                                  ? 'bg-gradient-to-b from-stone-200 to-stone-400 text-stone-950'
                                  : rank === 3
                                  ? 'bg-gradient-to-b from-orange-300 to-orange-700 text-stone-950'
                                  : 'bg-[#09070B] text-stone-400 border border-amber-400/15'
                              }`}
                            >
                              {rank <= 3 ? <Medal className="w-4 h-4" /> : `#${rank}`}
                            </div>

                            <div
                              className={`w-10 h-10 rounded-xl bg-gradient-to-br ${emblem.bg} border ${emblem.border} flex items-center justify-center text-lg shrink-0`}
                            >
                              <RoyalClanEmblem id={emblem.id} />
                            </div>

                            <div className="min-w-0">
                              <div className="font-display font-extrabold text-sm text-[#FAF3E0] truncate">
                                [{clan.tag}] {clan.name}
                                {isMine && (
                                  <span className="text-xs text-amber-300 font-bold"> · Tu Clan</span>
                                )}
                              </div>
                              <div className="text-xs text-stone-400 flex flex-wrap items-center gap-1.5">
                                <span>Nv. {clan.level}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">
                                  {clan.members.length}/{clan.maxMembers} miembros
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">
                                  {clan.treasuryGold.toLocaleString('es-ES')} oro
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 ml-auto">
                            <div className="text-right">
                              <div className="font-mono-tabular font-black text-sm text-emerald-300">
                                {clan.warPoints.toLocaleString('es-ES')} pts
                              </div>
                              <div className="text-[11px] text-stone-400 font-mono-tabular">
                                {clan.warWins} victorias
                              </div>
                            </div>

                            {!isMine ? (
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => handleJoin(clan)}
                                className="px-3.5 py-2 rounded-xl bg-gradient-to-b from-emerald-300 to-teal-600 hover:from-emerald-200 hover:to-teal-500 border-b-[3px] border-teal-950 text-stone-950 font-display font-black text-xs whitespace-nowrap shrink-0 active:translate-y-[1px]"
                              >
                                Unirse
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setTab('my_clan')}
                                className="px-3.5 py-2 rounded-xl bg-[#09070B] border border-amber-400/40 text-amber-300 font-display font-bold text-xs whitespace-nowrap shrink-0"
                              >
                                Ver Bastión
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="mt-2.5 h-1.5 rounded-full bg-[#09070B] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isMine
                                ? 'bg-gradient-to-r from-amber-300 to-orange-500'
                                : 'bg-gradient-to-r from-emerald-400 to-teal-600'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              /* Browse & Forge New Brotherhood */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left: Search & Join Existing Clans */}
                <div className="lg:col-span-7 flex flex-col gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar Hermandad por nombre o tag..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#09070B] border border-amber-400/20 text-sm text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {filteredClans.length === 0 ? (
                      <div className="rounded-2xl bg-[#09070B] border border-amber-400/15 p-6 text-center text-xs text-stone-400">
                        No se encontraron Hermandades con ese nombre.
                      </div>
                    ) : (
                      filteredClans.map((clan) => {
                        const emblem = CLAN_EMBLEMS[clan.emblemId] || CLAN_EMBLEMS.lion;
                        const isMine = myClan?.id === clan.id;
                        return (
                          <div
                            key={clan.id}
                            className="rounded-2xl bg-[#120E16] border border-amber-400/15 p-3.5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-11 h-11 rounded-xl bg-gradient-to-br ${emblem.bg} border ${emblem.border} flex items-center justify-center text-xl shrink-0`}
                              >
                                <RoyalClanEmblem id={emblem.id} />
                              </div>
                              <div className="min-w-0">
                                <div className="font-display font-extrabold text-sm text-[#FAF3E0] truncate">
                                  [{clan.tag}] {clan.name}
                                </div>
                                <div className="text-xs text-stone-400 truncate">
                                  {clan.motto}
                                </div>
                                <div className="text-[11px] text-stone-400 mt-0.5 font-mono-tabular">
                                  Nv. {clan.level} · {clan.members.length}/{clan.maxMembers} ·{' '}
                                  {clan.warPoints} pts guerra
                                </div>
                              </div>
                            </div>

                            {isMine ? (
                              <span className="text-xs font-display font-bold text-amber-300 shrink-0">
                                Unido
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => handleJoin(clan)}
                                className="px-3.5 py-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 border-b-[3px] border-amber-800 text-stone-950 font-display font-black text-xs whitespace-nowrap shrink-0"
                              >
                                Unirse
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Right: Create Clan Form */}
                <form
                  onSubmit={handleCreate}
                  className="lg:col-span-5 rounded-2xl bg-[#09070B] border border-amber-400/25 p-4 flex flex-col gap-3 shadow-[inset_0_4px_12px_rgba(0,0,0,0.85)]"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-black text-sm text-[#FAF3E0] flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-amber-400" />
                      <span>Fundar Hermandad</span>
                    </h3>
                    <span className="text-xs font-mono-tabular font-bold text-amber-300">
                      {CREATE_CLAN_COST} oro
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor="clan-name"
                      className="text-xs font-display font-bold text-stone-300 block mb-1"
                    >
                      Nombre de la Hermandad
                    </label>
                    <input
                      id="clan-name"
                      type="text"
                      maxLength={28}
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Ej. Templarios de Fuego"
                      className="w-full px-3 py-2 rounded-xl bg-[#141018] border border-amber-400/20 text-sm text-[#FAF3E0] focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="clan-tag"
                      className="text-xs font-display font-bold text-stone-300 block mb-1"
                    >
                      Insignia / Tag (2–4 letras)
                    </label>
                    <input
                      id="clan-tag"
                      type="text"
                      maxLength={4}
                      value={newTag}
                      onChange={(e) =>
                        setNewTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                      }
                      placeholder="Ej. TMF"
                      className="w-full px-3 py-2 rounded-xl bg-[#141018] border border-amber-400/20 text-sm font-mono-tabular font-black text-amber-300 uppercase focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="clan-motto"
                      className="text-xs font-display font-bold text-stone-300 block mb-1"
                    >
                      Lema de Guerra
                    </label>
                    <input
                      id="clan-motto"
                      type="text"
                      maxLength={60}
                      value={newMotto}
                      onChange={(e) => setNewMotto(e.target.value)}
                      placeholder="Honor y gloria en cada tabla"
                      className="w-full px-3 py-2 rounded-xl bg-[#141018] border border-amber-400/20 text-xs text-[#FAF3E0] focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <span className="text-xs font-display font-bold text-stone-300 block mb-1.5">
                      Blasón del Estandarte
                    </span>
                    <div className="grid grid-cols-6 gap-1.5">
                      {(Object.keys(CLAN_EMBLEMS) as ClanEmblemId[]).map((id) => {
                        const em = CLAN_EMBLEMS[id];
                        const active = newEmblem === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setNewEmblem(id)}
                            aria-label={em.label}
                            aria-pressed={active}
                            className={`py-2 rounded-xl border text-base flex items-center justify-center transition-all ${
                              active
                                ? 'bg-amber-400/25 border-amber-300 shadow'
                                : 'bg-[#141018] border-white/10 hover:border-amber-400/40'
                            }`}
                          >
                            <RoyalClanEmblem id={id} />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busyAction || profile.coins < CREATE_CLAN_COST}
                    className={`mt-1 w-full py-3 px-4 rounded-xl font-display font-black text-xs sm:text-sm border-b-4 transition-all ${
                      profile.coins >= CREATE_CLAN_COST && !busyAction
                        ? 'bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 hover:from-amber-200 hover:to-orange-600 border-amber-950 text-stone-950 active:translate-y-[2px] active:border-b-2'
                        : 'bg-[#141018] border border-white/10 border-b-[#070509] text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {profile.coins >= CREATE_CLAN_COST
                      ? `Fundar Hermandad (${CREATE_CLAN_COST} oro)`
                      : `Falta oro (${profile.coins}/${CREATE_CLAN_COST})`}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
