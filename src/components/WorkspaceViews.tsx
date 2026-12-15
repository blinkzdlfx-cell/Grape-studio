import React, { useState } from 'react';
import { Mic, Sliders, Download, Layers, Cpu, AlertCircle } from 'lucide-react';
import type { Project, Track, VocalChoirPlan, PluginCaptureConfig } from '../types/daw';

export const RecordSetupView: React.FC<{
  project: Project;
  onUpdateTrack: (trackId: string, patch: Partial<Track>) => void;
}> = ({ project, onUpdateTrack }) => {
  return (
    <div className="flex-1 overflow-auto p-5 bg-[#0E0E12]">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#22222E] pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <Mic className="w-5 h-5 text-rose-400" />
              <span>Recording & Input Matrix</span>
            </h2>
            <p className="text-xs text-[#9494AC] mt-1">
              Arm tracks and configure count-in / input assignments. Live browser microphone recording and take comping activate in Milestone 3.
            </p>
          </div>
          <div className="text-xs font-mono-tabular text-[#A4A4BA]">
            Sample Rate: {project.metadata.sampleRate} Hz · Count-in: {project.countInBars} bar
          </div>
        </div>

        <div className="rounded-lg border border-[#262634] bg-[#14141C] overflow-hidden">
          <div className="grid grid-cols-12 px-4 py-2.5 border-b border-[#22222E] text-[11px] font-semibold text-[#8A8AA2]">
            <div className="col-span-4">Track</div>
            <div className="col-span-4">Input Source</div>
            <div className="col-span-2">Output</div>
            <div className="col-span-2 text-right">Record Arm</div>
          </div>
          {project.tracks.map((t) => (
            <div
              key={t.id}
              className="grid grid-cols-12 items-center px-4 py-2.5 border-b border-[#1E1E28] last:border-b-0 text-xs"
            >
              <div className="col-span-4 flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: t.color }} />
                <span className="font-medium text-white truncate">{t.name}</span>
              </div>
              <div className="col-span-4 text-[#B4B4C8] truncate">{t.inputSource}</div>
              <div className="col-span-2 text-[#8E8EA6] truncate">{t.outputBus}</div>
              <div className="col-span-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => onUpdateTrack(t.id, { armed: !t.armed })}
                  className={`px-3 py-1 rounded text-xs font-medium ${
                    t.armed
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#1F1F2B] text-[#A2A2B8] hover:text-white'
                  }`}
                >
                  {t.armed ? 'Armed' : 'Arm'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const MasterExportView: React.FC<{
  project: Project;
  onExportJson: () => void;
  onSetMasterVolume: (vol: number) => void;
}> = ({ project, onExportJson, onSetMasterVolume }) => {
  return (
    <div className="flex-1 overflow-auto p-5 bg-[#0E0E12]">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#22222E] pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-violet-400" />
              <span>Master & Delivery</span>
            </h2>
            <p className="text-xs text-[#9494AC] mt-1">
              Manage master bus level and project export. Offline WAV/FLAC audio rendering will be enabled once the Milestone 2/4 audio engine is active.
            </p>
          </div>
          <button
            type="button"
            onClick={onExportJson}
            className="px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Export Project JSON</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-[#14141C] border border-[#262634] space-y-3">
            <h3 className="text-sm font-semibold text-white">Master Output Chain</h3>
            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-[#8E8EA6]">Master Fader</span>
                <span className="font-mono-tabular text-white">{project.masterVolumeDb.toFixed(1)} dB</span>
              </div>
              <input
                type="range"
                min={-60}
                max={6}
                step={0.5}
                value={project.masterVolumeDb}
                onChange={(e) => onSetMasterVolume(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
            </label>
            <div className="space-y-1.5 pt-2">
              <div className="text-[11px] text-[#8A8AA2]">Active Master Inserts</div>
              {project.masterInserts.length === 0 ? (
                <div className="text-xs text-[#6E6E84]">No master plugins inserted.</div>
              ) : (
                project.masterInserts.map((fx) => (
                  <div
                    key={fx.id}
                    className="px-2.5 py-1.5 rounded bg-[#1B1B26] border border-[#282836] flex justify-between text-xs"
                  >
                    <span className="text-[#EAEAF4]">{fx.name}</span>
                    <span className="text-[#8E8EA6]">{fx.bypassed ? 'Bypassed' : `${fx.mix}% Mix`}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#14141C] border border-[#262634] space-y-3">
            <h3 className="text-sm font-semibold text-white">Export Format Availability</h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-[#20202C]">
                <span className="text-white">Grape Studio Project (.json)</span>
                <span className="text-emerald-400 font-medium">Available Now</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[#20202C]">
                <span className="text-[#A4A4BA]">Stereo WAV / Stems Render</span>
                <span className="text-[#7E7E96]">Pending M2/M4 Engine</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[#20202C]">
                <span className="text-[#A4A4BA]">Standard MIDI File (.mid)</span>
                <span className="text-[#7E7E96]">Planned M2</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#A4A4BA]">FLAC / MP3 Delivery</span>
                <span className="text-[#7E7E96]">Native Codec (M8)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const VocalSuitePreview: React.FC = () => {
  const [plan, setPlan] = useState<VocalChoirPlan>({
    sourceClipId: 'clip-vocal-1',
    keyScale: 'F Minor',
    voiceRoles: ['lead', 'upper-harmony', 'lower-harmony', 'unison-double'],
    humanizeTimingMs: 14,
    humanizePitchCents: 11,
    formantShiftSemitones: 0,
  });

  const toggleRole = (role: VocalChoirPlan['voiceRoles'][number]) => {
    setPlan((prev) => ({
      ...prev,
      voiceRoles: prev.voiceRoles.includes(role)
        ? prev.voiceRoles.filter((r) => r !== role)
        : [...prev.voiceRoles, role],
    }));
  };

  return (
    <div className="h-full overflow-auto p-4 bg-[#0E0E12] text-xs">
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#22222E]">
          <div>
            <h3 className="font-display text-sm font-semibold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-rose-400" />
              <span>Vocal Studio & Choir Builder — Architecture Preview (Milestone 7)</span>
            </h3>
            <p className="text-[11px] text-[#8E8EA6] mt-0.5">
              Interactive planning layout for Vocal Choir Builder + Manual Harmony Note Lanes. Audio pitch/formant DSP is not active in Milestone 1.
            </p>
          </div>
          <span className="text-[11px] text-amber-300 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Preview Spec Only</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3 rounded-lg bg-[#14141C] border border-[#262634] space-y-2.5">
            <div className="font-semibold text-[#EAEAF4]">1. Choir Voice Roles</div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'lead',
                  'upper-harmony',
                  'lower-harmony',
                  'octave-up',
                  'unison-double',
                  'call-response',
                ] as const
              ).map((role) => {
                const active = plan.voiceRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleRole(role)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium capitalize ${
                      active ? 'bg-rose-600 text-white' : 'bg-[#1D1D28] text-[#9898B0]'
                    }`}
                  >
                    {role.replace('-', ' ')}
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-[#7E7E96]">
              Selected lanes: {plan.voiceRoles.length} · Note: DSP layering supplements but never replaces real recorded multi-takes.
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#14141C] border border-[#262634] space-y-2.5">
            <div className="font-semibold text-[#EAEAF4]">2. Controlled Humanization</div>
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#8A8AA2]">Timing Spread</span>
                <span className="font-mono-tabular text-white">±{plan.humanizeTimingMs} ms</span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                value={plan.humanizeTimingMs}
                onChange={(e) => setPlan({ ...plan, humanizeTimingMs: Number(e.target.value) })}
                className="w-full accent-rose-500"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#8A8AA2]">Pitch Drift</span>
                <span className="font-mono-tabular text-white">±{plan.humanizePitchCents} cents</span>
              </div>
              <input
                type="range"
                min={0}
                max={35}
                value={plan.humanizePitchCents}
                onChange={(e) => setPlan({ ...plan, humanizePitchCents: Number(e.target.value) })}
                className="w-full accent-rose-500"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CaptureConvertPreview: React.FC = () => {
  const [config, setConfig] = useState<PluginCaptureConfig>({
    sourcePluginName: 'External Polysynth (Desktop Bridge)',
    lowNote: 36,
    highNote: 84,
    noteSpacingSemitones: 3,
    velocityLayers: 3,
    roundRobins: 2,
    holdSeconds: 2.5,
    releaseTailSeconds: 1.2,
    captureMode: 'dry',
  });

  const noteCount = Math.floor((config.highNote - config.lowNote) / config.noteSpacingSemitones) + 1;
  const totalSamples = noteCount * config.velocityLayers * config.roundRobins;
  const estSeconds = Math.round(totalSamples * (config.holdSeconds + config.releaseTailSeconds));
  const estMb = Math.round((totalSamples * (config.holdSeconds + config.releaseTailSeconds) * 48000 * 6) / (1024 * 1024));

  return (
    <div className="h-full overflow-auto p-4 bg-[#0E0E12] text-xs">
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#22222E]">
          <div>
            <h3 className="font-display text-sm font-semibold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-sky-400" />
              <span>Plugin Capture & Convert — Architecture Preview (Milestone 6)</span>
            </h3>
            <p className="text-[11px] text-[#8E8EA6] mt-0.5">
              Plan key zones, velocity layers, and round-robins to sample authorized external instruments into native packages. Requires native host bridge (M4–M6).
            </p>
          </div>
          <span className="text-[11px] text-amber-300 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Calculator & Spec Only</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="p-3 rounded-lg bg-[#14141C] border border-[#262634] space-y-1.5">
            <span className="text-[11px] text-[#8A8AA2]">Key Spacing</span>
            <select
              value={config.noteSpacingSemitones}
              onChange={(e) =>
                setConfig({
                  ...config,
                  noteSpacingSemitones: Number(e.target.value) as 1 | 2 | 3 | 6,
                })
              }
              className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 text-white"
            >
              <option value={1}>Every Semitone (Highest Fidelity)</option>
              <option value={2}>Every 2 Semitones</option>
              <option value={3}>Minor 3rds (3 Semitones)</option>
              <option value={6}>Tritones (6 Semitones)</option>
            </select>
          </label>

          <label className="p-3 rounded-lg bg-[#14141C] border border-[#262634] space-y-1.5">
            <span className="text-[11px] text-[#8A8AA2]">Velocity Layers ({config.velocityLayers})</span>
            <input
              type="range"
              min={1}
              max={6}
              value={config.velocityLayers}
              onChange={(e) => setConfig({ ...config, velocityLayers: Number(e.target.value) })}
              className="w-full accent-sky-500"
            />
          </label>

          <div className="p-3 rounded-lg bg-[#14141C] border border-[#262634] space-y-1">
            <div className="text-[11px] text-[#8A8AA2]">Estimated Capture Output</div>
            <div className="font-mono-tabular text-sm font-semibold text-white">
              {totalSamples} samples · ~{estMb} MB
            </div>
            <div className="font-mono-tabular text-[11px] text-[#8E8EA6]">
              Est. render time: {Math.floor(estSeconds / 60)}m {estSeconds % 60}s
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
