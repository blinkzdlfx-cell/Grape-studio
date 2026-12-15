import React from 'react';
import { Scissors, Copy, Trash2, VolumeX, Volume2, SlidersHorizontal, ArrowUpDown } from 'lucide-react';
import type { Clip, MidiNote, MixerEffectSlot, Project, SelectionTarget, Track } from '../types/daw';
import { TRACK_COLORS } from '../data/starterProject';
import { midiPitchToLabel } from '../state/dawLogic';

interface InspectorPanelProps {
  project: Project;
  selection: SelectionTarget;
  playheadBeat: number;
  onUpdateTrack: (trackId: string, patch: Partial<Track>) => void;
  onUpdateClip: (clipId: string, patch: Partial<Clip>) => void;
  onSplitClip: (clipId: string, beat: number) => void;
  onDuplicateClip: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
  onUpdateNote: (clipId: string, noteId: string, patch: Partial<MidiNote>) => void;
  onDeleteNote: (clipId: string, noteId: string) => void;
  onToggleEffectBypass: (trackId: string | 'master', slotId: string) => void;
  onUpdateEffectMix: (trackId: string | 'master', slotId: string, mix: number) => void;
  onRemoveEffect: (trackId: string | 'master', slotId: string) => void;
  onOpenPianoRoll: () => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  project,
  selection,
  playheadBeat,
  onUpdateTrack,
  onUpdateClip,
  onSplitClip,
  onDuplicateClip,
  onDeleteClip,
  onUpdateNote,
  onDeleteNote,
  onToggleEffectBypass,
  onUpdateEffectMix,
  onRemoveEffect,
  onOpenPianoRoll,
}) => {
  const selectedClip =
    selection.kind === 'clip' || selection.kind === 'note'
      ? project.clips.find((c) => c.id === selection.clipId)
      : undefined;

  const selectedTrack =
    selection.kind === 'track'
      ? project.tracks.find((t) => t.id === selection.trackId)
      : selectedClip
        ? project.tracks.find((t) => t.id === selectedClip.trackId)
        : undefined;

  const selectedNote =
    selection.kind === 'note' && selectedClip
      ? selectedClip.notes.find((n) => n.id === selection.noteId)
      : undefined;

  const selectedEffect: { trackId: string | 'master'; slot: MixerEffectSlot } | undefined = (() => {
    if (selection.kind !== 'effect') return undefined;
    if (selection.trackId === 'master') {
      const slot = project.masterInserts.find((s) => s.id === selection.slotId);
      return slot ? { trackId: 'master', slot } : undefined;
    }
    const trk = project.tracks.find((t) => t.id === selection.trackId);
    const slot = trk?.inserts.find((s) => s.id === selection.slotId);
    return slot ? { trackId: selection.trackId, slot } : undefined;
  })();

  return (
    <aside
      aria-label="Contextual Inspector"
      className="h-full flex flex-col bg-[#13131A] border-l border-[#242430] min-w-0"
    >
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-[#22222E]">
        <h2 className="font-display text-xs font-semibold tracking-wide text-[#E6E6F0]">
          Inspector
        </h2>
        <span className="text-[11px] text-[#7E7E96] capitalize">
          {selection.kind === 'none' ? 'Project' : selection.kind}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-5 text-xs">
        {selectedNote && selectedClip && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[#F0F0F6]">MIDI Note</h3>
              <span className="font-mono-tabular text-violet-300 font-semibold">
                {midiPitchToLabel(selectedNote.pitch)} ({selectedNote.pitch})
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-[#8A8AA2]">Pitch (0–127)</span>
                <input
                  type="number"
                  min={0}
                  max={127}
                  value={selectedNote.pitch}
                  onChange={(e) =>
                    onUpdateNote(selectedClip.id, selectedNote.id, {
                      pitch: Math.max(0, Math.min(127, Number(e.target.value) || 60)),
                    })
                  }
                  className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 font-mono-tabular text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-[#8A8AA2]">Velocity (1–127)</span>
                <input
                  type="number"
                  min={1}
                  max={127}
                  value={selectedNote.velocity}
                  onChange={(e) =>
                    onUpdateNote(selectedClip.id, selectedNote.id, {
                      velocity: Math.max(1, Math.min(127, Number(e.target.value) || 100)),
                    })
                  }
                  className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 font-mono-tabular text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-[#8A8AA2]">Start (Beats)</span>
                <input
                  type="number"
                  step={0.25}
                  min={0}
                  value={selectedNote.startBeat}
                  onChange={(e) =>
                    onUpdateNote(selectedClip.id, selectedNote.id, {
                      startBeat: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 font-mono-tabular text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-[#8A8AA2]">Length (Beats)</span>
                <input
                  type="number"
                  step={0.25}
                  min={0.125}
                  value={selectedNote.durationBeats}
                  onChange={(e) =>
                    onUpdateNote(selectedClip.id, selectedNote.id, {
                      durationBeats: Math.max(0.125, Number(e.target.value) || 0.5),
                    })
                  }
                  className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 font-mono-tabular text-white"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => onDeleteNote(selectedClip.id, selectedNote.id)}
              className="w-full py-1.5 px-3 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Note</span>
            </button>
          </section>
        )}

        {selectedClip && (
          <section className="space-y-3 pt-1 border-t border-[#20202C] first:border-t-0 first:pt-0">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[#F0F0F6]">Clip Properties</h3>
              <span className="text-[11px] text-[#82829A] capitalize">{selectedClip.type}</span>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-[#8A8AA2]">Clip Name</span>
              <input
                type="text"
                aria-label="Selected clip name"
                value={selectedClip.name}
                onChange={(e) => onUpdateClip(selectedClip.id, { name: e.target.value })}
                className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-violet-500"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-[#8A8AA2]">Start Beat</span>
                <input
                  type="number"
                  step={0.5}
                  min={0}
                  value={selectedClip.startBeat}
                  onChange={(e) =>
                    onUpdateClip(selectedClip.id, {
                      startBeat: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 font-mono-tabular text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-[#8A8AA2]">Length (Beats)</span>
                <input
                  type="number"
                  step={0.5}
                  min={0.5}
                  value={selectedClip.durationBeats}
                  onChange={(e) =>
                    onUpdateClip(selectedClip.id, {
                      durationBeats: Math.max(0.5, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 font-mono-tabular text-white"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#8A8AA2]">Clip Gain</span>
                <span className="font-mono-tabular text-[#D4D4E4]">
                  {selectedClip.gainDb > 0 ? `+${selectedClip.gainDb}` : selectedClip.gainDb} dB
                </span>
              </div>
              <input
                type="range"
                min={-24}
                max={12}
                step={0.5}
                value={selectedClip.gainDb}
                onChange={(e) => onUpdateClip(selectedClip.id, { gainDb: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </label>

            {selectedClip.type === 'audio' && (
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#8A8AA2]">Fade In (b)</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    max={4}
                    value={selectedClip.fadeInBeats}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        fadeInBeats: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 font-mono-tabular text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#8A8AA2]">Fade Out (b)</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    max={4}
                    value={selectedClip.fadeOutBeats}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        fadeOutBeats: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 font-mono-tabular text-white"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const splitAt =
                    playheadBeat > selectedClip.startBeat &&
                    playheadBeat < selectedClip.startBeat + selectedClip.durationBeats
                      ? playheadBeat
                      : selectedClip.startBeat + selectedClip.durationBeats / 2;
                  onSplitClip(selectedClip.id, splitAt);
                }}
                className="py-1.5 px-2 rounded bg-[#1D1D28] hover:bg-[#272736] text-[#E4E4EE] flex items-center justify-center gap-1"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Split</span>
              </button>
              <button
                type="button"
                onClick={() => onDuplicateClip(selectedClip.id)}
                className="py-1.5 px-2 rounded bg-[#1D1D28] hover:bg-[#272736] text-[#E4E4EE] flex items-center justify-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateClip(selectedClip.id, { muted: !selectedClip.muted })}
                className="py-1.5 px-2 rounded bg-[#1D1D28] hover:bg-[#272736] text-[#E4E4EE] flex items-center justify-center gap-1"
              >
                {selectedClip.muted ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{selectedClip.muted ? 'Unmute' : 'Mute'}</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteClip(selectedClip.id)}
                className="py-1.5 px-2 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 flex items-center justify-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>

            {selectedClip.type === 'midi' && (
              <button
                type="button"
                onClick={onOpenPianoRoll}
                className="w-full py-1.5 px-3 rounded bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-violet-200 font-medium"
              >
                Edit {selectedClip.notes.length} Notes in Piano Roll
              </button>
            )}
          </section>
        )}

        {selectedEffect && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[#F0F0F6] flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-violet-400" />
                <span>{selectedEffect.slot.name}</span>
              </h3>
              <span className="text-[11px] text-[#8A8AA2] capitalize">
                {selectedEffect.slot.category}
              </span>
            </div>

            <div className="p-2.5 rounded bg-[#0E0E12] border border-[#242430] text-[11px] text-[#9898B0]">
              {selectedEffect.slot.implementationStatus === 'native-future'
                ? 'Architecture placeholder for Milestone 7 Vocal DSP engine.'
                : 'Parameter state persists in project JSON; real-time audio node routing arrives in Milestone 2.'}
            </div>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#8A8AA2]">Wet / Dry Mix</span>
                <span className="font-mono-tabular text-white">{selectedEffect.slot.mix}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={selectedEffect.slot.mix}
                onChange={(e) =>
                  onUpdateEffectMix(selectedEffect.trackId, selectedEffect.slot.id, Number(e.target.value))
                }
                className="w-full accent-violet-500"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onToggleEffectBypass(selectedEffect.trackId, selectedEffect.slot.id)}
                className={`py-1.5 px-2 rounded border text-xs font-medium ${
                  selectedEffect.slot.bypassed
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-200'
                    : 'bg-[#1D1D28] border-[#2C2C3C] text-white'
                }`}
              >
                {selectedEffect.slot.bypassed ? 'Bypassed' : 'Active'}
              </button>
              <button
                type="button"
                onClick={() => onRemoveEffect(selectedEffect.trackId, selectedEffect.slot.id)}
                className="py-1.5 px-2 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-300"
              >
                Remove Slot
              </button>
            </div>
          </section>
        )}

        {selectedTrack && (
          <section className="space-y-3 pt-2 border-t border-[#20202C] first:border-t-0 first:pt-0">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[#F0F0F6]">Track Channel</h3>
              <span className="text-[11px] text-[#82829A] capitalize">{selectedTrack.type}</span>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-[#8A8AA2]">Track Name</span>
              <input
                type="text"
                aria-label="Selected track name"
                value={selectedTrack.name}
                onChange={(e) => onUpdateTrack(selectedTrack.id, { name: e.target.value })}
                className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-violet-500"
              />
            </label>

            <div>
              <span className="block text-[11px] text-[#8A8AA2] mb-1.5">Track Color</span>
              <div className="flex items-center gap-1.5">
                {TRACK_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Set track color ${color}`}
                    onClick={() => onUpdateTrack(selectedTrack.id, { color })}
                    style={{ backgroundColor: color }}
                    className={`w-5 h-5 rounded-full transition-transform ${
                      selectedTrack.color === color ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#8A8AA2]">Volume</span>
                <span className="font-mono-tabular text-white">
                  {selectedTrack.volumeDb.toFixed(1)} dB
                </span>
              </div>
              <input
                type="range"
                min={-60}
                max={6}
                step={0.5}
                value={selectedTrack.volumeDb}
                onChange={(e) =>
                  onUpdateTrack(selectedTrack.id, { volumeDb: Number(e.target.value) })
                }
                className="w-full accent-violet-500"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#8A8AA2]">Pan</span>
                <span className="font-mono-tabular text-white">
                  {selectedTrack.pan === 0
                    ? 'Center'
                    : selectedTrack.pan < 0
                      ? `${Math.abs(selectedTrack.pan)}L`
                      : `${selectedTrack.pan}R`}
                </span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                step={1}
                value={selectedTrack.pan}
                onChange={(e) => onUpdateTrack(selectedTrack.id, { pan: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </label>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] text-[#8A8AA2]">
                <span className="flex items-center gap-1">
                  <ArrowUpDown className="w-3 h-3" />
                  Routing
                </span>
                <span className="text-[#D4D4E4]">{selectedTrack.outputBus}</span>
              </div>
              <div className="text-[11px] text-[#7E7E96]">
                Input: {selectedTrack.inputSource} · Inserts: {selectedTrack.inserts.length}
              </div>
            </div>
          </section>
        )}

        {selection.kind === 'none' && (
          <div className="space-y-3">
            <h3 className="font-semibold text-[#F0F0F6]">Session Overview</h3>
            <p className="text-xs text-[#9494AC] leading-relaxed">
              Select a track, arrangement clip, MIDI note, or mixer insert to inspect and edit its parameters here.
            </p>
            <div className="space-y-1.5 pt-2 border-t border-[#20202C] text-[11px] text-[#A2A2B8]">
              <div>Tracks · {project.tracks.length}</div>
              <div>Clips · {project.clips.length}</div>
              <div>Patterns · {project.patterns.length}</div>
              <div>Tempo · {project.tempo} BPM ({project.timeSignature.numerator}/{project.timeSignature.denominator})</div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
