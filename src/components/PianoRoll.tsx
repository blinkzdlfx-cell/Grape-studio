import React, { useState, useEffect, useRef } from 'react';
import { ArrowDown, ArrowUp, Grid, Trash2, Plus } from 'lucide-react';
import type { Clip, MidiNote, Project, SelectionTarget } from '../types/daw';
import { midiPitchToLabel, snapBeat } from '../state/dawLogic';

interface PianoRollProps {
  project: Project;
  selection: SelectionTarget;
  onSelect: (target: SelectionTarget) => void;
  onAddNote: (clipId: string, note: Omit<MidiNote, 'id'>) => void;
  onUpdateNote: (clipId: string, noteId: string, patch: Partial<MidiNote>) => void;
  onDeleteNote: (clipId: string, noteId: string) => void;
  onQuantizeClip: (clipId: string) => void;
  onTransposeClip: (clipId: string, semitones: number) => void;
  onAddMidiClipToFirstTrack: () => void;
}

const MIN_PITCH = 36; // C2 (covers Log Drum Bass range)
const MAX_PITCH = 76; // E5
const PITCHES = Array.from({ length: MAX_PITCH - MIN_PITCH + 1 }, (_, i) => MAX_PITCH - i);
const ROW_H = 18;
const BEAT_W = 56;

const BLACK_KEY_OFFSETS = new Set([1, 3, 6, 8, 10]);

