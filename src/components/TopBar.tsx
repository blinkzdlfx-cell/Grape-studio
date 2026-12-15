import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  Square,
  Circle,
  Repeat,
  Undo2,
  Redo2,
  Search,
  Save,
  PanelLeft,
  PanelRight,
  PanelBottom,
  Minus,
  Plus,
  Music2,
  Check,
  ChevronDown,
} from 'lucide-react';
import type {
  BottomEditorTab,
  Project,
  SnapDivision,
  TransportStatus,
  WorkspaceLayoutPrefs,
  WorkspaceMode,
} from '../types/daw';
import { formatBarsBeatsTicks, formatTimecode } from '../state/dawLogic';

interface TopBarProps {
  project: Project;
  transportStatus: TransportStatus;
  playheadBeat: number;
  canUndo: boolean;
  canRedo: boolean;
  undoLabel?: string;
  redoLabel?: string;
  lastSavedAt: string | null;
  layout: WorkspaceLayoutPrefs;
  onSetTransport: (status: TransportStatus) => void;
  onToggleLoop: () => void;
  onToggleMetronome: () => void;
  onSetTempo: (tempo: number) => void;
  onSetTimeSignature: (num: number, den: number) => void;
  onSetSnap: (snap: SnapDivision) => void;
  onRenameProject: (name: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSaveBrowser: () => void;
  onExportJson: () => void;
  onImportJsonClick: () => void;
  onNewBlankProject: () => void;
  onLoadStarterDemo: () => void;
  onAddTrack: (type: 'instrument' | 'audio' | 'midi' | 'bus') => void;
  onSetWorkspace: (ws: WorkspaceMode) => void;
  onToggleLayoutPanel: (panel: 'browser' | 'inspector' | 'bottom') => void;
  onSetBottomTab: (tab: BottomEditorTab) => void;
  onResetLayout: () => void;
  onOpenCommandPalette: () => void;
  onOpenModal: (modal: 'shortcuts' | 'about' | 'project-settings') => void;
}

type MenuKey = 'file' | 'edit' | 'create' | 'view' | 'project' | 'tools' | 'help';

const WORKSPACES: { id: WorkspaceMode; label: string }[] = [
  { id: 'create', label: 'Create' },
  { id: 'arrange', label: 'Arrange' },
  { id: 'record', label: 'Record' },
  { id: 'mix', label: 'Mix' },
  { id: 'master', label: 'Master' },
];

export const TopBar: React.FC<TopBarProps> = ({
  project,
  transportStatus,
  playheadBeat,
  canUndo,
  canRedo,
  undoLabel,
  redoLabel,
  lastSavedAt,
  layout,
  onSetTransport,
  onToggleLoop,
  onToggleMetronome,
  onSetTempo,
  onSetTimeSignature,
  onSetSnap,
  onRenameProject,
  onUndo,
  onRedo,
  onSaveBrowser,
  onExportJson,
  onImportJsonClick,
  onNewBlankProject,
  onLoadStarterDemo,
  onAddTrack,
  onSetWorkspace,
  onToggleLayoutPanel,
  onSetBottomTab,
  onResetLayout,
  onOpenCommandPalette,
  onOpenModal,
}) => {
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(project.name);
  const [saveFlash, setSaveFlash] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftName(project.name);
  }, [project.name]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleCommitName = () => {
    setEditingName(false);
    if (draftName.trim()) {
      onRenameProject(draftName.trim());
    } else {
      setDraftName(project.name);
    }
  };

  const handleSave = () => {
    onSaveBrowser();
    setSaveFlash(true);
    setTimeout(() => setSaveFlash(false), 1200);
  };

