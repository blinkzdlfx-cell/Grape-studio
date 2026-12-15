import React, { useState, useMemo } from 'react';
import { Search, X, Keyboard, Info, Settings } from 'lucide-react';
import type { Project } from '../types/daw';

export interface CommandItem {
  id: string;
  label: string;
  category: string;
  shortcut?: string;
  run: () => void;
}

export const CommandPaletteModal: React.FC<{
  open: boolean;
  commands: CommandItem[];
  onClose: () => void;
}> = ({ open, commands, onClose }) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
    );
  }, [commands, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#16161F] border border-[#2E2E3E] rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-[#252534]">
          <Search className="w-4 h-4 text-[#84849C]" />
          <input
            type="text"
            aria-label="Search commands"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commands (e.g. add track, split, mixer, save)..."
            autoFocus
            className="flex-1 bg-transparent text-sm text-white placeholder-[#6E6E84] focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close command palette"
            onClick={onClose}
            className="p-1 text-[#84849C] hover:text-white rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto py-1.5">
          {filtered.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#84849C]">No matching commands.</div>
          ) : (
            filtered.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => {
                  cmd.run();
                  onClose();
                }}
                className="w-full px-4 py-2 flex items-center justify-between text-left text-xs hover:bg-violet-600/20 text-[#E6E6F2]"
              >
                <div>
                  <span className="text-[#82829A] mr-2">{cmd.category} ·</span>
                  <span className="font-medium">{cmd.label}</span>
                </div>
                {cmd.shortcut && (
                  <span className="font-mono-tabular text-[11px] text-[#7E7E96]">
                    {cmd.shortcut}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const ShortcutsHelpModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  if (!open) return null;
  const shortcuts = [
    ['Space', 'Play / Pause transport'],
    ['Enter', 'Stop transport and return to start'],
    ['L', 'Toggle Loop Cycle'],
    ['M', 'Toggle Metronome Click'],
    ['B', 'Show / Hide Browser panel'],
    ['I', 'Show / Hide Inspector panel'],
    ['Ctrl / Cmd + Z', 'Undo last edit'],
    ['Ctrl / Cmd + Y / Shift+Z', 'Redo edit'],
    ['Ctrl / Cmd + S', 'Save project to browser storage'],
    ['Ctrl / Cmd + K', 'Open Command Palette'],
    ['Delete / Backspace', 'Delete selected clip or MIDI note'],
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#16161F] border border-[#2E2E3E] rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#252534]">
          <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-violet-400" />
            <span>Keyboard Shortcuts</span>
          </h2>
          <button
            type="button"
            aria-label="Close shortcuts dialog"
            onClick={onClose}
            className="p-1 text-[#84849C] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-2 text-xs max-h-96 overflow-y-auto">
          {shortcuts.map(([key, desc]) => (
            <div
              key={key}
              className="flex items-center justify-between py-1.5 border-b border-[#20202C] last:border-b-0"
            >
              <span className="text-[#D6D6E6]">{desc}</span>
              <span className="font-mono-tabular px-2 py-0.5 rounded bg-[#0E0E12] border border-[#2A2A38] text-violet-300">
                {key}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AboutModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="About Grape Studio"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#16161F] border border-[#2E2E3E] rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#252534]">
          <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
            <Info className="w-4 h-4 text-violet-400" />
            <span>About Grape Studio (Milestone 1 Prototype)</span>
          </h2>
          <button
            type="button"
            aria-label="Close about dialog"
            onClick={onClose}
            className="p-1 text-[#84849C] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3 text-xs text-[#B6B6CA] leading-relaxed">
          <p>
            <strong className="text-white">Grape Studio</strong> is an original cross-platform DAW prototype built incrementally. Milestone 1 establishes the workspace shell, transport timing, arrangement timeline, Piano Roll, Step Sequencer, Console Mixer, contextual Inspector, 50-step Undo/Redo, and JSON project persistence.
          </p>
          <div className="p-3 rounded-lg bg-[#0E0E12] border border-[#242430] space-y-1.5">
            <div className="font-semibold text-white">Honest Capability Status</div>
            <div>• Functional in M1: Track/clip/MIDI/step/mixer state editing, Undo/Redo, Browser search & add, JSON save/export/import, and optional Web Audio metronome click.</div>
            <div>• Pending M2–M3: Multi-track Web Audio synthesizer/sampler playback, live signal meters, and microphone audio recording.</div>
            <div>• Future Native/M6–M7: Plugin Capture & Convert, Vocal Choir Builder DSP, and native C++/Rust + .grapepx plugin host.</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProjectSettingsModal: React.FC<{
  open: boolean;
  project: Project;
  onRename: (name: string) => void;
  onSetTempo: (tempo: number) => void;
  onClose: () => void;
}> = ({ open, project, onRename, onSetTempo, onClose }) => {
  const [name, setName] = useState(project.name);
  const [tempo, setTempo] = useState(project.tempo);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Project Settings"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#16161F] border border-[#2E2E3E] rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#252534]">
          <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
            <Settings className="w-4 h-4 text-violet-400" />
            <span>Project Settings</span>
          </h2>
          <button
            type="button"
            aria-label="Close project settings"
            onClick={onClose}
            className="p-1 text-[#84849C] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) onRename(name.trim());
            onSetTempo(tempo);
            onClose();
          }}
          className="p-4 space-y-3 text-xs"
        >
          <label className="block space-y-1">
            <span className="text-[#8E8EA6]">Project Name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-3 py-1.5 text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[#8E8EA6]">Tempo (BPM)</span>
            <input
              type="number"
              min={20}
              max={300}
              value={tempo}
              onChange={(e) => setTempo(Number(e.target.value) || 120)}
              className="w-full bg-[#0E0E12] border border-[#2A2A38] rounded px-3 py-1.5 font-mono-tabular text-white"
            />
          </label>
          <div className="text-[11px] text-[#7E7E96]">
            Schema v{project.metadata.schemaVersion} · Sample Rate {project.metadata.sampleRate} Hz
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded bg-[#1E1E28] text-[#D0D0DF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 rounded bg-violet-600 hover:bg-violet-500 text-white font-medium"
            >
              Apply
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