export const PianoRoll: React.FC<PianoRollProps> = ({
  project,
  selection,
  onSelect,
  onAddNote,
  onDeleteNote,
  onQuantizeClip,
  onTransposeClip,
  onAddMidiClipToFirstTrack,
}) => {
  const [noteLengthBeats, setNoteLengthBeats] = useState(0.5);
  const [scaleHighlight, setScaleHighlight] = useState<'none' | 'f-minor' | 'c-major'>('f-minor');

  const midiClips = project.clips.filter((c) => c.type === 'midi');
  const activeClip: Clip | undefined = (() => {
    if (selection.kind === 'clip' || selection.kind === 'note') {
      const found = midiClips.find((c) => c.id === selection.clipId);
      if (found) return found;
    }
    return midiClips[0];
  })();

  const scrollGridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollGridRef.current;
    if (!el || !activeClip || activeClip.notes.length === 0) return;
    const avgPitch =
      activeClip.notes.reduce((sum, n) => sum + n.pitch, 0) / activeClip.notes.length;
    const targetRow = MAX_PITCH - avgPitch;
    const targetTop = Math.max(0, targetRow * ROW_H - el.clientHeight / 2);
    el.scrollTop = targetTop;
  }, [activeClip?.id]);

  const selectedNoteId = selection.kind === 'note' ? selection.noteId : null;

  const isPitchInScale = (pitch: number): boolean => {
    const pc = pitch % 12;
    if (scaleHighlight === 'c-major') {
      return [0, 2, 4, 5, 7, 9, 11].includes(pc);
    }
    if (scaleHighlight === 'f-minor') {
      return [5, 7, 8, 10, 0, 1, 3].includes(pc);
    }
    return true;
  };

  if (!activeClip) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center bg-[#0E0E12]">
        <p className="text-sm font-medium text-[#EAEAF4]">No MIDI clip selected</p>
        <p className="text-xs text-[#8888A0] mt-1">
          Create a MIDI clip on an instrument track to draw and edit notes in the Piano Roll.
        </p>
        <button
          type="button"
          onClick={onAddMidiClipToFirstTrack}
          className="mt-3 px-3.5 py-1.5 rounded bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create MIDI Clip</span>
        </button>
      </div>
    );
  }

  const gridBeats = Math.max(8, Math.ceil(activeClip.durationBeats));
  const gridWidth = gridBeats * BEAT_W;

  return (
    <div className="h-full flex flex-col bg-[#0E0E12] min-h-0">
      {/* Piano Roll Toolbar */}
      <div className="h-9 shrink-0 px-3 flex items-center justify-between gap-2 bg-[#14141C] border-b border-[#242430] text-xs overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <label className="flex items-center gap-1.5">
            <span className="text-[#86869E]">Clip</span>
            <select
              aria-label="Select MIDI clip for Piano Roll"
              value={activeClip.id}
              onChange={(e) => onSelect({ kind: 'clip', clipId: e.target.value })}
              className="bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 text-xs text-white focus:outline-none"
            >
              {midiClips.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#181822]">
                  {c.name} ({c.notes.length} notes)
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5">
            <span className="text-[#86869E]">Note Len</span>
            <select
              aria-label="Default note duration"
              value={noteLengthBeats}
              onChange={(e) => setNoteLengthBeats(Number(e.target.value))}
              className="bg-[#0E0E12] border border-[#2A2A38] rounded px-1.5 py-1 font-mono-tabular text-xs text-white"
            >
              <option value={2}>1/2</option>
              <option value={1}>1/4</option>
              <option value={0.5}>1/8</option>
              <option value={0.25}>1/16</option>
            </select>
          </label>

          <label className="hidden sm:flex items-center gap-1.5">
            <span className="text-[#86869E]">Scale</span>
            <select
              aria-label="Scale highlight"
              value={scaleHighlight}
              onChange={(e) => setScaleHighlight(e.target.value as 'none' | 'f-minor' | 'c-major')}
              className="bg-[#0E0E12] border border-[#2A2A38] rounded px-1.5 py-1 text-xs text-white"
            >
              <option value="f-minor">F Minor</option>
              <option value="c-major">C Major</option>
              <option value="none">All Notes</option>
            </select>
          </label>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onQuantizeClip(activeClip.id)}
            className="px-2 py-1 rounded bg-[#1E1E28] hover:bg-[#282836] text-[#E4E4EE] flex items-center gap-1 whitespace-nowrap"
          >
            <Grid className="w-3 h-3" />
            <span>Quantize</span>
          </button>
          <button
            type="button"
            aria-label="Transpose notes down 1 semitone"
            onClick={() => onTransposeClip(activeClip.id, -1)}
            className="px-1.5 py-1 rounded bg-[#1E1E28] hover:bg-[#282836] text-[#DCDCEC] flex items-center gap-0.5"
          >
            <ArrowDown className="w-3 h-3" />
            <span>-1</span>
          </button>
          <button
            type="button"
            aria-label="Transpose notes up 1 semitone"
            onClick={() => onTransposeClip(activeClip.id, 1)}
            className="px-1.5 py-1 rounded bg-[#1E1E28] hover:bg-[#282836] text-[#DCDCEC] flex items-center gap-0.5"
          >
            <ArrowUp className="w-3 h-3" />
            <span>+1</span>
          </button>
          {selectedNoteId && (
            <button
              type="button"
              aria-label="Delete selected MIDI note"
              onClick={() => onDeleteNote(activeClip.id, selectedNoteId)}
              className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              <span>Delete Note</span>
            </button>
          )}
        </div>
      </div>

      {/* Piano Keys + Note Grid */}
      <div ref={scrollGridRef} className="flex-1 flex min-h-0 overflow-auto">
        {/* Sticky Keys Column */}
        <div className="w-14 shrink-0 sticky left-0 z-20 bg-[#14141B] border-r border-[#262634]">
          {PITCHES.map((pitch) => {
            const isBlack = BLACK_KEY_OFFSETS.has(pitch % 12);
            const isC = pitch % 12 === 0;
            return (
              <div
                key={pitch}
                style={{ height: ROW_H }}
                className={`px-1.5 flex items-center justify-end border-b border-[#1D1D26] font-mono-tabular text-[10px] ${
                  isBlack ? 'bg-[#101016] text-[#7D7D94]' : 'bg-[#1B1B24] text-[#C8C8DA]'
                } ${isC ? 'font-semibold text-violet-300' : ''}`}
              >
                {midiPitchToLabel(pitch)}
              </div>
            );
          })}
        </div>

        {/* Grid Canvas */}
        <div className="relative shrink-0" style={{ width: gridWidth, height: PITCHES.length * ROW_H }}>
          {/* Horizontal Pitch Lanes */}
          {PITCHES.map((pitch, rowIdx) => {
            const isBlack = BLACK_KEY_OFFSETS.has(pitch % 12);
            const inScale = isPitchInScale(pitch);
            return (
              <div
                key={pitch}
                style={{ top: rowIdx * ROW_H, height: ROW_H }}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const clickBeat = snapBeat((e.clientX - rect.left) / BEAT_W, project.snap);
                  onAddNote(activeClip.id, {
                    pitch,
                    startBeat: Math.min(gridBeats - noteLengthBeats, clickBeat),
                    durationBeats: noteLengthBeats,
                    velocity: 96,
                  });
                }}
                className={`absolute left-0 right-0 border-b border-[#191922] cursor-crosshair ${
                  isBlack ? 'bg-[#0C0C10]' : inScale ? 'bg-[#121219]' : 'bg-[#0F0F14]'
                }`}
              />
            );
          })}

          {/* Beat Gridlines */}
          {Array.from({ length: gridBeats * 2 }).map((_, idx) => {
            const beat = idx * 0.5;
            const isWhole = beat % 1 === 0;
            return (
              <div
                key={idx}
                style={{ left: beat * BEAT_W }}
                className={`absolute top-0 bottom-0 border-l pointer-events-none ${
                  isWhole ? 'border-[#252533]' : 'border-[#171720]'
                }`}
              />
            );
          })}

          {/* Notes */}
          {activeClip.notes.map((note) => {
            const rowIdx = MAX_PITCH - note.pitch;
            if (rowIdx < 0 || rowIdx >= PITCHES.length) return null;
            const isSelected = selectedNoteId === note.id;
            return (
              <button
                key={note.id}
                type="button"
                aria-label={`MIDI note ${midiPitchToLabel(note.pitch)} at beat ${note.startBeat}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect({ kind: 'note', clipId: activeClip.id, noteId: note.id });
                }}
                style={{
                  left: note.startBeat * BEAT_W + 1,
                  top: rowIdx * ROW_H + 1,
                  width: Math.max(12, note.durationBeats * BEAT_W - 2),
                  height: ROW_H - 2,
                  backgroundColor: isSelected ? '#A78BFA' : activeClip.color,
                  opacity: 0.45 + (note.velocity / 127) * 0.55,
                }}
                className={`absolute rounded-[3px] border text-[9px] font-mono-tabular text-white px-1 flex items-center overflow-hidden ${
                  isSelected ? 'border-white ring-1 ring-white/70 z-10' : 'border-black/40'
                }`}
              >
                <span className="truncate drop-shadow">{midiPitchToLabel(note.pitch)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Velocity Strip */}
      <div className="h-12 shrink-0 flex items-stretch bg-[#121218] border-t border-[#242430]">
        <div className="w-14 shrink-0 px-1.5 flex items-center justify-end border-r border-[#262634] text-[10px] text-[#7D7D94]">
          Vel
        </div>
        <div className="flex-1 overflow-x-auto relative">
          <div className="h-full relative" style={{ width: gridWidth }}>
            {activeClip.notes.map((note) => {
              const isSelected = selectedNoteId === note.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  aria-label={`Select velocity for ${midiPitchToLabel(note.pitch)}`}
                  onClick={() => onSelect({ kind: 'note', clipId: activeClip.id, noteId: note.id })}
                  style={{
                    left: note.startBeat * BEAT_W + 4,
                    height: `${Math.max(18, (note.velocity / 127) * 100)}%`,
                  }}
                  className={`absolute bottom-0 w-2 rounded-t-sm transition-colors ${
                    isSelected ? 'bg-violet-400' : 'bg-violet-600/75 hover:bg-violet-400'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
