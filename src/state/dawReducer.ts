import type {
  BrowserItem,
  Clip,
  MidiNote,
  MixerEffectSlot,
  Project,
  SelectionTarget,
  SnapDivision,
  Track,
  TrackType,
  TransportStatus,
  WorkspaceLayoutPrefs,
} from '../types/daw';
import { createBlankProject, createStarterDemoProject } from '../data/starterProject';
import {
  createClipEntity,
  createTrackEntity,
  duplicateClipEntity,
  quantizeMidiNotes,
  reorderTrackList,
  setPatternStepVelocity,
  snapBeat,
  splitClipAtBeat,
  togglePatternStep,
  transposeMidiNotes,
} from './dawLogic';

export const PROJECT_STORAGE_KEY = 'grape_studio_project_v1';
export const LAYOUT_STORAGE_KEY = 'grape_studio_layout_v1';
const MAX_HISTORY = 50;

export interface HistoryEntry {
  project: Project;
  label: string;
}

export interface DawState {
  project: Project;
  past: HistoryEntry[];
  future: HistoryEntry[];
  selection: SelectionTarget;
  transportStatus: TransportStatus;
  playheadBeat: number;
  lastSavedAt: string | null;
}

export type DawAction =
  | { type: 'SET_TRANSPORT'; status: TransportStatus }
  | { type: 'SET_PLAYHEAD'; beat: number }
  | { type: 'ADVANCE_PLAYHEAD'; deltaBeats: number }
  | { type: 'SELECT'; target: SelectionTarget }
  | { type: 'RENAME_PROJECT'; name: string }
  | { type: 'SET_TEMPO'; tempo: number }
  | { type: 'SET_TIME_SIGNATURE'; numerator: number; denominator: number }
  | { type: 'TOGGLE_LOOP' }
  | { type: 'SET_LOOP_RANGE'; startBeat: number; endBeat: number }
  | { type: 'TOGGLE_METRONOME' }
  | { type: 'SET_SNAP'; snap: SnapDivision }
  | { type: 'ADD_TRACK'; trackType: TrackType; name?: string; color?: string }
  | { type: 'UPDATE_TRACK'; trackId: string; patch: Partial<Track>; label?: string }
  | { type: 'REORDER_TRACK'; trackId: string; direction: 'up' | 'down' }
  | { type: 'DELETE_TRACK'; trackId: string }
  | { type: 'ADD_CLIP'; trackId: string; startBeat: number; durationBeats?: number; name?: string; patternId?: string }
  | { type: 'UPDATE_CLIP'; clipId: string; patch: Partial<Clip>; label?: string }
  | { type: 'SPLIT_CLIP'; clipId: string; splitBeat: number }
  | { type: 'DUPLICATE_CLIP'; clipId: string }
  | { type: 'DELETE_CLIP'; clipId: string }
  | { type: 'ADD_MIDI_NOTE'; clipId: string; note: Omit<MidiNote, 'id'> }
  | { type: 'UPDATE_MIDI_NOTE'; clipId: string; noteId: string; patch: Partial<MidiNote> }
  | { type: 'DELETE_MIDI_NOTE'; clipId: string; noteId: string }
  | { type: 'QUANTIZE_CLIP_NOTES'; clipId: string }
  | { type: 'TRANSPOSE_CLIP_NOTES'; clipId: string; semitones: number }
  | { type: 'SET_ACTIVE_PATTERN'; patternId: string }
  | { type: 'ADD_PATTERN'; name?: string }
  | { type: 'TOGGLE_STEP'; patternId: string; channelId: string; stepIndex: number }
  | { type: 'SET_STEP_VELOCITY'; patternId: string; channelId: string; stepIndex: number; velocity: number }
  | { type: 'SET_PATTERN_SWING'; patternId: string; swing: number }
  | { type: 'ADD_STEP_CHANNEL'; patternId: string; name: string }
  | { type: 'TOGGLE_STEP_CHANNEL_MUTE'; patternId: string; channelId: string }
  | { type: 'ADD_EFFECT_SLOT'; targetTrackId: string | 'master'; pluginId: string; name: string; category: MixerEffectSlot['category'] }
  | { type: 'TOGGLE_EFFECT_BYPASS'; targetTrackId: string | 'master'; slotId: string }
  | { type: 'UPDATE_EFFECT_MIX'; targetTrackId: string | 'master'; slotId: string; mix: number }
  | { type: 'REMOVE_EFFECT_SLOT'; targetTrackId: string | 'master'; slotId: string }
  | { type: 'SET_MASTER_VOLUME'; volumeDb: number }
  | { type: 'ADD_MARKER'; name: string; beat: number }
  | { type: 'ADD_FROM_BROWSER'; item: BrowserItem }
  | { type: 'LOAD_PROJECT'; project: Project; resetHistory?: boolean }
  | { type: 'NEW_BLANK_PROJECT'; name?: string }
  | { type: 'LOAD_STARTER_DEMO' }
  | { type: 'MARK_SAVED'; timestamp: string }
  | { type: 'UNDO' }
  | { type: 'REDO' };

