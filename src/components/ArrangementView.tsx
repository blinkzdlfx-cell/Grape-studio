import React, { useState, useRef } from 'react';
import {
  Plus,
  VolumeX,
  Headphones,
  Circle,
  ChevronUp,
  ChevronDown,
  Trash2,
  MoreVertical,
  ZoomIn,
  ZoomOut,
  Scissors,
  Copy,
  Flag,
} from 'lucide-react';
import type { Clip, Project, SelectionTarget, Track, TrackType } from '../types/daw';
import { snapBeat } from '../state/dawLogic';

interface ArrangementViewProps {
  project: Project;
  selection: SelectionTarget;
  playheadBeat: number;
  zoomPxPerBeat: number;
  onSetZoom: (px: number) => void;
  onSetPlayhead: (beat: number) => void;
  onSelect: (target: SelectionTarget) => void;
  onAddTrack: (type: TrackType) => void;
  onUpdateTrack: (trackId: string, patch: Partial<Track>) => void;
  onReorderTrack: (trackId: string, dir: 'up' | 'down') => void;
  onDeleteTrack: (trackId: string) => void;
  onAddClip: (trackId: string, startBeat: number, durationBeats?: number) => void;
  onUpdateClip: (clipId: string, patch: Partial<Clip>) => void;
  onSplitClip: (clipId: string, splitBeat: number) => void;
  onDuplicateClip: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
  onAddMarker: (name: string, beat: number) => void;
  onOpenClipEditor: (clip: Clip) => void;
}

const TOTAL_BEATS = 48; // 12 bars in 4/4
const TRACK_ROW_HEIGHT = 72;

