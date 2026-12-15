import React, { useState } from 'react';
import { Plus, VolumeX, ArrowUpRight } from 'lucide-react';
import type { Project, TransportStatus } from '../types/daw';

interface StepSequencerProps {
  project: Project;
  playheadBeat: number;
  transportStatus: TransportStatus;
  onSelectPattern: (patternId: string) => void;
  onAddPattern: () => void;
  onToggleStep: (patternId: string, channelId: string, stepIndex: number) => void;
  onSetStepVelocity: (patternId: string, channelId: string, stepIndex: number, velocity: number) => void;
  onSetSwing: (patternId: string, swing: number) => void;
  onAddChannel: (patternId: string, name: string) => void;
  onToggleChannelMute: (patternId: string, channelId: string) => void;
  onPlacePatternOnTimeline: (patternId: string) => void;
}

export const StepSequencer: React.FC<StepSequencerProps> = ({
  project,
  playheadBeat,
  transportStatus,
  onSelectPattern,
  onAddPattern,
  onToggleStep,
  onSetStepVelocity,
  onSetSwing,
  onAddChannel,
  onToggleChannelMute,
  onPlacePatternOnTimeline,
}) => {
  const [newChannelName, setNewChannelName] = useState('');
  const [selectedStep, setSelectedStep] = useState<{ channelId: string; stepIndex: number } | null>(
    null
  );

  const activePattern =
    project.patterns.find((p) => p.id === project.activePatternId) ?? project.patterns[0];

  if (!activePattern) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-[#8A8AA2]">
        No step patterns available.
      </div>
    );
  }

  const currentStepIdx =
    transportStatus === 'playing' || transportStatus === 'recording'
      ? Math.floor(playheadBeat * 4) % activePattern.stepCount
      : -1;

  const selectedChannelObj = selectedStep
    ? activePattern.channels.find((c) => c.id === selectedStep.channelId)
    : undefined;

  return (
    <div className="h-full flex flex-col bg-[#0E0E12] min-h-0">
      {/* Sequencer Controls Bar */}
      <div className="h-9 shrink-0 px-3 flex items-center justify-between gap-2 bg-[#14141C] border-b border-[#242430] text-xs overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Active step pattern"
            value={activePattern.id}
            onChange={(e) => onSelectPattern(e.target.value)}
            className="bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 text-xs text-white focus:outline-none"
          >
            {project.patterns.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#181822]">
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onAddPattern}
            className="px-2 py-1 rounded bg-[#1E1E28] hover:bg-[#282836] text-[#DCDCEC] flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3 h-3" />
            <span>New Pattern</span>
          </button>

          <label className="hidden sm:flex items-center gap-2 ml-2">
            <span className="text-[#86869E]">Swing</span>
            <input
              type="range"
              aria-label="Pattern swing"
              min={0}
              max={100}
              value={activePattern.swing}
              onChange={(e) => onSetSwing(activePattern.id, Number(e.target.value))}
              className="w-20 accent-violet-500"
            />
            <span className="font-mono-tabular text-[#D4D4E4] w-8">{activePattern.swing}%</span>
          </label>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newChannelName.trim()) return;
              onAddChannel(activePattern.id, newChannelName.trim());
              setNewChannelName('');
            }}
            className="hidden md:flex items-center gap-1"
          >
            <input
              type="text"
              aria-label="New drum channel name"
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
              placeholder="New drum slot..."
              className="w-28 bg-[#0E0E12] border border-[#2A2A38] rounded px-2 py-1 text-xs text-white placeholder-[#68687E]"
            />
            <button
              type="submit"
              className="px-2 py-1 rounded bg-[#1E1E28] hover:bg-[#2A2A38] text-[#E4E4EE]"
            >
              Add
            </button>
          </form>

          <button
            type="button"
            onClick={() => onPlacePatternOnTimeline(activePattern.id)}
            className="px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 text-white font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Place on Timeline</span>
          </button>
        </div>
      </div>

      {/* Step Grid */}
      <div className="flex-1 overflow-auto p-3 space-y-2">
        {activePattern.channels.map((ch) => (
          <div
            key={ch.id}
            className={`flex items-center gap-2.5 min-w-[680px] p-1.5 rounded-md bg-[#14141B] border border-[#20202C] ${
              ch.muted ? 'opacity-50' : ''
            }`}
          >
            {/* Channel Info */}
            <div className="w-40 shrink-0 flex items-center justify-between gap-2 pr-1">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2 h-6 rounded-sm shrink-0"
                  style={{ backgroundColor: ch.color }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#ECECF4] truncate">{ch.name}</div>
                  <div className="text-[10px] text-[#7D7D94] truncate">{ch.instrumentFamily}</div>
                </div>
              </div>
              <button
                type="button"
                aria-label={`Mute step channel ${ch.name}`}
                aria-pressed={ch.muted}
                onClick={() => onToggleChannelMute(activePattern.id, ch.id)}
                className={`p-1 rounded text-xs ${
                  ch.muted ? 'bg-amber-500 text-black' : 'bg-[#1D1D28] text-[#8E8EA6] hover:text-white'
                }`}
              >
                <VolumeX className="w-3 h-3" />
              </button>
            </div>

            {/* 16 Steps grouped in 4s */}
            <div className="flex-1 grid grid-cols-16 gap-1">
              {ch.steps.map((active, sIdx) => {
                const isGroupB = Math.floor(sIdx / 4) % 2 === 1;
                const isPlayhead = currentStepIdx === sIdx;
                const vel = ch.velocities[sIdx] ?? 100;
                const isFocused =
                  selectedStep?.channelId === ch.id && selectedStep?.stepIndex === sIdx;

                return (
                  <button
                    key={sIdx}
                    type="button"
                    aria-label={`${ch.name} step ${sIdx + 1} ${active ? 'on' : 'off'}`}
                    aria-pressed={active}
                    onClick={() => {
                      onToggleStep(activePattern.id, ch.id, sIdx);
                      setSelectedStep({ channelId: ch.id, stepIndex: sIdx });
                    }}
                    style={{
                      backgroundColor: active
                        ? ch.color
                        : isGroupB
                          ? '#1E1E29'
                          : '#181822',
                      opacity: active ? 0.45 + (vel / 127) * 0.55 : 1,
                    }}
                    className={`h-8 rounded-[4px] border transition-transform relative flex items-end justify-center pb-0.5 ${
                      isPlayhead
                        ? 'border-white ring-1 ring-white'
                        : isFocused
                          ? 'border-violet-300'
                          : 'border-[#2A2A38] hover:border-[#424258]'
                    }`}
                  >
                    <span className="text-[9px] font-mono-tabular text-white/60">
                      {sIdx % 4 === 0 ? sIdx + 1 : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Selected Step Velocity Editor */}
      <div className="h-9 shrink-0 px-3 flex items-center justify-between bg-[#121218] border-t border-[#242430] text-xs">
        {selectedStep && selectedChannelObj ? (
          <div className="flex items-center gap-3">
            <span className="text-[#9A9AB0]">
              {selectedChannelObj.name} · Step {selectedStep.stepIndex + 1}
            </span>
            <label className="flex items-center gap-2">
              <span className="text-[#808098]">Velocity</span>
              <input
                type="range"
                aria-label="Selected step velocity"
                min={1}
                max={127}
                value={selectedChannelObj.velocities[selectedStep.stepIndex] ?? 100}
                onChange={(e) =>
                  onSetStepVelocity(
                    activePattern.id,
                    selectedStep.channelId,
                    selectedStep.stepIndex,
                    Number(e.target.value)
                  )
                }
                className="w-32 accent-violet-500"
              />
              <span className="font-mono-tabular text-white w-8">
                {selectedChannelObj.velocities[selectedStep.stepIndex] ?? 100}
              </span>
            </label>
          </div>
        ) : (
          <span className="text-[#787890]">
            Click any step pad to toggle · Adjust step velocity here after selecting a step
          </span>
        )}
      </div>
    </div>
  );
};