function commitProjectChange(
  state: DawState,
  nextProject: Project,
  label: string,
  nextSelection?: SelectionTarget
): DawState {
  const stamped: Project = {
    ...nextProject,
    metadata: {
      ...nextProject.metadata,
      updatedAt: new Date().toISOString(),
    },
  };
  const past = [...state.past, { project: state.project, label }].slice(-MAX_HISTORY);
  return {
    ...state,
    project: stamped,
    past,
    future: [],
    selection: nextSelection ?? state.selection,
  };
}

export function createInitialDawState(initialProject?: Project): DawState {
  const project = initialProject ?? createStarterDemoProject();
  return {
    project,
    past: [],
    future: [],
    selection: project.clips[0]
      ? { kind: 'clip', clipId: project.clips[0].id }
      : project.tracks[0]
        ? { kind: 'track', trackId: project.tracks[0].id }
        : { kind: 'none' },
    transportStatus: 'stopped',
    playheadBeat: 0,
    lastSavedAt: null,
  };
}

export function dawReducer(state: DawState, action: DawAction): DawState {
  switch (action.type) {
    case 'SET_TRANSPORT': {
      if (action.status === 'stopped') {
        return { ...state, transportStatus: 'stopped', playheadBeat: 0 };
      }
      return { ...state, transportStatus: action.status };
    }

    case 'SET_PLAYHEAD': {
      return { ...state, playheadBeat: Math.max(0, action.beat) };
    }

    case 'ADVANCE_PLAYHEAD': {
      if (state.transportStatus !== 'playing' && state.transportStatus !== 'recording') {
        return state;
      }
      let nextBeat = state.playheadBeat + action.deltaBeats;
      if (state.project.loopEnabled && state.project.loopEndBeat > state.project.loopStartBeat) {
        if (nextBeat >= state.project.loopEndBeat) {
          nextBeat =
            state.project.loopStartBeat +
            ((nextBeat - state.project.loopStartBeat) %
              (state.project.loopEndBeat - state.project.loopStartBeat));
        }
      }
      return { ...state, playheadBeat: nextBeat };
    }

    case 'SELECT': {
      return { ...state, selection: action.target };
    }

    case 'RENAME_PROJECT': {
      const trimmed = action.name.trim();
      if (!trimmed || trimmed === state.project.name) return state;
      return commitProjectChange(state, { ...state.project, name: trimmed }, 'Rename project');
    }

    case 'SET_TEMPO': {
      const clamped = Math.max(20, Math.min(300, Math.round(action.tempo)));
      if (clamped === state.project.tempo) return state;
      return commitProjectChange(state, { ...state.project, tempo: clamped }, `Set tempo ${clamped} BPM`);
    }

    case 'SET_TIME_SIGNATURE': {
      return commitProjectChange(
        state,
        {
          ...state.project,
          timeSignature: {
            numerator: Math.max(1, Math.min(16, action.numerator)),
            denominator: action.denominator,
          },
        },
        `Set time signature ${action.numerator}/${action.denominator}`
      );
    }

    case 'TOGGLE_LOOP': {
      return commitProjectChange(
        state,
        { ...state.project, loopEnabled: !state.project.loopEnabled },
        state.project.loopEnabled ? 'Disable loop' : 'Enable loop'
      );
    }

    case 'SET_LOOP_RANGE': {
      const startBeat = Math.max(0, action.startBeat);
      const endBeat = Math.max(startBeat + 1, action.endBeat);
      return commitProjectChange(
        state,
        { ...state.project, loopStartBeat: startBeat, loopEndBeat: endBeat },
        'Adjust loop range'
      );
    }

    case 'TOGGLE_METRONOME': {
      return commitProjectChange(
        state,
        { ...state.project, metronomeEnabled: !state.project.metronomeEnabled },
        state.project.metronomeEnabled ? 'Disable metronome' : 'Enable metronome'
      );
    }

    case 'SET_SNAP': {
      return { ...state, project: { ...state.project, snap: action.snap } };
    }

    case 'ADD_TRACK': {
      const newTrack = createTrackEntity(
        state.project.tracks,
        action.trackType,
        action.name,
        action.color
      );
      return commitProjectChange(
        state,
        { ...state.project, tracks: [...state.project.tracks, newTrack] },
        `Add ${newTrack.name}`,
        { kind: 'track', trackId: newTrack.id }
      );
    }

    case 'UPDATE_TRACK': {
      const nextTracks = state.project.tracks.map((t) =>
        t.id === action.trackId ? { ...t, ...action.patch } : t
      );
      return commitProjectChange(
        state,
        { ...state.project, tracks: nextTracks },
        action.label ?? 'Update track'
      );
    }

    case 'REORDER_TRACK': {
      const reordered = reorderTrackList(state.project.tracks, action.trackId, action.direction);
      if (reordered === state.project.tracks) return state;
      return commitProjectChange(
        state,
        { ...state.project, tracks: reordered },
        `Move track ${action.direction}`
      );
    }

    case 'DELETE_TRACK': {
      const remainingTracks = state.project.tracks.filter((t) => t.id !== action.trackId);
      const remainingClips = state.project.clips.filter((c) => c.trackId !== action.trackId);
      const nextSelection: SelectionTarget =
        state.selection.kind === 'track' && state.selection.trackId === action.trackId
          ? { kind: 'none' }
          : state.selection;
      return commitProjectChange(
        state,
        { ...state.project, tracks: remainingTracks, clips: remainingClips },
        'Delete track',
        nextSelection
      );
    }

    case 'ADD_CLIP': {
      const track = state.project.tracks.find((t) => t.id === action.trackId);
      if (!track) return state;
      const snappedStart = snapBeat(action.startBeat, state.project.snap);
      const newClip = createClipEntity(
        track,
        snappedStart,
        action.durationBeats ?? 4,
        action.name,
        action.patternId
      );
      return commitProjectChange(
        state,
        { ...state.project, clips: [...state.project.clips, newClip] },
        `Add clip ${newClip.name}`,
        { kind: 'clip', clipId: newClip.id }
      );
    }

    case 'UPDATE_CLIP': {
      const nextClips = state.project.clips.map((c) =>
        c.id === action.clipId ? { ...c, ...action.patch } : c
      );
      return commitProjectChange(
        state,
        { ...state.project, clips: nextClips },
        action.label ?? 'Edit clip'
      );
    }

    case 'SPLIT_CLIP': {
      const splitResult = splitClipAtBeat(state.project.clips, action.clipId, action.splitBeat);
      if (splitResult === state.project.clips) return state;
      return commitProjectChange(
        state,
        { ...state.project, clips: splitResult },
        'Split clip'
      );
    }

    case 'DUPLICATE_CLIP': {
      const { clips, duplicatedId } = duplicateClipEntity(state.project.clips, action.clipId);
      if (!duplicatedId) return state;
      return commitProjectChange(
        state,
        { ...state.project, clips },
        'Duplicate clip',
        { kind: 'clip', clipId: duplicatedId }
      );
    }

    case 'DELETE_CLIP': {
      const nextClips = state.project.clips.filter((c) => c.id !== action.clipId);
      const nextSelection: SelectionTarget =
        (state.selection.kind === 'clip' || state.selection.kind === 'note') &&
        state.selection.clipId === action.clipId
          ? { kind: 'none' }
          : state.selection;
      return commitProjectChange(
        state,
        { ...state.project, clips: nextClips },
        'Delete clip',
        nextSelection
      );
    }

    case 'ADD_MIDI_NOTE': {
      const noteId = `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newNote: MidiNote = { id: noteId, ...action.note };
      const nextClips = state.project.clips.map((c) =>
        c.id === action.clipId ? { ...c, notes: [...c.notes, newNote] } : c
      );
      return commitProjectChange(
        state,
        { ...state.project, clips: nextClips },
        'Add MIDI note',
        { kind: 'note', clipId: action.clipId, noteId }
      );
    }

    case 'UPDATE_MIDI_NOTE': {
      const nextClips = state.project.clips.map((c) =>
        c.id === action.clipId
          ? {
              ...c,
              notes: c.notes.map((n) => (n.id === action.noteId ? { ...n, ...action.patch } : n)),
            }
          : c
      );
      return commitProjectChange(
        state,
        { ...state.project, clips: nextClips },
        'Edit MIDI note'
      );
    }

    case 'DELETE_MIDI_NOTE': {
      const nextClips = state.project.clips.map((c) =>
        c.id === action.clipId
          ? { ...c, notes: c.notes.filter((n) => n.id !== action.noteId) }
          : c
      );
      return commitProjectChange(
        state,
        { ...state.project, clips: nextClips },
        'Delete MIDI note',
        { kind: 'clip', clipId: action.clipId }
      );
    }

    case 'QUANTIZE_CLIP_NOTES': {
      const nextClips = state.project.clips.map((c) =>
        c.id === action.clipId
          ? { ...c, notes: quantizeMidiNotes(c.notes, state.project.snap) }
          : c
      );
      return commitProjectChange(
        state,
        { ...state.project, clips: nextClips },
        'Quantize MIDI notes'
      );
    }

    case 'TRANSPOSE_CLIP_NOTES': {
      const nextClips = state.project.clips.map((c) =>
        c.id === action.clipId
          ? { ...c, notes: transposeMidiNotes(c.notes, action.semitones) }
          : c
      );
      return commitProjectChange(
        state,
        { ...state.project, clips: nextClips },
        `Transpose ${action.semitones > 0 ? `+${action.semitones}` : action.semitones} st`
      );
    }

    case 'SET_ACTIVE_PATTERN': {
      return {
        ...state,
        project: { ...state.project, activePatternId: action.patternId },
      };
    }

    case 'ADD_PATTERN': {
      const patId = `pat-${Date.now()}`;
      const num = state.project.patterns.length + 1;
      const basePattern = state.project.patterns[0];
      const channels = (basePattern?.channels ?? []).map((ch) => ({
        ...ch,
        id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        steps: Array(16).fill(false),
        velocities: Array(16).fill(100),
      }));
      return commitProjectChange(
        state,
        {
          ...state.project,
          activePatternId: patId,
          patterns: [
            ...state.project.patterns,
            {
              id: patId,
              name: action.name?.trim() || `Pattern ${num}`,
              stepCount: 16,
              swing: 0,
              channels,
            },
          ],
        },
        `Create Pattern ${num}`
      );
    }

    case 'TOGGLE_STEP': {
      const nextPatterns = state.project.patterns.map((p) =>
        p.id === action.patternId ? togglePatternStep(p, action.channelId, action.stepIndex) : p
      );
      return commitProjectChange(
        state,
        { ...state.project, patterns: nextPatterns },
        'Toggle step'
      );
    }

    case 'SET_STEP_VELOCITY': {
      const nextPatterns = state.project.patterns.map((p) =>
        p.id === action.patternId
          ? setPatternStepVelocity(p, action.channelId, action.stepIndex, action.velocity)
          : p
      );
      return commitProjectChange(
        state,
        { ...state.project, patterns: nextPatterns },
        'Adjust step velocity'
      );
    }

    case 'SET_PATTERN_SWING': {
      const clamped = Math.max(0, Math.min(100, action.swing));
      const nextPatterns = state.project.patterns.map((p) =>
        p.id === action.patternId ? { ...p, swing: clamped } : p
      );
      return commitProjectChange(
        state,
        { ...state.project, patterns: nextPatterns },
        `Set swing ${clamped}%`
      );
    }

    case 'ADD_STEP_CHANNEL': {
      const nextPatterns = state.project.patterns.map((p) =>
        p.id === action.patternId
          ? {
              ...p,
              channels: [
                ...p.channels,
                {
                  id: `sc-${Date.now()}`,
                  name: action.name.trim() || 'Perc Channel',
                  color: '#EC4899',
                  instrumentFamily: 'Sampler',
                  volume: 82,
                  pan: 0,
                  muted: false,
                  solo: false,
                  steps: Array(p.stepCount).fill(false),
                  velocities: Array(p.stepCount).fill(100),
                },
              ],
            }
          : p
      );
      return commitProjectChange(
        state,
        { ...state.project, patterns: nextPatterns },
        `Add step channel ${action.name}`
      );
    }

    case 'TOGGLE_STEP_CHANNEL_MUTE': {
      const nextPatterns = state.project.patterns.map((p) =>
        p.id === action.patternId
          ? {
              ...p,
              channels: p.channels.map((c) =>
                c.id === action.channelId ? { ...c, muted: !c.muted } : c
              ),
            }
          : p
      );
      return commitProjectChange(
        state,
        { ...state.project, patterns: nextPatterns },
        'Toggle channel mute'
      );
    }

    case 'ADD_EFFECT_SLOT': {
      const newSlot: MixerEffectSlot = {
        id: `fx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        pluginId: action.pluginId,
        name: action.name,
        category: action.category,
        bypassed: false,
        mix: 100,
        params: { amount: 50 },
        implementationStatus: 'prototype-m1',
      };
      if (action.targetTrackId === 'master') {
        return commitProjectChange(
          state,
          { ...state.project, masterInserts: [...state.project.masterInserts, newSlot] },
          `Add ${action.name} to Master`,
          { kind: 'effect', trackId: 'master', slotId: newSlot.id }
        );
      }
      const nextTracks = state.project.tracks.map((t) =>
        t.id === action.targetTrackId ? { ...t, inserts: [...t.inserts, newSlot] } : t
      );
      return commitProjectChange(
        state,
        { ...state.project, tracks: nextTracks },
        `Add ${action.name}`,
        { kind: 'effect', trackId: action.targetTrackId, slotId: newSlot.id }
      );
    }

    case 'TOGGLE_EFFECT_BYPASS': {
      if (action.targetTrackId === 'master') {
        return commitProjectChange(
          state,
          {
            ...state.project,
            masterInserts: state.project.masterInserts.map((s) =>
              s.id === action.slotId ? { ...s, bypassed: !s.bypassed } : s
            ),
          },
          'Toggle effect bypass'
        );
      }
      const nextTracks = state.project.tracks.map((t) =>
        t.id === action.targetTrackId
          ? {
              ...t,
              inserts: t.inserts.map((s) =>
                s.id === action.slotId ? { ...s, bypassed: !s.bypassed } : s
              ),
            }
          : t
      );
      return commitProjectChange(
        state,
        { ...state.project, tracks: nextTracks },
        'Toggle effect bypass'
      );
    }

    case 'UPDATE_EFFECT_MIX': {
      const clamped = Math.max(0, Math.min(100, action.mix));
      if (action.targetTrackId === 'master') {
        return commitProjectChange(
          state,
          {
            ...state.project,
            masterInserts: state.project.masterInserts.map((s) =>
              s.id === action.slotId ? { ...s, mix: clamped } : s
            ),
          },
          'Adjust effect mix'
        );
      }
      const nextTracks = state.project.tracks.map((t) =>
        t.id === action.targetTrackId
          ? {
              ...t,
              inserts: t.inserts.map((s) =>
                s.id === action.slotId ? { ...s, mix: clamped } : s
              ),
            }
          : t
      );
      return commitProjectChange(
        state,
        { ...state.project, tracks: nextTracks },
        'Adjust effect mix'
      );
    }

    case 'REMOVE_EFFECT_SLOT': {
      if (action.targetTrackId === 'master') {
        return commitProjectChange(
          state,
          {
            ...state.project,
            masterInserts: state.project.masterInserts.filter((s) => s.id !== action.slotId),
          },
          'Remove effect'
        );
      }
      const nextTracks = state.project.tracks.map((t) =>
        t.id === action.targetTrackId
          ? { ...t, inserts: t.inserts.filter((s) => s.id !== action.slotId) }
          : t
      );
      return commitProjectChange(
        state,
        { ...state.project, tracks: nextTracks },
        'Remove effect'
      );
    }

    case 'SET_MASTER_VOLUME': {
      return commitProjectChange(
        state,
        { ...state.project, masterVolumeDb: action.volumeDb },
        'Adjust master fader'
      );
    }

    case 'ADD_MARKER': {
      const marker = {
        id: `mk-${Date.now()}`,
        name: action.name.trim() || 'Section',
        beat: Math.max(0, action.beat),
        color: '#8B5CF6',
      };
      return commitProjectChange(
        state,
        { ...state.project, markers: [...state.project.markers, marker] },
        `Add marker ${marker.name}`
      );
    }

    case 'ADD_FROM_BROWSER': {
      const { item } = action;
      if (item.category === 'projects') {
        const demo = createStarterDemoProject();
        return commitProjectChange(state, demo, 'Load Starter Demo');
      }
      if (item.category === 'effects') {
        const sel = state.selection;
        const targetTrackId =
          sel.kind === 'track'
            ? sel.trackId
            : sel.kind === 'clip' || sel.kind === 'note'
              ? state.project.clips.find((c) => c.id === sel.clipId)?.trackId ?? 'master'
              : state.project.tracks[0]?.id ?? 'master';
        const category = item.tags.includes('Vocal')
          ? 'vocal'
          : item.tags.includes('EQ')
            ? 'eq'
            : item.tags.includes('Dynamics')
              ? 'dynamics'
              : 'space';
        const newSlot: MixerEffectSlot = {
          id: `fx-${Date.now()}`,
          pluginId: item.id,
          name: item.name,
          category,
          bypassed: false,
          mix: 100,
          params: { amount: 50 },
          implementationStatus: 'prototype-m1',
        };
        if (targetTrackId === 'master') {
          return commitProjectChange(
            state,
            { ...state.project, masterInserts: [...state.project.masterInserts, newSlot] },
            `Add ${item.name} to Master`
          );
        }
        return commitProjectChange(
          state,
          {
            ...state.project,
            tracks: state.project.tracks.map((t) =>
              t.id === targetTrackId ? { ...t, inserts: [...t.inserts, newSlot] } : t
            ),
          },
          `Load effect ${item.name}`
        );
      }

      const newTrack = createTrackEntity(
        state.project.tracks,
        item.defaultTrackType ?? 'instrument',
        item.name,
        item.defaultColor
      );
      newTrack.instrumentName = item.name;
      const starterClip = createClipEntity(
        newTrack,
        snapBeat(state.playheadBeat, state.project.snap),
        4,
        item.name,
        item.category === 'patterns' ? state.project.activePatternId : undefined
      );
      return commitProjectChange(
        state,
        {
          ...state.project,
          tracks: [...state.project.tracks, newTrack],
          clips: [...state.project.clips, starterClip],
        },
        `Add ${item.name}`,
        { kind: 'clip', clipId: starterClip.id }
      );
    }

    case 'LOAD_PROJECT': {
      return {
        project: action.project,
        past: action.resetHistory ? [] : state.past,
        future: [],
        selection: action.project.clips[0]
          ? { kind: 'clip', clipId: action.project.clips[0].id }
          : { kind: 'none' },
        transportStatus: 'stopped',
        playheadBeat: 0,
        lastSavedAt: new Date().toISOString(),
      };
    }

    case 'NEW_BLANK_PROJECT': {
      const blank = createBlankProject(action.name);
      return createInitialDawState(blank);
    }

    case 'LOAD_STARTER_DEMO': {
      return createInitialDawState(createStarterDemoProject());
    }

    case 'MARK_SAVED': {
      return { ...state, lastSavedAt: action.timestamp };
    }

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      const nextPast = state.past.slice(0, -1);
      const nextFuture = [{ project: state.project, label: previous.label }, ...state.future];
      return {
        ...state,
        project: previous.project,
        past: nextPast,
        future: nextFuture,
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const [next, ...restFuture] = state.future;
      const nextPast = [...state.past, { project: state.project, label: next.label }];
      return {
        ...state,
        project: next.project,
        past: nextPast,
        future: restFuture,
      };
    }

    default:
      return state;
  }
}

export const DEFAULT_LAYOUT_PREFS: WorkspaceLayoutPrefs = {
  showBrowser: true,
  showInspector: true,
  showBottomPanel: true,
  activeWorkspace: 'arrange',
  activeBottomTab: 'piano-roll',
  browserWidth: 248,
  inspectorWidth: 272,
  bottomPanelHeight: 270,
  timelineZoomPxPerBeat: 48,
  mixerViewMode: 'chain',
};