export const ArrangementView: React.FC<ArrangementViewProps> = ({
  project,
  selection,
  playheadBeat,
  zoomPxPerBeat,
  onSetZoom,
  onSetPlayhead,
  onSelect,
  onAddTrack,
  onUpdateTrack,
  onReorderTrack,
  onDeleteTrack,
  onAddClip,
  onUpdateClip,
  onSplitClip,
  onDuplicateClip,
  onDeleteClip,
  onAddMarker,
  onOpenClipEditor,
}) => {
  const [addTrackOpen, setAddTrackOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    clip: Clip;
  } | null>(null);
  const [renamingTrackId, setRenamingTrackId] = useState<string | null>(null);
  const [draftTrackName, setDraftTrackName] = useState('');
  const timelineRef = useRef<HTMLDivElement>(null);

  const beatsPerBar = Math.max(1, project.timeSignature.numerator);
  const timelineWidth = TOTAL_BEATS * zoomPxPerBeat;

  const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, e.clientX - rect.left);
    const beat = snapBeat(relX / zoomPxPerBeat, project.snap);
    onSetPlayhead(beat);
  };

  const startClipMove = (e: React.MouseEvent, clip: Clip) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelect({ kind: 'clip', clipId: clip.id });
    const startX = e.clientX;
    const origStart = clip.startBeat;

    const handleMove = (mv: MouseEvent) => {
      const deltaPx = mv.clientX - startX;
      const deltaBeats = deltaPx / zoomPxPerBeat;
      const nextStart = snapBeat(Math.max(0, origStart + deltaBeats), project.snap);
      onUpdateClip(clip.id, { startBeat: nextStart });
    };
    const handleUp = () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  };

  const startClipResize = (e: React.MouseEvent, clip: Clip) => {
    e.stopPropagation();
    const startX = e.clientX;
    const origDur = clip.durationBeats;

    const handleMove = (mv: MouseEvent) => {
      const deltaPx = mv.clientX - startX;
      const deltaBeats = deltaPx / zoomPxPerBeat;
      const nextDur = Math.max(0.5, snapBeat(origDur + deltaBeats, project.snap));
      onUpdateClip(clip.id, { durationBeats: nextDur });
    };
    const handleUp = () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  };

  const selectedClipId =
    selection.kind === 'clip' || selection.kind === 'note' ? selection.clipId : null;
  const selectedTrackId = selection.kind === 'track' ? selection.trackId : null;

  return (
    <section
      aria-label="Arrangement Timeline"
      onClick={() => setContextMenu(null)}
      className="flex-1 flex flex-col min-h-0 bg-[#0E0E12] relative overflow-hidden"
    >
      {/* Arrangement Toolbar */}
      <div className="h-9 shrink-0 flex items-center justify-between gap-2 px-3 bg-[#15151D] border-b border-[#242430] text-xs">
        <div className="flex items-center gap-2">
          <span className="font-display font-semibold text-[#EAEAF4]">Arrangement</span>
          {project.metadata.isStarterDemo && (
            <span className="text-[11px] text-[#84849C] hidden sm:inline">
              · Starter Demo Session
            </span>
          )}
          <div className="relative">
            <button
              type="button"
              onClick={() => setAddTrackOpen(!addTrackOpen)}
              aria-expanded={addTrackOpen}
              className="px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 text-white font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Track</span>
            </button>
            {addTrackOpen && (
              <div className="absolute left-0 top-full mt-1 w-44 bg-[#191923] border border-[#2E2E3E] rounded-lg shadow-xl py-1 z-40">
                {(
                  [
                    { type: 'instrument', label: 'Instrument Track' },
                    { type: 'audio', label: 'Audio Track' },
                    { type: 'midi', label: 'MIDI Track' },
                    { type: 'bus', label: 'Bus / Aux Track' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => {
                      onAddTrack(opt.type);
                      setAddTrackOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-[#E4E4EE] hover:bg-violet-600/20 hover:text-white"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onAddMarker(`Marker ${project.markers.length + 1}`, playheadBeat)}
            title="Add arrangement marker at playhead"
            className="hidden sm:flex items-center gap-1 px-2 py-1 rounded bg-[#1E1E28] hover:bg-[#272735] text-[#C8C8DC] whitespace-nowrap shrink-0"
          >
            <Flag className="w-3 h-3" />
            <span>Marker</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {selectedClipId && (
            <button
              type="button"
              onClick={() => {
                const clip = project.clips.find((c) => c.id === selectedClipId);
                if (!clip) return;
                const splitBeat =
                  playheadBeat > clip.startBeat && playheadBeat < clip.startBeat + clip.durationBeats
                    ? playheadBeat
                    : clip.startBeat + clip.durationBeats / 2;
                onSplitClip(clip.id, splitBeat);
              }}
              className="hidden md:flex items-center gap-1 px-2 py-1 rounded bg-[#1E1E28] hover:bg-[#282836] text-[#DCDCEC] whitespace-nowrap shrink-0"
            >
              <Scissors className="w-3 h-3" />
              <span>Split Clip</span>
            </button>
          )}
          <button
            type="button"
            aria-label="Zoom out timeline"
            onClick={() => onSetZoom(Math.max(24, zoomPxPerBeat - 8))}
            className="p-1 rounded bg-[#1C1C26] hover:bg-[#262634] text-[#B8B8CE]"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono-tabular text-[11px] text-[#8E8EA6] w-10 text-center">
            {Math.round((zoomPxPerBeat / 48) * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in timeline"
            onClick={() => onSetZoom(Math.min(112, zoomPxPerBeat + 8))}
            className="p-1 rounded bg-[#1C1C26] hover:bg-[#262634] text-[#B8B8CE]"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Timeline Scroll Area */}
      {project.tracks.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <p className="text-sm font-medium text-[#E4E4EE]">No tracks in this project yet</p>
          <p className="text-xs text-[#8888A0] mt-1 max-w-sm">
            Add an Instrument, Audio, MIDI, or Bus track to begin building your arrangement.
          </p>
          <button
            type="button"
            onClick={() => onAddTrack('instrument')}
            className="mt-4 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium"
          >
            Add First Instrument Track
          </button>
        </div>
      ) : (
        <div className="flex-1 flex min-h-0 overflow-auto" ref={timelineRef}>
          {/* Sticky Track Headers Column */}
          <div className="w-48 sm:w-56 shrink-0 sticky left-0 z-20 bg-[#13131A] border-r border-[#262634]">
            {/* Corner header */}
            <div className="h-9 px-3 flex items-center justify-between border-b border-[#242430] bg-[#15151E] text-[11px] text-[#84849C] sticky top-0 z-30">
              <span>Tracks ({project.tracks.length})</span>
              <span>I/O</span>
            </div>

            {project.tracks.map((track, idx) => {
              const isSelected = selectedTrackId === track.id;
              return (
                <div
                  key={track.id}
                  style={{ height: TRACK_ROW_HEIGHT }}
                  className={`flex flex-col justify-between p-2 border-b border-[#1E1E28] transition-colors ${
                    isSelected ? 'bg-[#1D1D29]' : 'bg-[#13131A] hover:bg-[#171721]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: track.color }}
                      />
                      {renamingTrackId === track.id ? (
                        <input
                          type="text"
                          aria-label={`Rename ${track.name}`}
                          value={draftTrackName}
                          onChange={(e) => setDraftTrackName(e.target.value)}
                          onBlur={() => {
                            if (draftTrackName.trim()) {
                              onUpdateTrack(track.id, { name: draftTrackName.trim() });
                            }
                            setRenamingTrackId(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              if (draftTrackName.trim()) {
                                onUpdateTrack(track.id, { name: draftTrackName.trim() });
                              }
                              setRenamingTrackId(null);
                            }
                          }}
                          autoFocus
                          className="w-28 bg-[#0E0E12] border border-violet-500 rounded px-1 py-0.5 text-xs text-white focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelect({ kind: 'track', trackId: track.id })}
                          onDoubleClick={() => {
                            setRenamingTrackId(track.id);
                            setDraftTrackName(track.name);
                          }}
                          title="Click to select, double-click to rename"
                          className="text-left text-xs font-medium text-[#ECECF4] hover:text-violet-300 truncate"
                        >
                          {track.name}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move ${track.name} up`}
                        disabled={idx === 0}
                        onClick={() => onReorderTrack(track.id, 'up')}
                        className="p-0.5 text-[#787890] hover:text-white disabled:opacity-25"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${track.name} down`}
                        disabled={idx === project.tracks.length - 1}
                        onClick={() => onReorderTrack(track.id, 'down')}
                        className="p-0.5 text-[#787890] hover:text-white disabled:opacity-25"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Mute ${track.name}`}
                        aria-pressed={track.muted}
                        onClick={() => onUpdateTrack(track.id, { muted: !track.muted })}
                        className={`w-6 h-5 rounded text-[10px] font-semibold flex items-center justify-center transition-colors ${
                          track.muted
                            ? 'bg-amber-500 text-black'
                            : 'bg-[#1F1F2B] text-[#9A9AB0] hover:text-white'
                        }`}
                      >
                        M
                      </button>
                      <button
                        type="button"
                        aria-label={`Solo ${track.name}`}
                        aria-pressed={track.solo}
                        onClick={() => onUpdateTrack(track.id, { solo: !track.solo })}
                        className={`w-6 h-5 rounded text-[10px] font-semibold flex items-center justify-center transition-colors ${
                          track.solo
                            ? 'bg-sky-500 text-black'
                            : 'bg-[#1F1F2B] text-[#9A9AB0] hover:text-white'
                        }`}
                      >
                        S
                      </button>
                      <button
                        type="button"
                        aria-label={`Record arm ${track.name}`}
                        aria-pressed={track.armed}
                        onClick={() => onUpdateTrack(track.id, { armed: !track.armed })}
                        className={`w-6 h-5 rounded text-[10px] font-semibold flex items-center justify-center transition-colors ${
                          track.armed
                            ? 'bg-rose-600 text-white'
                            : 'bg-[#1F1F2B] text-[#9A9AB0] hover:text-white'
                        }`}
                      >
                        R
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Add clip to ${track.name}`}
                        onClick={() => onAddClip(track.id, playheadBeat, 4)}
                        title="Add 1-bar clip at playhead"
                        className="px-1.5 h-5 rounded bg-[#1F1F2B] hover:bg-violet-600 text-[#C4C4DA] hover:text-white text-[10px] flex items-center gap-0.5"
                      >
                        <Plus className="w-2.5 h-2.5" />
                        <span>Clip</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${track.name}`}
                        onClick={() => onDeleteTrack(track.id)}
                        title="Delete track"
                        className="p-1 text-[#787890] hover:text-rose-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Timeline Grid & Clips Canvas */}
          <div className="relative shrink-0" style={{ width: timelineWidth }}>
            {/* Ruler + Markers + Loop Bar */}
            <div
              onClick={handleRulerClick}
              className="h-9 sticky top-0 z-10 bg-[#15151E] border-b border-[#242430] cursor-pointer"
            >
              {/* Loop highlight */}
              {project.loopEnabled && (
                <div
                  style={{
                    left: project.loopStartBeat * zoomPxPerBeat,
                    width: Math.max(8, (project.loopEndBeat - project.loopStartBeat) * zoomPxPerBeat),
                  }}
                  className="absolute top-0 h-2 bg-violet-500/70 rounded-b-sm"
                />
              )}

              {/* Bar numbers */}
              {Array.from({ length: Math.ceil(TOTAL_BEATS / beatsPerBar) }).map((_, barIdx) => {
                const beat = barIdx * beatsPerBar;
                return (
                  <div
                    key={barIdx}
                    style={{ left: beat * zoomPxPerBeat }}
                    className="absolute top-0 bottom-0 border-l border-[#2B2B3A] pl-1.5 pt-2 text-[10px] font-mono-tabular text-[#8E8EA6]"
                  >
                    {barIdx + 1}
                  </div>
                );
              })}

              {/* Markers */}
              {project.markers.map((mk) => (
                <div
                  key={mk.id}
                  style={{ left: mk.beat * zoomPxPerBeat }}
                  className="absolute bottom-0.5 flex items-center gap-1 pointer-events-none"
                >
                  <span
                    className="px-1 rounded-sm text-[9px] font-medium text-white whitespace-nowrap"
                    style={{ backgroundColor: mk.color }}
                  >
                    {mk.name}
                  </span>
                </div>
              ))}
            </div>

            {/* Track Lanes */}
            <div className="relative">
              {/* Vertical Bar & Beat Gridlines */}
              <div className="absolute inset-0 pointer-events-none">
                {Array.from({ length: TOTAL_BEATS }).map((_, beatIdx) => {
                  const isBar = beatIdx % beatsPerBar === 0;
                  return (
                    <div
                      key={beatIdx}
                      style={{ left: beatIdx * zoomPxPerBeat }}
                      className={`absolute top-0 bottom-0 border-l ${
                        isBar ? 'border-[#252532]' : 'border-[#181822]'
                      }`}
                    />
                  );
                })}
              </div>

              {project.tracks.map((track) => {
                const trackClips = project.clips.filter((c) => c.trackId === track.id);
                return (
                  <div
                    key={track.id}
                    style={{ height: TRACK_ROW_HEIGHT }}
                    onDoubleClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const beat = snapBeat((e.clientX - rect.left) / zoomPxPerBeat, project.snap);
                      onAddClip(track.id, beat, 4);
                    }}
                    className="relative border-b border-[#1C1C26]"
                  >
                    {trackClips.map((clip) => {
                      const isSelected = selectedClipId === clip.id;
                      const leftPx = clip.startBeat * zoomPxPerBeat;
                      const widthPx = Math.max(24, clip.durationBeats * zoomPxPerBeat);

                      return (
                        <div
                          key={clip.id}
                          style={{
                            left: leftPx,
                            width: widthPx,
                            backgroundColor: clip.muted ? '#24242E' : `${clip.color}24`,
                            borderColor: isSelected ? '#C4B5FD' : clip.muted ? '#3C3C4C' : `${clip.color}99`,
                          }}
                          onMouseDown={(e) => startClipMove(e, clip)}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            onOpenClipEditor(clip);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onSelect({ kind: 'clip', clipId: clip.id });
                            setContextMenu({ x: e.clientX, y: e.clientY, clip });
                          }}
                          className={`group absolute top-1.5 bottom-1.5 rounded-md border overflow-hidden cursor-grab active:cursor-grabbing transition-shadow ${
                            isSelected ? 'ring-1 ring-violet-400 shadow-lg' : ''
                          } ${clip.muted ? 'opacity-55' : ''}`}
                        >
                          {/* Clip Header Strip */}
                          <div
                            style={{ backgroundColor: clip.muted ? '#363646' : `${clip.color}CC` }}
                            className="h-5 px-1.5 flex items-center justify-between gap-1 text-[10px] font-medium text-white"
                          >
                            <span className="truncate">{clip.name}</span>
                            <button
                              type="button"
                              aria-label={`Clip actions for ${clip.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelect({ kind: 'clip', clipId: clip.id });
                                setContextMenu({ x: e.clientX, y: e.clientY, clip });
                              }}
                              className="opacity-75 hover:opacity-100 p-0.5 rounded"
                            >
                              <MoreVertical className="w-3 h-3" />
                            </button>
                          </div>

                          {/* Clip Visual Content (Waveform or MIDI Notes or Pattern Bars) */}
                          <div className="h-[calc(100%-20px)] px-1.5 py-1 flex items-center">
                            {clip.type === 'audio' ? (
                              <div className="w-full h-full flex items-center gap-[2px] overflow-hidden">
                                {Array.from({ length: 48 }).map((_, idx) => {
                                  const seed = clip.waveformSeed ?? [0.4, 0.7, 0.5, 0.8, 0.3, 0.6];
                                  const amp = seed[idx % seed.length];
                                  return (
                                    <div
                                      key={idx}
                                      style={{
                                        height: `${Math.max(12, Math.round(amp * 100))}%`,
                                        backgroundColor: clip.color,
                                      }}
                                      className="flex-1 min-w-[2px] rounded-full opacity-80"
                                    />
                                  );
                                })}
                              </div>
                            ) : clip.type === 'pattern' ? (
                              <div className="w-full grid grid-cols-8 gap-0.5 opacity-80">
                                {Array.from({ length: 16 }).map((_, sIdx) => (
                                  <div
                                    key={sIdx}
                                    style={{ backgroundColor: sIdx % 3 === 0 ? clip.color : '#2D2D3C' }}
                                    className="h-1.5 rounded-[1px]"
                                  />
                                ))}
                              </div>
                            ) : (
                              <div className="relative w-full h-full">
                                {clip.notes.map((n) => {
                                  const relLeft = (n.startBeat / Math.max(1, clip.durationBeats)) * 100;
                                  const relWidth = Math.max(
                                    4,
                                    (n.durationBeats / Math.max(1, clip.durationBeats)) * 100
                                  );
                                  const relTop = Math.max(5, Math.min(85, ((84 - n.pitch) / 48) * 100));
                                  return (
                                    <div
                                      key={n.id}
                                      style={{
                                        left: `${relLeft}%`,
                                        width: `${relWidth}%`,
                                        top: `${relTop}%`,
                                        backgroundColor: clip.color,
                                      }}
                                      className="absolute h-1 rounded-full opacity-90"
                                    />
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* Resize Right Handle */}
                          <div
                            onMouseDown={(e) => startClipResize(e, clip)}
                            title="Drag to resize clip"
                            className="absolute top-0 right-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/25"
                          />
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              {/* Playhead Line */}
              <div
                style={{ left: playheadBeat * zoomPxPerBeat }}
                className="absolute top-0 bottom-0 w-px bg-violet-400 pointer-events-none z-20"
              >
                <div className="w-2.5 h-2.5 -ml-[5px] -mt-1 bg-violet-400 rotate-45 rounded-[1px]" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clip Context Menu */}
      {contextMenu && (
        <div
          role="menu"
          style={{ left: Math.min(contextMenu.x, window.innerWidth - 190), top: Math.min(contextMenu.y, window.innerHeight - 200) }}
          onClick={(e) => e.stopPropagation()}
          className="fixed w-44 bg-[#1A1A24] border border-[#303042] rounded-lg shadow-2xl py-1 z-50 text-xs"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onOpenClipEditor(contextMenu.clip);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 text-[#EAEAF4] hover:bg-violet-600/25"
          >
            Edit Clip Content
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const splitBeat =
                playheadBeat > contextMenu.clip.startBeat &&
                playheadBeat < contextMenu.clip.startBeat + contextMenu.clip.durationBeats
                  ? playheadBeat
                  : contextMenu.clip.startBeat + contextMenu.clip.durationBeats / 2;
              onSplitClip(contextMenu.clip.id, splitBeat);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 text-[#EAEAF4] hover:bg-violet-600/25 flex items-center gap-2"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Split Clip</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onDuplicateClip(contextMenu.clip.id);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 text-[#EAEAF4] hover:bg-violet-600/25 flex items-center gap-2"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onUpdateClip(contextMenu.clip.id, { muted: !contextMenu.clip.muted });
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 text-[#EAEAF4] hover:bg-violet-600/25 flex items-center gap-2"
          >
            <VolumeX className="w-3.5 h-3.5" />
            <span>{contextMenu.clip.muted ? 'Unmute Clip' : 'Mute Clip'}</span>
          </button>
          <div className="my-1 border-t border-[#282838]" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onDeleteClip(contextMenu.clip.id);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 text-rose-400 hover:bg-rose-500/20 flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Clip</span>
          </button>
        </div>
      )}

      {/* Subtle Bottom Hint Bar (Desktop) */}
      <div className="hidden sm:flex h-6 shrink-0 px-3 items-center justify-between bg-[#111116] border-t border-[#1F1F2A] text-[11px] text-[#787890]">
        <span>Double-click a lane to add a clip · Drag clips to move · Drag right edge to resize</span>
        <span className="font-mono-tabular">
          Loop: {project.loopEnabled ? `Bars 1–${Math.round(project.loopEndBeat / beatsPerBar)}` : 'Off'}
        </span>
      </div>
    </section>
  );
};
