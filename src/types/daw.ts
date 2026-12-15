export type TrackType = 'instrument' | 'audio' | 'midi' | 'bus';

export type WorkspaceMode = 'create' | 'arrange' | 'record' | 'mix' | 'master';

export type BottomEditorTab = 'piano-roll' | 'step-sequencer' | 'mixer' | 'vocal-preview' | 'capture-preview';

export type SnapDivision = '1/1' | '1/2' | '1/4' | '1/8' | '1/16' | 'off';

export type TransportStatus = 'stopped' | 'playing' | 'paused' | 'recording';

export interface TimeSignature {
  numerator: number;
  denominator: number;
}

export interface MidiNote {
  id: string;
  pitch: number; // MIDI note 0..127 (e.g. 60 = C4)
  startBeat: number; // relative to clip start
  durationBeats: number;
  velocity: number; // 1..127
}

export interface Clip {
  id: string;
  trackId: string;
  name: string;
  type: 'midi' | 'audio' | 'pattern';
  startBeat: number;
  durationBeats: number;
  color: string;
  muted: boolean;
  gainDb: number;
  fadeInBeats: number;
  fadeOutBeats: number;
  notes: MidiNote[];
  patternId?: string;
  waveformSeed?: number[];
}

export interface MixerEffectSlot {
  id: string;
  pluginId: string;
  name: string;
  category: 'eq' | 'dynamics' | 'modulation' | 'space' | 'vocal' | 'utility';
  bypassed: boolean;
  mix: number; // 0..100
  params: Record<string, number>;
  implementationStatus: 'prototype-m1' | 'planned-m2' | 'native-future';
}

export interface Track {
  id: string;
  name: string;
  type: TrackType;
  color: string;
  instrumentName?: string;
  muted: boolean;
  solo: boolean;
  armed: boolean;
  volumeDb: number; // -60 to +6 dB
  pan: number; // -100 (L) to +100 (R)
  inputSource: string;
  outputBus: string;
  inserts: MixerEffectSlot[];
}

export interface StepChannel {
  id: string;
  name: string;
  color: string;
  instrumentFamily: string;
  volume: number; // 0..100
  pan: number; // -50..50
  muted: boolean;
  solo: boolean;
  steps: boolean[]; // length 16 or 32
  velocities: number[]; // 1..127 per step
}

export interface Pattern {
  id: string;
  name: string;
  stepCount: 16 | 32;
  swing: number; // 0..100
  channels: StepChannel[];
}

export interface Marker {
  id: string;
  name: string;
  beat: number;
  color: string;
}

export interface ProjectMetadata {
  schemaVersion: '1.0.0';
  isStarterDemo: boolean;
  createdAt: string;
  updatedAt: string;
  notes: string;
  sampleRate: 44100 | 48000 | 96000;
}

export interface Project {
  id: string;
  name: string;
  tempo: number;
  timeSignature: TimeSignature;
  loopEnabled: boolean;
  loopStartBeat: number;
  loopEndBeat: number;
  metronomeEnabled: boolean;
  countInBars: 0 | 1 | 2;
  snap: SnapDivision;
  masterVolumeDb: number;
  masterInserts: MixerEffectSlot[];
  tracks: Track[];
  clips: Clip[];
  patterns: Pattern[];
  activePatternId: string;
  markers: Marker[];
  metadata: ProjectMetadata;
}

export type SelectionTarget =
  | { kind: 'none' }
  | { kind: 'track'; trackId: string }
  | { kind: 'clip'; clipId: string }
  | { kind: 'note'; clipId: string; noteId: string }
  | { kind: 'effect'; trackId: string | 'master'; slotId: string };

export type BrowserCategory =
  | 'all'
  | 'instruments'
  | 'effects'
  | 'samples'
  | 'patterns'
  | 'projects';

export interface BrowserItem {
  id: string;
  name: string;
  category: Exclude<BrowserCategory, 'all'>;
  tags: string[];
  subtitle: string;
  implementationStatus: 'available-m1' | 'prototype-m2' | 'native-future';
  defaultTrackType?: TrackType;
  defaultColor?: string;
}

export interface WorkspaceLayoutPrefs {
  showBrowser: boolean;
  showInspector: boolean;
  showBottomPanel: boolean;
  activeWorkspace: WorkspaceMode;
  activeBottomTab: BottomEditorTab;
  browserWidth: number;
  inspectorWidth: number;
  bottomPanelHeight: number;
  timelineZoomPxPerBeat: number;
  mixerViewMode: 'chain' | 'routing';
}

// =====================================================================
// Architecture Interfaces for Future Milestones (M2 - M7)
// Explicitly typed extension points; not active DSP in Milestone 1.
// =====================================================================

export interface AudioEngineAdapter {
  readonly engineId: string;
  readonly environment: 'browser-prototype' | 'desktop-native' | 'mobile-native';
  readonly audioProcessingActive: boolean;
  getLatencyMs(): number;
  setTransportPlaying(playing: boolean, beatPosition: number): void;
  getTrackPeakDb(trackId: string): number | null;
}

export interface PluginHostDescriptor {
  packageFormat: '.grapepx (provisional)';
  supportsVst3Bridge: boolean;
  supportsAudioWorklet: boolean;
  sandboxingRequired: boolean;
}

export interface VocalChoirPlan {
  sourceClipId: string;
  keyScale: string;
  voiceRoles: Array<'lead' | 'upper-harmony' | 'lower-harmony' | 'octave-up' | 'unison-double' | 'call-response'>;
  humanizeTimingMs: number;
  humanizePitchCents: number;
  formantShiftSemitones: number;
}

export interface PluginCaptureConfig {
  sourcePluginName: string;
  lowNote: number;
  highNote: number;
  noteSpacingSemitones: 1 | 2 | 3 | 6;
  velocityLayers: number;
  roundRobins: number;
  holdSeconds: number;
  releaseTailSeconds: number;
  captureMode: 'dry' | 'wet';
}
