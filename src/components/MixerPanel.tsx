import React, { useState } from 'react';
import { Plus, Power, Trash2, GitBranch, ListOrdered } from 'lucide-react';
import type { MixerEffectSlot, Project, SelectionTarget, Track } from '../types/daw';

interface MixerPanelProps {
  project: Project;
  selection: SelectionTarget;
  viewMode: 'chain' | 'routing';
  onSetViewMode: (mode: 'chain' | 'routing') => void;
  onSelect: (target: SelectionTarget) => void;
  onUpdateTrack: (trackId: string, patch: Partial<Track>) => void;
  onSetMasterVolume: (volumeDb: number) => void;
  onAddEffectSlot: (
    targetTrackId: string | 'master',
    pluginId: string,
    name: string,
    category: MixerEffectSlot['category']
  ) => void;
  onToggleEffectBypass: (targetTrackId: string | 'master', slotId: string) => void;
  onRemoveEffectSlot: (targetTrackId: string | 'master', slotId: string) => void;
}

const QUICK_EFFECTS: {
  pluginId: string;
  name: string;
  category: MixerEffectSlot['category'];
}[] = [
  { pluginId: 'grape-parametric-eq', name: 'Grape EQ', category: 'eq' },
  { pluginId: 'grape-compressor', name: 'Punch Compressor', category: 'dynamics' },
  { pluginId: 'grape-saturation', name: 'Warm Tape Drive', category: 'dynamics' },
  { pluginId: 'grape-chorus', name: 'Stereo Chorus', category: 'modulation' },
  { pluginId: 'grape-delay', name: 'Sync Delay', category: 'space' },
  { pluginId: 'grape-reverb', name: 'Vocal Space Hall', category: 'space' },
];

