import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBarsBeatsTicks,
  formatTimecode,
  midiPitchToLabel,
  quantizeMidiNotes,
  snapBeat,
  splitClipAtBeat,
  transposeMidiNotes,
  validateProjectImport,
} from './dawLogic';
import { createInitialDawState, dawReducer } from './dawReducer';
import { createStarterDemoProject } from '../data/starterProject';

test('formatBarsBeatsTicks formats 4/4 beats and ticks accurately', () => {
  assert.equal(formatBarsBeatsTicks(0, { numerator: 4, denominator: 4 }), '001:01:000');
  assert.equal(formatBarsBeatsTicks(1.5, { numerator: 4, denominator: 4 }), '001:02:240');
  assert.equal(formatBarsBeatsTicks(4, { numerator: 4, denominator: 4 }), '002:01:000');
  assert.equal(formatBarsBeatsTicks(6, { numerator: 3, denominator: 4 }), '003:01:000');
});

test('formatTimecode computes MM:SS.cc from tempo and beat', () => {
  assert.equal(formatTimecode(0, 120), '00:00.00');
  assert.equal(formatTimecode(120, 120), '01:00.00');
  assert.equal(formatTimecode(2, 120), '00:01.00');
});

test('snapBeat and midiPitchToLabel handle edge cases', () => {
  assert.equal(snapBeat(1.37, '1/4'), 1);
  assert.equal(snapBeat(1.37, '1/8'), 1.5);
  assert.equal(snapBeat(-2, '1/4'), 0);
  assert.equal(midiPitchToLabel(60), 'C4');
  assert.equal(midiPitchToLabel(69), 'A4');
  assert.equal(midiPitchToLabel(200), 'G9');
});

test('splitClipAtBeat divides clip and its MIDI notes accurately', () => {
  const project = createStarterDemoProject();
  const keysClip = project.clips.find((c) => c.id === 'clip-keys-1');
  assert.ok(keysClip);

  const splitResult = splitClipAtBeat(project.clips, 'clip-keys-1', 8);
  assert.equal(splitResult.length, project.clips.length + 1);

  const left = splitResult.find((c) => c.id === 'clip-keys-1');
  const right = splitResult.find((c) => c.name === 'F Minor 9th Progression (2)');
  assert.ok(left && right);
  assert.equal(left.durationBeats, 8);
  assert.equal(right.startBeat, 8);
  assert.equal(right.durationBeats, 8);
  assert.ok(left.notes.every((n) => n.startBeat < 8));
  assert.ok(right.notes.every((n) => n.startBeat >= 0));
});

test('quantizeMidiNotes and transposeMidiNotes transform notes safely', () => {
  const notes = [
    { id: 'n1', pitch: 60, startBeat: 0.14, durationBeats: 0.5, velocity: 100 },
    { id: 'n2', pitch: 126, startBeat: 1.88, durationBeats: 0.5, velocity: 90 },
  ];
  const quantized = quantizeMidiNotes(notes, '1/4');
  assert.equal(quantized[0].startBeat, 0);
  assert.equal(quantized[1].startBeat, 2);

  const transposed = transposeMidiNotes(notes, 4);
  assert.equal(transposed[0].pitch, 64);
  assert.equal(transposed[1].pitch, 127);
});

test('dawReducer supports track/clip mutations and multi-step undo/redo', () => {
  let state = createInitialDawState();
  const initialTrackCount = state.project.tracks.length;

  state = dawReducer(state, { type: 'ADD_TRACK', trackType: 'instrument', name: 'Lead Pluck' });
  assert.equal(state.project.tracks.length, initialTrackCount + 1);
  const addedTrack = state.project.tracks[state.project.tracks.length - 1];
  assert.equal(addedTrack.name, 'Lead Pluck');

  state = dawReducer(state, { type: 'ADD_CLIP', trackId: addedTrack.id, startBeat: 4, durationBeats: 4 });
  assert.equal(state.project.clips.some((c) => c.trackId === addedTrack.id), true);

  state = dawReducer(state, { type: 'UNDO' });
  assert.equal(state.project.clips.some((c) => c.trackId === addedTrack.id), false);

  state = dawReducer(state, { type: 'UNDO' });
  assert.equal(state.project.tracks.length, initialTrackCount);

  state = dawReducer(state, { type: 'REDO' });
  assert.equal(state.project.tracks.length, initialTrackCount + 1);

  // New edit clears redo stack
  state = dawReducer(state, { type: 'SET_TEMPO', tempo: 124 });
  assert.equal(state.project.tempo, 124);
  assert.equal(state.future.length, 0);
});

test('validateProjectImport accepts valid project and rejects malformed files', () => {
  const demo = createStarterDemoProject();
  const valid = validateProjectImport(JSON.parse(JSON.stringify(demo)));
  assert.equal(valid.ok, true);

  const badTempo = validateProjectImport({ ...demo, tempo: 999 });
  assert.equal(badTempo.ok, false);

  const missingTracks = validateProjectImport({ name: 'Broken', tempo: 120 });
  assert.equal(missingTracks.ok, false);
});
