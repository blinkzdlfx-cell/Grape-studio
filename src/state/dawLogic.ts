import type {
  Clip,
  MidiNote,
  Pattern,
  Project,
  SnapDivision,
  TimeSignature,
  Track,
  TrackType,
} from '../types/daw';
import { TRACK_COLORS } from '../data/starterProject';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function midiPitchToLabel(pitch: number): string {
  const clamped = Math.max(0, Math.min(127, Math.round(pitch)));
  const octave = Math.floor(clamped / 12) - 1;
  const name = NOTE_NAMES[clamped % 12];
  return `${name}${octave}`;
}

export function getSnapBeats(snap: SnapDivision): number {
  switch (snap) {
    case '1/1':
      return 4;
    case '1/2':
      return 2;
    case '1/4':
      return 1;
    case '1/8':
      return 0.5;
    case '1/16':
      return 0.25;
    case 'off':
    default:
      return 0.0625;
  }
}

export function snapBeat(beat: number, snap: SnapDivision): number {
  const safeBeat = Math.max(0, beat);
  if (snap === 'off') {
    return Math.round(safeBeat * 100) / 100;
  }
  const step = getSnapBeats(snap);
  return Math.round(safeBeat / step) * step;
}

export function formatBarsBeatsTicks(beatPosition: number, timeSignature: TimeSignature): string {
  const safeBeat = Math.max(0, beatPosition);
  const beatsPerBar = Math.max(1, timeSignature.numerator);
  const totalTicksPerBeat = 480;
  const totalTicks = Math.round(safeBeat * totalTicksPerBeat);
  const ticksPerBar = beatsPerBar * totalTicksPerBeat;

  const bar = Math.floor(totalTicks / ticksPerBar) + 1;
  const remBarTicks = totalTicks % ticksPerBar;
  const beat = Math.floor(remBarTicks / totalTicksPerBeat) + 1;
  const ticks = remBarTicks % totalTicksPerBeat;

  return `${String(bar).padStart(3, '0')}:${String(beat).padStart(2, '0')}:${String(ticks).padStart(3, '0')}`;
}

export function formatTimecode(beatPosition: number, tempo: number): string {
  const safeTempo = Math.max(20, Math.min(300, tempo));
  const safeBeat = Math.max(0, beatPosition);
  const totalSeconds = (safeBeat / safeTempo) * 60;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const millis = Math.floor((totalSeconds - Math.floor(totalSeconds)) * 100);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(2, '0')}`;
}

export function createTrackEntity(
  existingTracks: Track[],
  type: TrackType,
  customName?: string,
  customColor?: string
): Track {
  const count = existingTracks.length + 1;
  const typeLabel =
    type === 'instrument'
      ? 'Instrument'
      : type === 'audio'
        ? 'Audio'
        : type === 'midi'
          ? 'MIDI'
          : 'Bus';

  return {
    id: `trk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: customName?.trim() || `${typeLabel} ${count}`,
    type,
    color: customColor || TRACK_COLORS[(count - 1) % TRACK_COLORS.length],
    instrumentName:
      type === 'instrument'
        ? 'Grape Poly Synth'
        : type === 'audio'
          ? 'Audio Input 1'
          : type === 'midi'
            ? 'External MIDI'
            : 'Aux Submix',
    muted: false,
    solo: false,
    armed: false,
    volumeDb: 0,
    pan: 0,
    inputSource: type === 'audio' ? 'Mic In 1' : 'All MIDI Inputs',
    outputBus: 'Master',
    inserts: [],
  };
}

export function reorderTrackList(tracks: Track[], trackId: string, direction: 'up' | 'down'): Track[] {
  const idx = tracks.findIndex((t) => t.id === trackId);
  if (idx === -1) return tracks;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= tracks.length) return tracks;

  const copy = [...tracks];
  const [item] = copy.splice(idx, 1);
  copy.splice(targetIdx, 0, item);
  return copy;
}

export function createClipEntity(
  track: Track,
  startBeat: number,
  durationBeats = 4,
  customName?: string,
  patternId?: string
): Clip {
  const clipType: Clip['type'] =
    track.type === 'audio' ? 'audio' : patternId ? 'pattern' : 'midi';

  return {
    id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    trackId: track.id,
    name: customName?.trim() || `${track.name} Clip`,
    type: clipType,
    startBeat: Math.max(0, startBeat),
    durationBeats: Math.max(0.25, durationBeats),
    color: track.color,
    muted: false,
    gainDb: 0,
    fadeInBeats: 0,
    fadeOutBeats: 0,
    notes: [],
    patternId,
    waveformSeed:
      clipType === 'audio'
        ? [0.3, 0.65, 0.5, 0.8, 0.42, 0.72, 0.55, 0.35, 0.62, 0.48, 0.76, 0.38]
        : undefined,
  };
}