export const MixerPanel: React.FC<MixerPanelProps> = ({
  project,
  selection,
  viewMode,
  onSetViewMode,
  onSelect,
  onUpdateTrack,
  onSetMasterVolume,
  onAddEffectSlot,
  onToggleEffectBypass,
  onRemoveEffectSlot,
}) => {
  const [addingForTrack, setAddingForTrack] = useState<string | 'master' | null>(null);

  const renderChannelStrip = (
    id: string | 'master',
    name: string,
    color: string,
    volumeDb: number,
    pan: number,
    muted: boolean,
    solo: boolean,
    inserts: MixerEffectSlot[],
    outputLabel: string,
    isMaster = false
  ) => {
    const isTrackSelected = selection.kind === 'track' && selection.trackId === id;

    return (
      <div
        key={id}
        className={`w-44 shrink-0 flex flex-col bg-[#14141C] border rounded-lg overflow-hidden ${
          isTrackSelected ? 'border-violet-500' : 'border-[#252532]'
        }`}
      >
        {/* Strip Header */}
        <div
          style={{ borderTopColor: color, borderTopWidth: 3 }}
          className="px-2.5 py-2 border-b border-[#20202C] flex items-center justify-between gap-1 bg-[#181822]"
        >
          <button
            type="button"
            onClick={() => !isMaster && onSelect({ kind: 'track', trackId: id })}
            className="text-left text-xs font-semibold text-[#F0F0F6] truncate hover:text-violet-300"
          >
            {name}
          </button>
          <span className="text-[10px] text-[#7D7D94] shrink-0">{outputLabel}</span>
        </div>

        {/* Insert Slots */}
        <div className="p-2 border-b border-[#20202C] space-y-1 min-h-[96px]">
          <div className="flex items-center justify-between text-[10px] text-[#7E7E96] mb-1">
            <span>Inserts ({inserts.length})</span>
            <button
              type="button"
              aria-label={`Add effect to ${name}`}
              onClick={() => setAddingForTrack(addingForTrack === id ? null : id)}
              className="px-1.5 py-0.5 rounded bg-[#21212E] hover:bg-violet-600 text-[#D8D8E8] hover:text-white flex items-center gap-0.5"
            >
              <Plus className="w-2.5 h-2.5" />
              <span>FX</span>
            </button>
          </div>

          {addingForTrack === id && (
            <div className="p-1 rounded bg-[#0E0E12] border border-[#2F2F40] space-y-0.5 mb-1">
              {QUICK_EFFECTS.map((fx) => (
                <button
                  key={fx.pluginId}
                  type="button"
                  onClick={() => {
                    onAddEffectSlot(id, fx.pluginId, fx.name, fx.category);
                    setAddingForTrack(null);
                  }}
                  className="w-full text-left px-1.5 py-1 rounded text-[11px] text-[#E4E4EE] hover:bg-violet-600/25 truncate"
                >
                  + {fx.name}
                </button>
              ))}
            </div>
          )}

          {inserts.length === 0 ? (
            <div className="text-[10px] text-[#5F5F74] py-2 text-center">No insert effects</div>
          ) : (
            inserts.map((slot) => {
              const isSlotSel =
                selection.kind === 'effect' &&
                selection.trackId === id &&
                selection.slotId === slot.id;
              return (
                <div
                  key={slot.id}
                  className={`flex items-center justify-between gap-1 px-1.5 py-1 rounded text-[11px] border ${
                    isSlotSel
                      ? 'bg-violet-600/20 border-violet-500/60 text-white'
                      : 'bg-[#1B1B26] border-[#282836] text-[#DCDCEC]'
                  } ${slot.bypassed ? 'opacity-50' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect({ kind: 'effect', trackId: id, slotId: slot.id })}
                    className="truncate text-left flex-1"
                  >
                    {slot.name}
                  </button>
                  <button
                    type="button"
                    aria-label={`Bypass ${slot.name}`}
                    onClick={() => onToggleEffectBypass(id, slot.id)}
                    className={`p-0.5 rounded ${
                      slot.bypassed ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    <Power className="w-2.5 h-2.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${slot.name}`}
                    onClick={() => onRemoveEffectSlot(id, slot.id)}
                    className="p-0.5 text-[#7A7A90] hover:text-rose-400"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Pan + Fader + Idle Calibrated Meter */}
        <div className="p-2.5 flex-1 flex flex-col justify-between gap-2.5">
          {!isMaster && (
            <label className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-[#84849C]">
                <span>Pan</span>
                <span className="font-mono-tabular text-[#D4D4E4]">
                  {pan === 0 ? 'C' : pan < 0 ? `${Math.abs(pan)}L` : `${pan}R`}
                </span>
              </div>
              <input
                type="range"
                aria-label={`Pan for ${name}`}
                min={-100}
                max={100}
                value={pan}
                onChange={(e) => onUpdateTrack(id, { pan: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </label>
          )}

          {/* Fader + Idle Signal Meter Rail */}
          <div className="flex items-center gap-2.5">
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-[#84849C]">Level</span>
                <span className="font-mono-tabular text-white font-medium">
                  {volumeDb.toFixed(1)} dB
                </span>
              </div>
              <input
                type="range"
                aria-label={`Volume fader for ${name}`}
                min={-60}
                max={6}
                step={0.5}
                value={volumeDb}
                onChange={(e) =>
                  isMaster
                    ? onSetMasterVolume(Number(e.target.value))
                    : onUpdateTrack(id, { volumeDb: Number(e.target.value) })
                }
                className="w-full accent-violet-500"
              />
            </div>

            {/* Honest Calibrated Meter Rail (Idle until M2 Engine) */}
            <div
              title="Signal meter idle: real-time audio metering activates in Milestone 2"
              className="w-3 h-14 rounded bg-[#0A0A0E] border border-[#242430] flex flex-col justify-end p-0.5 shrink-0"
            >
              <div className="w-full h-0.5 bg-[#363646] rounded-full" />
            </div>
          </div>

          {/* Mute / Solo */}
          {!isMaster ? (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                aria-label={`Mixer mute ${name}`}
                aria-pressed={muted}
                onClick={() => onUpdateTrack(id, { muted: !muted })}
                className={`py-1 rounded text-[11px] font-semibold ${
                  muted ? 'bg-amber-500 text-black' : 'bg-[#1F1F2B] text-[#A2A2B8] hover:text-white'
                }`}
              >
                Mute
              </button>
              <button
                type="button"
                aria-label={`Mixer solo ${name}`}
                aria-pressed={solo}
                onClick={() => onUpdateTrack(id, { solo: !solo })}
                className={`py-1 rounded text-[11px] font-semibold ${
                  solo ? 'bg-sky-500 text-black' : 'bg-[#1F1F2B] text-[#A2A2B8] hover:text-white'
                }`}
              >
                Solo
              </button>
            </div>
          ) : (
            <div className="text-[10px] text-center text-[#7A7A92] py-1 bg-[#101016] rounded border border-[#22222E]">
              Meters Idle · M2 Audio
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-[#0E0E12] min-h-0">
      <div className="h-9 shrink-0 px-3 flex items-center justify-between bg-[#14141C] border-b border-[#242430] text-xs">
        <div className="flex items-center gap-3">
          <span className="font-display font-semibold text-[#EAEAF4]">Console Mixer</span>
          <span className="text-[11px] text-[#7D7D94] hidden sm:inline">
            Meters show idle -∞ dB until Milestone 2 browser audio DSP is connected
          </span>
        </div>

        <div className="flex items-center gap-1 bg-[#0E0E12] p-0.5 rounded border border-[#262634]">
          <button
            type="button"
            onClick={() => onSetViewMode('chain')}
            className={`px-2 py-0.5 rounded text-[11px] flex items-center gap-1 ${
              viewMode === 'chain' ? 'bg-violet-600 text-white' : 'text-[#9696AE] hover:text-white'
            }`}
          >
            <ListOrdered className="w-3 h-3" />
            <span>Simple Chain</span>
          </button>
          <button
            type="button"
            onClick={() => onSetViewMode('routing')}
            className={`px-2 py-0.5 rounded text-[11px] flex items-center gap-1 ${
              viewMode === 'routing' ? 'bg-violet-600 text-white' : 'text-[#9696AE] hover:text-white'
            }`}
          >
            <GitBranch className="w-3 h-3" />
            <span>Routing Map</span>
          </button>
        </div>
      </div>

      {viewMode === 'routing' ? (
        <div className="flex-1 overflow-auto p-4">
          <div className="max-w-4xl mx-auto space-y-3">
            <p className="text-xs text-[#9898B0]">
              Signal Routing Overview — shows track outputs flowing into Buses and Master. Interactive node patching is planned for the native routing graph.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-[#A4A4BA]">Source Channels</div>
                {project.tracks.map((t) => (
                  <div
                    key={t.id}
                    className="p-2.5 rounded-lg bg-[#15151E] border border-[#262634] flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: t.color }} />
                      <span className="truncate text-white">{t.name}</span>
                    </div>
                    <span className="font-mono-tabular text-[11px] text-[#8E8EA6]">
                      → {t.outputBus}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-[#A4A4BA]">Submix & Buses</div>
                <div className="p-3 rounded-lg bg-[#15151E] border border-[#2B2B3C] text-xs space-y-1">
                  <div className="font-medium text-violet-300">Vocal Bus</div>
                  <div className="text-[11px] text-[#84849C]">
                    Receives Lead Vocal Hook → Routes to Master
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-[#A4A4BA]">Master Stereo Out</div>
                <div className="p-3 rounded-lg bg-[#191924] border border-violet-500/40 text-xs space-y-1">
                  <div className="font-semibold text-white">Master Bus</div>
                  <div className="font-mono-tabular text-[#C8C8DA]">
                    Level: {project.masterVolumeDb.toFixed(1)} dB · {project.masterInserts.length} inserts
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto overflow-y-auto p-3 flex items-stretch gap-2.5">
          {project.tracks.map((track) =>
            renderChannelStrip(
              track.id,
              track.name,
              track.color,
              track.volumeDb,
              track.pan,
              track.muted,
              track.solo,
              track.inserts,
              track.outputBus,
              false
            )
          )}

          {renderChannelStrip(
            'master',
            'Master Out',
            '#8B5CF6',
            project.masterVolumeDb,
            0,
            false,
            false,
            project.masterInserts,
            'Stereo 1-2',
            true
          )}
        </div>
      )}
    </div>
  );
};