  // Keep the menu bar deliberately small: everyday actions are grouped by intent.
  // Window visibility and workspace arrangement live together under View.
  const menuDefs: Record<
    MenuKey,
    { label: string; items: { label: string; shortcut?: string; action: () => void; disabled?: boolean }[] }
  > = {
    file: {
      label: 'File',
      items: [
        { label: 'New Blank Project', shortcut: 'Alt+N', action: onNewBlankProject },
        { label: 'Load Starter Demo', action: onLoadStarterDemo },
        { label: 'Save Project', shortcut: 'Ctrl+S', action: handleSave },
        { label: 'Export Project JSON', action: onExportJson },
        { label: 'Import Project JSON...', action: onImportJsonClick },
        { label: 'Project Settings...', action: () => onOpenModal('project-settings') },
      ],
    },
    edit: {
      label: 'Edit',
      items: [
        { label: undoLabel ? `Undo: ${undoLabel}` : 'Undo', shortcut: 'Ctrl+Z', action: onUndo, disabled: !canUndo },
        { label: redoLabel ? `Redo: ${redoLabel}` : 'Redo', shortcut: 'Ctrl+Y', action: onRedo, disabled: !canRedo },
        { label: 'Command Palette...', shortcut: 'Ctrl+K', action: onOpenCommandPalette },
      ],
    },
    create: {
      label: 'Create',
      items: [
        { label: 'Add Instrument Track', action: () => onAddTrack('instrument') },
        { label: 'Add Audio Track', action: () => onAddTrack('audio') },
        { label: 'Add MIDI Track', action: () => onAddTrack('midi') },
        { label: 'Add Bus / Aux Track', action: () => onAddTrack('bus') },
      ],
    },
    view: {
      label: 'View',
      items: [
        { label: `${layout.showBrowser ? 'Hide' : 'Show'} Browser`, shortcut: 'B', action: () => onToggleLayoutPanel('browser') },
        { label: `${layout.showInspector ? 'Hide' : 'Show'} Inspector`, shortcut: 'I', action: () => onToggleLayoutPanel('inspector') },
        { label: `${layout.showBottomPanel ? 'Hide' : 'Show'} Editor Dock`, action: () => onToggleLayoutPanel('bottom') },
        { label: 'Open Piano Roll', action: () => onSetBottomTab('piano-roll') },
        { label: 'Open Step Sequencer', action: () => onSetBottomTab('step-sequencer') },
        { label: 'Open Mixer', action: () => onSetBottomTab('mixer') },
        { label: 'Vocal Studio', action: () => onSetBottomTab('vocal-preview') },
        { label: 'Capture & Convert', action: () => onSetBottomTab('capture-preview') },
        { label: '— Workspaces —', action: () => undefined, disabled: true },
        { label: 'Create Workspace', action: () => onSetWorkspace('create') },
        { label: 'Arrange Workspace', action: () => onSetWorkspace('arrange') },
        { label: 'Record Workspace', action: () => onSetWorkspace('record') },
        { label: 'Mix Workspace', action: () => onSetWorkspace('mix') },
        { label: 'Master Workspace', action: () => onSetWorkspace('master') },
        { label: 'Reset Workspace Layout', action: onResetLayout },
      ],
    },
    project: {
      label: 'Project',
      items: [
        { label: 'Project Notes & Settings...', action: () => onOpenModal('project-settings') },
        { label: `Increase Tempo (+5): ${project.tempo} BPM`, action: () => onSetTempo(project.tempo + 5) },
        { label: `Decrease Tempo (-5): ${project.tempo} BPM`, action: () => onSetTempo(project.tempo - 5) },
      ],
    },
    tools: {
      label: 'Tools',
      items: [
        { label: 'Vocal Studio & Choir Builder (Preview)', action: () => onSetBottomTab('vocal-preview') },
        { label: 'Plugin Capture & Convert (Preview)', action: () => onSetBottomTab('capture-preview') },
        { label: 'Search All Commands...', shortcut: 'Ctrl+K', action: onOpenCommandPalette },
      ],
    },
    help: {
      label: 'Help',
      items: [
        { label: 'Keyboard Shortcuts', shortcut: '?', action: () => onOpenModal('shortcuts') },
        { label: 'About Grape Studio & Roadmap', action: () => onOpenModal('about') },
      ],
    },
  };

  const bbt = formatBarsBeatsTicks(playheadBeat, project.timeSignature);
  const timecode = formatTimecode(playheadBeat, project.tempo);