export function splitClipAtBeat(clips: Clip[], clipId: string, splitBeat: number): Clip[] {
  const target = clips.find((c) => c.id === clipId);
  if (!target) return clips;

  const clipEnd = target.startBeat + target.durationBeats;
  if (splitBeat <= target.startBeat + 0.125 || splitBeat >= clipEnd - 0.125) {
    return clips;
  }

  const offset = splitBeat - target.startBeat;

  const leftNotes: MidiNote[] = [];
  const rightNotes: MidiNote[] = [];

  for (const note of target.notes) {
    if (note.startBeat < offset) {
      const clippedDuration = Math.min(note.durationBeats, offset - note.startBeat);
      if (clippedDuration >= 0.0625) {
        leftNotes.push({ ...note, durationBeats: clippedDuration });
      }
    }
    const noteEnd = note.startBeat + note.durationBeats;
    if (noteEnd > offset) {
      const newStart = Math.max(0, note.startBeat - offset);
      const newDuration = noteEnd - Math.max(note.startBeat, offset);
      if (newDuration >= 0.0625) {
        rightNotes.push({
          ...note,
          id: `${note.id}-r-${Math.random().toString(36).slice(2, 5)}`,
          startBeat: newStart,
          durationBeats: newDuration,
        });
      }
    }
  }

  const leftClip: Clip = {
    ...target,
    durationBeats: offset,
    notes: leftNotes,
  };

  const rightClip: Clip = {
    ...target,
    id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: `${target.name} (2)`,
    startBeat: splitBeat,
    durationBeats: clipEnd - splitBeat,
    notes: rightNotes,
  };

  return clips.flatMap((c) => (c.id === clipId ? [leftClip, rightClip] : [c]));
}

export function duplicateClipEntity(clips: Clip[], clipId: string): { clips: Clip[]; duplicatedId: string | null } {
  const target = clips.find((c) => c.id === clipId);
  if (!target) return { clips, duplicatedId: null };

  const duplicatedId = `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const copy: Clip = {
    ...target,
    id: duplicatedId,
    name: `${target.name} Copy`,
    startBeat: target.startBeat + target.durationBeats,
    notes: target.notes.map((n) => ({
      ...n,
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    })),
  };

  return { clips: [...clips, copy], duplicatedId };
}

export function quantizeMidiNotes(notes: MidiNote[], snap: SnapDivision): MidiNote[] {
  const effectiveSnap = snap === 'off' ? '1/16' : snap;
  return notes.map((note) => ({
    ...note,
    startBeat: snapBeat(note.startBeat, effectiveSnap),
  }));
}

export function transposeMidiNotes(notes: MidiNote[], semitones: number): MidiNote[] {
  return notes.map((note) => ({
    ...note,
    pitch: Math.max(0, Math.min(127, note.pitch + semitones)),
  }));
}

export function togglePatternStep(
  pattern: Pattern,
  channelId: string,
  stepIndex: number
): Pattern {
  return {
    ...pattern,
    channels: pattern.channels.map((ch) => {
      if (ch.id !== channelId || stepIndex < 0 || stepIndex >= ch.steps.length) {
        return ch;
      }
      const nextSteps = [...ch.steps];
      nextSteps[stepIndex] = !nextSteps[stepIndex];
      return { ...ch, steps: nextSteps };
    }),
  };
}

export function setPatternStepVelocity(
  pattern: Pattern,
  channelId: string,
  stepIndex: number,
  velocity: number
): Pattern {
  const clamped = Math.max(1, Math.min(127, Math.round(velocity)));
  return {
    ...pattern,
    channels: pattern.channels.map((ch) => {
      if (ch.id !== channelId || stepIndex < 0 || stepIndex >= ch.velocities.length) {
        return ch;
      }
      const nextVel = [...ch.velocities];
      nextVel[stepIndex] = clamped;
      return { ...ch, velocities: nextVel };
    }),
  };
}

export function validateProjectImport(raw: unknown): { ok: true; project: Project } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Invalid JSON object.' };
  }
  const obj = raw as Partial<Project>;
  if (typeof obj.name !== 'string' || !obj.name.trim()) {
    return { ok: false, error: 'Project file is missing a valid project name.' };
  }
  if (typeof obj.tempo !== 'number' || obj.tempo < 20 || obj.tempo > 300) {
    return { ok: false, error: 'Project tempo must be between 20 and 300 BPM.' };
  }
  if (!Array.isArray(obj.tracks) || !Array.isArray(obj.clips) || !Array.isArray(obj.patterns)) {
    return { ok: false, error: 'Project file is missing required tracks, clips, or patterns arrays.' };
  }
  if (!obj.metadata || obj.metadata.schemaVersion !== '1.0.0') {
    return { ok: false, error: 'Unsupported or missing Grape Studio project schema version.' };
  }
  return { ok: true, project: obj as Project };
}