  return (
    <header className="shrink-0 bg-[#121218] border-b border-[#262632] select-none z-30">
      {/* Row 1: Studio Menu Bar (Desktop) + Project Title + Layout Toggles */}
      <div
        ref={menuContainerRef}
        className="hidden md:flex items-center justify-between h-9 px-3 border-b border-[#1E1E28] text-xs"
      >
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-violet-600 text-white">
              <Music2 className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span className="font-display font-bold tracking-tight text-sm text-[#F4F4F8] whitespace-nowrap">
              Grape Studio
            </span>
          </div>

          <nav aria-label="Application menus" className="flex items-center gap-0.5">
            {(Object.keys(menuDefs) as MenuKey[]).map((key) => (
              <div key={key} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === key ? null : key)}
                  aria-expanded={openMenu === key}
                  className={`px-2 py-1 rounded text-xs transition-colors whitespace-nowrap shrink-0 ${
                    openMenu === key
                      ? 'bg-[#262634] text-white'
                      : 'text-[#A6A6BA] hover:text-white hover:bg-[#1C1C26]'
                  }`}
                >
                  {menuDefs[key].label}
                </button>
                {openMenu === key && (
                  <div
                    role="menu"
                    className="absolute left-0 top-full mt-1 w-60 bg-[#191922] border border-[#2E2E3E] rounded-lg shadow-xl py-1 z-50"
                  >
                    {menuDefs[key].items.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        role="menuitem"
                        disabled={item.disabled}
                        onClick={() => {
                          item.action();
                          setOpenMenu(null);
                        }}
                        className="w-full flex items-center justify-between px-3 py-1.5 text-left text-xs text-[#E4E4EE] hover:bg-violet-600/20 hover:text-white disabled:opacity-40 disabled:pointer-events-none"
                      >
                        <span className="truncate">{item.label}</span>
                        {item.shortcut && (
                          <span className="font-mono-tabular text-[11px] text-[#7E7E96] ml-3 shrink-0">
                            {item.shortcut}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
        </div>

        {/* Center: Project Name & Quiet Metadata */}
        <div className="flex items-center gap-2 min-w-0">
          {editingName ? (
            <input
              type="text"
              aria-label="Project name"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={handleCommitName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCommitName();
                if (e.key === 'Escape') {
                  setDraftName(project.name);
                  setEditingName(false);
                }
              }}
              autoFocus
              className="bg-[#0E0E12] border border-violet-500 rounded px-2 py-0.5 text-xs text-white focus:outline-none w-56"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingName(true)}
              title="Click to rename project"
              className="text-xs font-medium text-[#E8E8F0] hover:text-violet-300 truncate max-w-[260px] px-1.5 py-0.5 rounded hover:bg-[#1C1C26]"
            >
              {project.name}
            </button>
          )}
          <span className="text-[11px] text-[#78788E] whitespace-nowrap font-mono-tabular">
            · {project.metadata.sampleRate / 1000} kHz · {lastSavedAt ? 'Saved' : 'Prototype M1'}
          </span>
        </div>

        {/* Right: Command Search + Panel Toggles */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1A1A24] hover:bg-[#232330] border border-[#2A2A38] text-[#B8B8CC] hover:text-white text-xs whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Commands</span>
            <span className="font-mono-tabular text-[10px] text-[#7C7C94]">Ctrl+K</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            aria-label="Save project to browser storage"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {saveFlash ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saveFlash ? 'Saved' : 'Save'}</span>
          </button>

          <div className="flex items-center gap-0.5 ml-1 pl-1.5 border-l border-[#262632]">
            <button
              type="button"
              aria-label="Toggle Browser panel"
              aria-pressed={layout.showBrowser}
              onClick={() => onToggleLayoutPanel('browser')}
              title="Toggle Browser (B)"
              className={`p-1.5 rounded transition-colors ${
                layout.showBrowser ? 'bg-[#262634] text-violet-300' : 'text-[#84849C] hover:text-white'
              }`}
            >
              <PanelLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Toggle Bottom Editor Dock"
              aria-pressed={layout.showBottomPanel}
              onClick={() => onToggleLayoutPanel('bottom')}
              title="Toggle Bottom Dock"
              className={`p-1.5 rounded transition-colors ${
                layout.showBottomPanel ? 'bg-[#262634] text-violet-300' : 'text-[#84849C] hover:text-white'
              }`}
            >
              <PanelBottom className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Toggle Inspector panel"
              aria-pressed={layout.showInspector}
              onClick={() => onToggleLayoutPanel('inspector')}
              title="Toggle Inspector (I)"
              className={`p-1.5 rounded transition-colors ${
                layout.showInspector ? 'bg-[#262634] text-violet-300' : 'text-[#84849C] hover:text-white'
              }`}
            >
              <PanelRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Transport + Timing + Workspace Switcher (Desktop & Mobile) */}
      <div className="flex items-center justify-between gap-2 px-2.5 md:px-3 h-12 overflow-x-auto">
        {/* Left: Workspace Switcher (Desktop) or Brand+Project (Mobile) */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="md:hidden inline-flex items-center justify-center w-7 h-7 rounded bg-violet-600 text-white shrink-0">
            <Music2 className="w-4 h-4" aria-hidden="true" />
          </span>

          <div
            role="tablist"
            aria-label="Primary workspaces"
            className="hidden lg:flex items-center bg-[#0E0E12] p-0.5 rounded-lg border border-[#242430]"
          >
            {WORKSPACES.map((ws) => (
              <button
                key={ws.id}
                type="button"
                role="tab"
                aria-selected={layout.activeWorkspace === ws.id}
                onClick={() => onSetWorkspace(ws.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  layout.activeWorkspace === ws.id
                    ? 'bg-violet-600 text-white'
                    : 'text-[#9696AE] hover:text-white'
                }`}
              >
                {ws.label}
              </button>
            ))}
          </div>
        </div>

        {/* Center: Transport Controls + LCD Position + Tempo */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-[#0E0E12] p-1 rounded-lg border border-[#242430]">
            <button
              type="button"
              aria-label={transportStatus === 'playing' ? 'Pause transport' : 'Play transport'}
              onClick={() =>
                onSetTransport(transportStatus === 'playing' ? 'paused' : 'playing')
              }
              className={`min-w-[36px] min-h-[32px] md:min-h-[30px] px-2.5 rounded flex items-center justify-center gap-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                transportStatus === 'playing'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#1D1D27] text-[#E8E8F0] hover:bg-[#282836]'
              }`}
            >
              {transportStatus === 'playing' ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{transportStatus === 'playing' ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              aria-label="Stop transport"
              onClick={() => onSetTransport('stopped')}
              className="min-w-[32px] min-h-[32px] md:min-h-[30px] px-2 rounded bg-[#1D1D27] text-[#D0D0DF] hover:bg-[#282836] hover:text-white flex items-center justify-center transition-colors shrink-0"
            >
              <Square className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              aria-label="Record arm transport"
              aria-pressed={transportStatus === 'recording'}
              onClick={() =>
                onSetTransport(transportStatus === 'recording' ? 'stopped' : 'recording')
              }
              title="Record state UI (Audio capture scheduled for M3)"
              className={`min-w-[32px] min-h-[32px] md:min-h-[30px] px-2 rounded flex items-center justify-center transition-colors shrink-0 ${
                transportStatus === 'recording'
                  ? 'bg-rose-600 text-white'
                  : 'bg-[#1D1D27] text-rose-400 hover:bg-[#282836]'
              }`}
            >
              <Circle className="w-3.5 h-3.5 fill-current" />
            </button>

            <button
              type="button"
              aria-label="Toggle loop cycle"
              aria-pressed={project.loopEnabled}
              onClick={onToggleLoop}
              title="Loop Cycle (L)"
              className={`min-w-[32px] min-h-[32px] md:min-h-[30px] px-2 rounded flex items-center justify-center transition-colors shrink-0 ${
                project.loopEnabled
                  ? 'bg-violet-600/30 text-violet-200 border border-violet-500/50'
                  : 'bg-[#1D1D27] text-[#9494AA] hover:text-white'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              aria-label="Toggle metronome"
              aria-pressed={project.metronomeEnabled}
              onClick={onToggleMetronome}
              title="Metronome Click (M)"
              className={`hidden sm:flex min-h-[30px] px-2 rounded items-center gap-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                project.metronomeEnabled
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-500/50'
                  : 'bg-[#1D1D27] text-[#9494AA] hover:text-white'
              }`}
            >
              <span>Click</span>
            </button>
          </div>

          {/* LCD Readout */}
          <div className="flex items-center gap-3 bg-[#09090C] border border-[#262634] rounded-lg px-3 py-1">
            <div>
              <div className="text-[10px] text-[#74748C] leading-none">Bar : Beat</div>
              <div
                data-testid="playhead-bbt"
                className="font-mono-tabular text-sm font-semibold text-[#F4F4F8] leading-tight"
              >
                {bbt}
              </div>
            </div>
            <div className="hidden sm:block h-6 w-px bg-[#232330]" />
            <div className="hidden sm:block">
              <div className="text-[10px] text-[#74748C] leading-none">Time</div>
              <div className="font-mono-tabular text-sm text-[#C4C4D4] leading-tight">
                {timecode}
              </div>
            </div>
          </div>

          {/* Tempo & Time Sig */}
          <div className="hidden sm:flex items-center gap-1.5 bg-[#0E0E12] border border-[#242430] rounded-lg px-2 py-1">
            <button
              type="button"
              aria-label="Decrease tempo"
              onClick={() => onSetTempo(project.tempo - 1)}
              className="p-1 text-[#9696AE] hover:text-white rounded hover:bg-[#1E1E28]"
            >
              <Minus className="w-3 h-3" />
            </button>
            <label className="flex items-center gap-1 text-xs">
              <input
                type="number"
                aria-label="Tempo BPM"
                min={20}
                max={300}
                value={project.tempo}
                onChange={(e) => onSetTempo(Number(e.target.value) || 120)}
                className="w-11 bg-transparent text-center font-mono-tabular font-semibold text-[#F4F4F8] focus:outline-none"
              />
              <span className="text-[11px] text-[#78788E]">BPM</span>
            </label>
            <button
              type="button"
              aria-label="Increase tempo"
              onClick={() => onSetTempo(project.tempo + 1)}
              className="p-1 text-[#9696AE] hover:text-white rounded hover:bg-[#1E1E28]"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          <div className="hidden xl:flex items-center gap-1.5 bg-[#0E0E12] border border-[#242430] rounded-lg px-2 py-1 text-xs">
            <select
              aria-label="Time signature"
              value={`${project.timeSignature.numerator}/${project.timeSignature.denominator}`}
              onChange={(e) => {
                const [num, den] = e.target.value.split('/').map(Number);
                onSetTimeSignature(num, den);
              }}
              className="bg-transparent font-mono-tabular text-[#E4E4EE] focus:outline-none cursor-pointer"
            >
              <option value="4/4" className="bg-[#181820]">4/4</option>
              <option value="3/4" className="bg-[#181820]">3/4</option>
              <option value="6/8" className="bg-[#181820]">6/8</option>
              <option value="5/4" className="bg-[#181820]">5/4</option>
            </select>
            <span className="text-[#404054]">|</span>
            <label className="flex items-center gap-1 text-[#9696AE]">
              <span>Snap</span>
              <select
                aria-label="Grid snap division"
                value={project.snap}
                onChange={(e) => onSetSnap(e.target.value as SnapDivision)}
                className="bg-transparent font-mono-tabular text-[#E4E4EE] focus:outline-none cursor-pointer"
              >
                <option value="1/1" className="bg-[#181820]">1 Bar</option>
                <option value="1/2" className="bg-[#181820]">1/2</option>
                <option value="1/4" className="bg-[#181820]">1/4</option>
                <option value="1/8" className="bg-[#181820]">1/8</option>
                <option value="1/16" className="bg-[#181820]">1/16</option>
                <option value="off" className="bg-[#181820]">Off</option>
              </select>
            </label>
          </div>
        </div>

        {/* Right: Undo / Redo + Mobile Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label="Undo last action"
            disabled={!canUndo}
            onClick={onUndo}
            title={undoLabel ? `Undo: ${undoLabel} (Ctrl+Z)` : 'Nothing to undo'}
            className="min-w-[34px] min-h-[34px] md:min-h-[30px] px-2 rounded bg-[#181822] border border-[#262634] text-[#D4D4E4] hover:bg-[#232332] hover:text-white disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center gap-1 text-xs shrink-0"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Undo</span>
          </button>
          <button
            type="button"
            aria-label="Redo last action"
            disabled={!canRedo}
            onClick={onRedo}
            title={redoLabel ? `Redo: ${redoLabel} (Ctrl+Y)` : 'Nothing to redo'}
            className="min-w-[34px] min-h-[34px] md:min-h-[30px] px-2 rounded bg-[#181822] border border-[#262634] text-[#D4D4E4] hover:bg-[#232332] hover:text-white disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center gap-1 text-xs shrink-0"
          >
            <Redo2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Redo</span>
          </button>
          <button
            type="button"
            aria-label="Save project mobile"
            onClick={handleSave}
            className="md:hidden min-w-[36px] min-h-[36px] px-2.5 rounded bg-violet-600 text-white flex items-center justify-center"
          >
            <Save className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Open commands mobile"
            onClick={onOpenCommandPalette}
            className="md:hidden min-w-[36px] min-h-[36px] px-2 rounded bg-[#1A1A24] border border-[#2A2A38] text-[#D0D0DF] flex items-center justify-center"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
