import React, { useEffect, useReducer, useRef, useState, useMemo, useCallback } from 'react';
import {
  LayoutList,
  Grid3X3,
  Piano,
  Sliders,
  FolderSearch,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import type {
  BottomEditorTab,
  Clip,
  Project,
  WorkspaceLayoutPrefs,
  WorkspaceMode,
} from './types/daw';
import { createStarterDemoProject } from './data/starterProject';
import { validateProjectImport } from './state/dawLogic';
import {
  createInitialDawState,
  dawReducer,
  DEFAULT_LAYOUT_PREFS,
  LAYOUT_STORAGE_KEY,
  PROJECT_STORAGE_KEY,
} from './state/dawReducer';
import { TopBar } from './components/TopBar';
import { BrowserPanel } from './components/BrowserPanel';
import { ArrangementView } from './components/ArrangementView';
import { PianoRoll } from './components/PianoRoll';
import { StepSequencer } from './components/StepSequencer';
import { MixerPanel } from './components/MixerPanel';
import { InspectorPanel } from './components/InspectorPanel';
import {
  CaptureConvertPreview,
  MasterExportView,
  RecordSetupView,
  VocalSuitePreview,
} from './components/WorkspaceViews';
import {
  AboutModal,
  CommandItem,
  CommandPaletteModal,
  ProjectSettingsModal,
  ShortcutsHelpModal,
} from './components/StudioModals';

type MobileTab = 'arrange' | 'sequencer' | 'piano' | 'mixer' | 'browser';

function loadInitialProject(): Project {
  try {
    const raw = localStorage.getItem(PROJECT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const check = validateProjectImport(parsed);
      if (check.ok) return check.project;
    }
  } catch {
    // Fallback to starter demo
  }
  return createStarterDemoProject();
}

function loadInitialLayout(): WorkspaceLayoutPrefs {
  try {
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_LAYOUT_PREFS, ...JSON.parse(raw) };
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_LAYOUT_PREFS;
}

export default function App() {
  const [state, dispatch] = useReducer(dawReducer, undefined, () =>
    createInitialDawState(loadInitialProject())
  );
  const [layout, setLayout] = useState<WorkspaceLayoutPrefs>(loadInitialLayout);
  const [mobileTab, setMobileTab] = useState<MobileTab>('arrange');
  const [commandOpen, setCommandOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<
    'shortcuts' | 'about' | 'project-settings' | null
  >(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    setIsDesktop(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastBeatIndexRef = useRef<number>(-1);

  const notify = useCallback((msg: string) => {
    setStatusMessage(msg);
  }, []);

  useEffect(() => {
    if (!statusMessage) return;
    const t = setTimeout(() => setStatusMessage(null), 3200);
    return () => clearTimeout(t);
  }, [statusMessage]);

  // Persist layout changes
  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
    } catch {
      // Ignore storage quota errors
    }
  }, [layout]);

  // Auto-save project edits to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(state.project));
    } catch {
      // Ignore storage quota errors
    }
  }, [state.project]);

  const saveToBrowser = useCallback(() => {
    try {
      localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(state.project));
      const ts = new Date().toISOString();
      dispatch({ type: 'MARK_SAVED', timestamp: ts });
      notify('Project saved to browser storage');
    } catch {
      notify('Could not save project to browser storage');
    }
  }, [state.project, notify]);

  const exportProjectJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(state.project, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = state.project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `${safeName || 'grape-studio-project'}.grapestudio.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported project JSON');
  }, [state.project, notify]);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = validateProjectImport(parsed);
        if (!res.ok) {
          notify(`Import failed: ${res.error}`);
          return;
        }
        dispatch({ type: 'LOAD_PROJECT', project: res.project, resetHistory: true });
        notify(`Loaded "${res.project.name}"`);
      } catch {
        notify('Import failed: File is not valid JSON');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Playhead animation loop + optional Web Audio metronome tick
  const playMetronomeClick = useCallback((accent: boolean) => {
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = accent ? 1180 : 880;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {
      // Ignore in restricted audio environments
    }
  }, []);

  useEffect(() => {
    if (state.transportStatus !== 'playing' && state.transportStatus !== 'recording') {
      lastBeatIndexRef.current = -1;
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      const beatsPerSec = state.project.tempo / 60;
      dispatch({ type: 'ADVANCE_PLAYHEAD', deltaBeats: dtSec * beatsPerSec });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [state.transportStatus, state.project.tempo]);

  useEffect(() => {
    if (
      (state.transportStatus === 'playing' || state.transportStatus === 'recording') &&
      state.project.metronomeEnabled
    ) {
      const beatIdx = Math.floor(state.playheadBeat);
      if (beatIdx !== lastBeatIndexRef.current) {
        lastBeatIndexRef.current = beatIdx;
        const isDownbeat = beatIdx % Math.max(1, state.project.timeSignature.numerator) === 0;
        playMetronomeClick(isDownbeat);
      }
    }
  }, [
    state.playheadBeat,
    state.transportStatus,
    state.project.metronomeEnabled,
    state.project.timeSignature.numerator,
    playMetronomeClick,
  ]);

  const setWorkspace = useCallback((ws: WorkspaceMode) => {
    setLayout((prev) => {
      const next: WorkspaceLayoutPrefs = { ...prev, activeWorkspace: ws };
      if (ws === 'create') {
        next.showBottomPanel = true;
        next.activeBottomTab = 'step-sequencer';
      } else if (ws === 'mix') {
        next.showBottomPanel = false;
      } else if (ws === 'arrange') {
        next.showBottomPanel = true;
      }
      return next;
    });
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveToBrowser();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isEditingText) {
          e.preventDefault();
          dispatch({ type: 'UNDO' });
        }
        return;
      }
      if (
        (e.metaKey || e.ctrlKey) &&
        (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))
      ) {
        if (!isEditingText) {
          e.preventDefault();
          dispatch({ type: 'REDO' });
        }
        return;
      }

      if (isEditingText || commandOpen || activeModal) return;

      if (e.code === 'Space') {
        e.preventDefault();
        dispatch({
          type: 'SET_TRANSPORT',
          status: state.transportStatus === 'playing' ? 'paused' : 'playing',
        });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        dispatch({ type: 'SET_TRANSPORT', status: 'stopped' });
      } else if (e.key.toLowerCase() === 'l') {
        dispatch({ type: 'TOGGLE_LOOP' });
      } else if (e.key.toLowerCase() === 'm') {
        dispatch({ type: 'TOGGLE_METRONOME' });
      } else if (e.key.toLowerCase() === 'b') {
        setLayout((prev) => ({ ...prev, showBrowser: !prev.showBrowser }));
      } else if (e.key.toLowerCase() === 'i') {
        setLayout((prev) => ({ ...prev, showInspector: !prev.showInspector }));
      } else if (e.key === '?') {
        setActiveModal('shortcuts');
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selection.kind === 'clip') {
          dispatch({ type: 'DELETE_CLIP', clipId: state.selection.clipId });
        } else if (state.selection.kind === 'note') {
          dispatch({
            type: 'DELETE_MIDI_NOTE',
            clipId: state.selection.clipId,
            noteId: state.selection.noteId,
          });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.transportStatus, state.selection, commandOpen, activeModal, saveToBrowser]);

  const commands: CommandItem[] = useMemo(
    () => [
      {
        id: 'cmd-add-inst',
        category: 'Create',
        label: 'Add Instrument Track',
        run: () => dispatch({ type: 'ADD_TRACK', trackType: 'instrument' }),
      },
      {
        id: 'cmd-add-audio',
        category: 'Create',
        label: 'Add Audio Track',
        run: () => dispatch({ type: 'ADD_TRACK', trackType: 'audio' }),
      },
      {
        id: 'cmd-add-bus',
        category: 'Create',
        label: 'Add Bus / Aux Track',
        run: () => dispatch({ type: 'ADD_TRACK', trackType: 'bus' }),
      },
      {
        id: 'cmd-open-mixer',
        category: 'View',
        label: 'Open Console Mixer',
        run: () =>
          setLayout((p) => ({ ...p, showBottomPanel: true, activeBottomTab: 'mixer' })),
      },
      {
        id: 'cmd-open-piano',
        category: 'View',
        label: 'Open Piano Roll',
        run: () =>
          setLayout((p) => ({ ...p, showBottomPanel: true, activeBottomTab: 'piano-roll' })),
      },
      {
        id: 'cmd-open-seq',
        category: 'View',
        label: 'Open Step Sequencer',
        run: () =>
          setLayout((p) => ({ ...p, showBottomPanel: true, activeBottomTab: 'step-sequencer' })),
      },
      {
        id: 'cmd-open-vocal',
        category: 'Tools',
        label: 'Open Vocal Studio & Choir Builder (Preview)',
        run: () =>
          setLayout((p) => ({ ...p, showBottomPanel: true, activeBottomTab: 'vocal-preview' })),
      },
      {
        id: 'cmd-open-capture',
        category: 'Tools',
        label: 'Open Plugin Capture & Convert (Preview)',
        run: () =>
          setLayout((p) => ({ ...p, showBottomPanel: true, activeBottomTab: 'capture-preview' })),
      },
      {
        id: 'cmd-save',
        category: 'File',
        label: 'Save Project to Browser Storage',
        shortcut: 'Ctrl+S',
        run: saveToBrowser,
      },
      {
        id: 'cmd-export',
        category: 'File',
        label: 'Export Project JSON',
        run: exportProjectJson,
      },
      {
        id: 'cmd-demo',
        category: 'File',
        label: 'Reset to Starter Demo Project',
        run: () => {
          dispatch({ type: 'LOAD_STARTER_DEMO' });
          notify('Loaded Lagos Midnight (Starter Demo)');
        },
      },
      {
        id: 'cmd-shortcuts',
        category: 'Help',
        label: 'Show Keyboard Shortcuts',
        shortcut: '?',
        run: () => setActiveModal('shortcuts'),
      },
    ],
    [saveToBrowser, exportProjectJson, notify]
  );

  const handleOpenClipEditor = (clip: Clip) => {
    dispatch({ type: 'SELECT', target: { kind: 'clip', clipId: clip.id } });
    if (clip.type === 'pattern') {
      if (clip.patternId) {
        dispatch({ type: 'SET_ACTIVE_PATTERN', patternId: clip.patternId });
      }
      setLayout((p) => ({ ...p, showBottomPanel: true, activeBottomTab: 'step-sequencer' }));
      setMobileTab('sequencer');
    } else if (clip.type === 'midi') {
      setLayout((p) => ({ ...p, showBottomPanel: true, activeBottomTab: 'piano-roll' }));
      setMobileTab('piano');
    }
  };

  const renderBottomEditor = (tab: BottomEditorTab) => {
    switch (tab) {
      case 'piano-roll':
        return (
          <PianoRoll
            project={state.project}
            selection={state.selection}
            onSelect={(target) => dispatch({ type: 'SELECT', target })}
            onAddNote={(clipId, note) => dispatch({ type: 'ADD_MIDI_NOTE', clipId, note })}
            onUpdateNote={(clipId, noteId, patch) =>
              dispatch({ type: 'UPDATE_MIDI_NOTE', clipId, noteId, patch })
            }
            onDeleteNote={(clipId, noteId) =>
              dispatch({ type: 'DELETE_MIDI_NOTE', clipId, noteId })
            }
            onQuantizeClip={(clipId) => dispatch({ type: 'QUANTIZE_CLIP_NOTES', clipId })}
            onTransposeClip={(clipId, semitones) =>
              dispatch({ type: 'TRANSPOSE_CLIP_NOTES', clipId, semitones })
            }
            onAddMidiClipToFirstTrack={() => {
              const targetTrack =
                state.project.tracks.find((t) => t.type === 'instrument' || t.type === 'midi') ??
                state.project.tracks[0];
              if (!targetTrack) return;
              dispatch({
                type: 'ADD_CLIP',
                trackId: targetTrack.id,
                startBeat: state.playheadBeat,
                durationBeats: 4,
              });
            }}
          />
        );
      case 'step-sequencer':
        return (
          <StepSequencer
            project={state.project}
            playheadBeat={state.playheadBeat}
            transportStatus={state.transportStatus}
            onSelectPattern={(patternId) =>
              dispatch({ type: 'SET_ACTIVE_PATTERN', patternId })
            }
            onAddPattern={() => dispatch({ type: 'ADD_PATTERN' })}
            onToggleStep={(patternId, channelId, stepIndex) =>
              dispatch({ type: 'TOGGLE_STEP', patternId, channelId, stepIndex })
            }
            onSetStepVelocity={(patternId, channelId, stepIndex, velocity) =>
              dispatch({ type: 'SET_STEP_VELOCITY', patternId, channelId, stepIndex, velocity })
            }
            onSetSwing={(patternId, swing) =>
              dispatch({ type: 'SET_PATTERN_SWING', patternId, swing })
            }
            onAddChannel={(patternId, name) =>
              dispatch({ type: 'ADD_STEP_CHANNEL', patternId, name })
            }
            onToggleChannelMute={(patternId, channelId) =>
              dispatch({ type: 'TOGGLE_STEP_CHANNEL_MUTE', patternId, channelId })
            }
            onPlacePatternOnTimeline={(patternId) => {
              const instTrack =
                state.project.tracks.find((t) => t.type === 'instrument') ??
                state.project.tracks[0];
              if (!instTrack) return;
              const pat = state.project.patterns.find((p) => p.id === patternId);
              dispatch({
                type: 'ADD_CLIP',
                trackId: instTrack.id,
                startBeat: state.playheadBeat,
                durationBeats: 4,
                name: pat?.name ?? 'Step Pattern',
                patternId,
              });
              notify(`Placed ${pat?.name ?? 'Pattern'} on ${instTrack.name}`);
            }}
          />
        );
      case 'mixer':
        return (
          <MixerPanel
            project={state.project}
            selection={state.selection}
            viewMode={layout.mixerViewMode}
            onSetViewMode={(mode) => setLayout((p) => ({ ...p, mixerViewMode: mode }))}
            onSelect={(target) => dispatch({ type: 'SELECT', target })}
            onUpdateTrack={(trackId, patch) =>
              dispatch({ type: 'UPDATE_TRACK', trackId, patch })
            }
            onSetMasterVolume={(volumeDb) => dispatch({ type: 'SET_MASTER_VOLUME', volumeDb })}
            onAddEffectSlot={(targetTrackId, pluginId, name, category) =>
              dispatch({ type: 'ADD_EFFECT_SLOT', targetTrackId, pluginId, name, category })
            }
            onToggleEffectBypass={(targetTrackId, slotId) =>
              dispatch({ type: 'TOGGLE_EFFECT_BYPASS', targetTrackId, slotId })
            }
            onRemoveEffectSlot={(targetTrackId, slotId) =>
              dispatch({ type: 'REMOVE_EFFECT_SLOT', targetTrackId, slotId })
            }
          />
        );
      case 'vocal-preview':
        return <VocalSuitePreview />;
      case 'capture-preview':
        return <CaptureConvertPreview />;
    }
  };

  const renderCenterWorkspace = () => {
    if (layout.activeWorkspace === 'record') {
      return (
        <RecordSetupView
          project={state.project}
          onUpdateTrack={(trackId, patch) =>
            dispatch({ type: 'UPDATE_TRACK', trackId, patch })
          }
        />
      );
    }
    if (layout.activeWorkspace === 'mix') {
      return renderBottomEditor('mixer');
    }
    if (layout.activeWorkspace === 'master') {
      return (
        <MasterExportView
          project={state.project}
          onExportJson={exportProjectJson}
          onSetMasterVolume={(volumeDb) => dispatch({ type: 'SET_MASTER_VOLUME', volumeDb })}
        />
      );
    }
    return (
      <ArrangementView
        project={state.project}
        selection={state.selection}
        playheadBeat={state.playheadBeat}
        zoomPxPerBeat={layout.timelineZoomPxPerBeat}
        onSetZoom={(px) => setLayout((p) => ({ ...p, timelineZoomPxPerBeat: px }))}
        onSetPlayhead={(beat) => dispatch({ type: 'SET_PLAYHEAD', beat })}
        onSelect={(target) => dispatch({ type: 'SELECT', target })}
        onAddTrack={(trackType) => dispatch({ type: 'ADD_TRACK', trackType })}
        onUpdateTrack={(trackId, patch) =>
          dispatch({ type: 'UPDATE_TRACK', trackId, patch })
        }
        onReorderTrack={(trackId, direction) =>
          dispatch({ type: 'REORDER_TRACK', trackId, direction })
        }
        onDeleteTrack={(trackId) => dispatch({ type: 'DELETE_TRACK', trackId })}
        onAddClip={(trackId, startBeat, durationBeats) =>
          dispatch({ type: 'ADD_CLIP', trackId, startBeat, durationBeats })
        }
        onUpdateClip={(clipId, patch) => dispatch({ type: 'UPDATE_CLIP', clipId, patch })}
        onSplitClip={(clipId, splitBeat) =>
          dispatch({ type: 'SPLIT_CLIP', clipId, splitBeat })
        }
        onDuplicateClip={(clipId) => dispatch({ type: 'DUPLICATE_CLIP', clipId })}
        onDeleteClip={(clipId) => dispatch({ type: 'DELETE_CLIP', clipId })}
        onAddMarker={(name, beat) => dispatch({ type: 'ADD_MARKER', name, beat })}
        onOpenClipEditor={handleOpenClipEditor}
      />
    );
  };

  const bottomTabs: { id: BottomEditorTab; label: string }[] = [
    { id: 'piano-roll', label: 'Piano Roll' },
    { id: 'step-sequencer', label: 'Step Sequencer' },
    { id: 'mixer', label: 'Mixer' },
    { id: 'vocal-preview', label: 'Vocal Studio (M7)' },
    { id: 'capture-preview', label: 'Capture & Convert (M6)' },
  ];

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#0E0E12] text-[#F2F2F6]">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleImportFile}
        className="hidden"
      />

      <TopBar
        project={state.project}
        transportStatus={state.transportStatus}
        playheadBeat={state.playheadBeat}
        canUndo={state.past.length > 0}
        canRedo={state.future.length > 0}
        undoLabel={state.past[state.past.length - 1]?.label}
        redoLabel={state.future[0]?.label}
        lastSavedAt={state.lastSavedAt}
        layout={layout}
        onSetTransport={(status) => dispatch({ type: 'SET_TRANSPORT', status })}
        onToggleLoop={() => dispatch({ type: 'TOGGLE_LOOP' })}
        onToggleMetronome={() => dispatch({ type: 'TOGGLE_METRONOME' })}
        onSetTempo={(tempo) => dispatch({ type: 'SET_TEMPO', tempo })}
        onSetTimeSignature={(numerator, denominator) =>
          dispatch({ type: 'SET_TIME_SIGNATURE', numerator, denominator })
        }
        onSetSnap={(snap) => dispatch({ type: 'SET_SNAP', snap })}
        onRenameProject={(name) => dispatch({ type: 'RENAME_PROJECT', name })}
        onUndo={() => dispatch({ type: 'UNDO' })}
        onRedo={() => dispatch({ type: 'REDO' })}
        onSaveBrowser={saveToBrowser}
        onExportJson={exportProjectJson}
        onImportJsonClick={() => fileInputRef.current?.click()}
        onNewBlankProject={() => {
          dispatch({ type: 'NEW_BLANK_PROJECT' });
          notify('Created new blank project');
        }}
        onLoadStarterDemo={() => {
          dispatch({ type: 'LOAD_STARTER_DEMO' });
          notify('Loaded Starter Demo project');
        }}
        onAddTrack={(trackType) => dispatch({ type: 'ADD_TRACK', trackType })}
        onSetWorkspace={setWorkspace}
        onToggleLayoutPanel={(panel) =>
          setLayout((prev) => ({
            ...prev,
            showBrowser: panel === 'browser' ? !prev.showBrowser : prev.showBrowser,
            showInspector: panel === 'inspector' ? !prev.showInspector : prev.showInspector,
            showBottomPanel: panel === 'bottom' ? !prev.showBottomPanel : prev.showBottomPanel,
          }))
        }
        onSetBottomTab={(tab) =>
          setLayout((prev) => ({ ...prev, showBottomPanel: true, activeBottomTab: tab }))
        }
        onResetLayout={() => setLayout(DEFAULT_LAYOUT_PREFS)}
        onOpenCommandPalette={() => setCommandOpen(true)}
        onOpenModal={(modal) => setActiveModal(modal)}
      />

      {/* SINGLE RESPONSIVE STUDIO SHELL */}
      {isDesktop ? (
        <main className="flex flex-1 min-h-0 overflow-hidden">
          {layout.showBrowser && (
            <div style={{ width: layout.browserWidth }} className="shrink-0 h-full">
              <BrowserPanel
                onAddItem={(item) => {
                  dispatch({ type: 'ADD_FROM_BROWSER', item });
                  notify(`Added ${item.name}`);
                }}
                onImportProjectClick={() => fileInputRef.current?.click()}
              />
            </div>
          )}

          {/* Center Stack: Arrangement/Workspace + Bottom Editor Dock */}
          <div className="flex-1 flex flex-col min-w-0 min-h-0">
            {renderCenterWorkspace()}

            {layout.showBottomPanel ? (
              <div
                style={{
                  height:
                    layout.activeBottomTab === 'mixer'
                      ? Math.max(layout.bottomPanelHeight, 330)
                      : layout.bottomPanelHeight,
                }}
                className="shrink-0 flex flex-col border-t border-[#282836] bg-[#121218]"
              >
                {/* Bottom Dock Tabs */}
                <div className="h-8 shrink-0 px-2.5 flex items-center justify-between bg-[#15151E] border-b border-[#22222E]">
                  <div role="tablist" aria-label="Bottom studio editors" className="flex items-center gap-1">
                    {bottomTabs.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={layout.activeBottomTab === tab.id}
                        onClick={() =>
                          setLayout((prev) => ({ ...prev, activeBottomTab: tab.id }))
                        }
                        className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          layout.activeBottomTab === tab.id
                            ? 'bg-violet-600 text-white'
                            : 'text-[#9696AE] hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="About Grape Studio capabilities"
                      onClick={() => setActiveModal('about')}
                      className="p-1 text-[#84849C] hover:text-white rounded"
                      title="Milestone 1 Capability Guide"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Collapse bottom dock"
                      onClick={() =>
                        setLayout((prev) => ({ ...prev, showBottomPanel: false }))
                      }
                      className="p-1 text-[#84849C] hover:text-white rounded"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-hidden">
                  {renderBottomEditor(layout.activeBottomTab)}
                </div>
              </div>
            ) : (
              <div className="h-8 shrink-0 px-3 flex items-center justify-between bg-[#14141C] border-t border-[#262634] text-xs">
                <div className="flex items-center gap-2">
                  {bottomTabs.slice(0, 3).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        setLayout((prev) => ({
                          ...prev,
                          showBottomPanel: true,
                          activeBottomTab: tab.id,
                        }))
                      }
                      className="px-2 py-0.5 rounded bg-[#1E1E29] hover:bg-violet-600 text-[#C8C8DC] hover:text-white text-[11px]"
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="Expand bottom dock"
                  onClick={() => setLayout((prev) => ({ ...prev, showBottomPanel: true }))}
                  className="flex items-center gap-1 text-[#9696AE] hover:text-white text-[11px]"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Open Dock</span>
                </button>
              </div>
            )}
          </div>

          {layout.showInspector && (
            <div style={{ width: layout.inspectorWidth }} className="shrink-0 h-full">
              <InspectorPanel
                project={state.project}
                selection={state.selection}
                playheadBeat={state.playheadBeat}
                onUpdateTrack={(trackId, patch) =>
                  dispatch({ type: 'UPDATE_TRACK', trackId, patch })
                }
                onUpdateClip={(clipId, patch) =>
                  dispatch({ type: 'UPDATE_CLIP', clipId, patch })
                }
                onSplitClip={(clipId, splitBeat) =>
                  dispatch({ type: 'SPLIT_CLIP', clipId, splitBeat })
                }
                onDuplicateClip={(clipId) => dispatch({ type: 'DUPLICATE_CLIP', clipId })}
                onDeleteClip={(clipId) => dispatch({ type: 'DELETE_CLIP', clipId })}
                onUpdateNote={(clipId, noteId, patch) =>
                  dispatch({ type: 'UPDATE_MIDI_NOTE', clipId, noteId, patch })
                }
                onDeleteNote={(clipId, noteId) =>
                  dispatch({ type: 'DELETE_MIDI_NOTE', clipId, noteId })
                }
                onToggleEffectBypass={(trackId, slotId) =>
                  dispatch({ type: 'TOGGLE_EFFECT_BYPASS', targetTrackId: trackId, slotId })
                }
                onUpdateEffectMix={(trackId, slotId, mix) =>
                  dispatch({ type: 'UPDATE_EFFECT_MIX', targetTrackId: trackId, slotId, mix })
                }
                onRemoveEffect={(trackId, slotId) =>
                  dispatch({ type: 'REMOVE_EFFECT_SLOT', targetTrackId: trackId, slotId })
                }
                onOpenPianoRoll={() =>
                  setLayout((p) => ({ ...p, showBottomPanel: true, activeBottomTab: 'piano-roll' }))
                }
              />
            </div>
          )}
        </main>
      ) : (
        <>
          <main className="flex flex-1 flex-col min-h-0 overflow-hidden pb-14">
            {mobileTab === 'arrange' && renderCenterWorkspace()}
            {mobileTab === 'sequencer' && renderBottomEditor('step-sequencer')}
            {mobileTab === 'piano' && renderBottomEditor('piano-roll')}
            {mobileTab === 'mixer' && renderBottomEditor('mixer')}
            {mobileTab === 'browser' && (
              <BrowserPanel
                onAddItem={(item) => {
                  dispatch({ type: 'ADD_FROM_BROWSER', item });
                  notify(`Added ${item.name}`);
                  setMobileTab('arrange');
                }}
                onImportProjectClick={() => fileInputRef.current?.click()}
              />
            )}
          </main>

          {/* MOBILE BOTTOM NAVIGATION (<= 15% viewport height cap, 44px+ targets) */}
          <nav
            aria-label="Mobile workspace navigation"
            className="fixed bottom-0 left-0 right-0 h-14 bg-[#14141C]/95 backdrop-blur-md border-t border-[#262634] grid grid-cols-5 z-40"
          >
            {(
              [
                { id: 'arrange', label: 'Arrange', icon: LayoutList },
                { id: 'sequencer', label: 'Steps', icon: Grid3X3 },
                { id: 'piano', label: 'Keys', icon: Piano },
                { id: 'mixer', label: 'Mixer', icon: Sliders },
                { id: 'browser', label: 'Library', icon: FolderSearch },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = mobileTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMobileTab(item.id)}
                  className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                    active ? 'text-violet-400' : 'text-[#8E8EA6]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </>
      )}

      {/* Subtle Action Feedback Toast */}
      {statusMessage && (
        <div
          role="status"
          className="fixed bottom-16 md:bottom-4 right-4 z-50 px-3.5 py-2 rounded-lg bg-[#1D1D29] border border-violet-500/50 text-xs text-white shadow-xl"
        >
          {statusMessage}
        </div>
      )}

      {/* Modals */}
      <CommandPaletteModal
        open={commandOpen}
        commands={commands}
        onClose={() => setCommandOpen(false)}
      />
      <ShortcutsHelpModal
        open={activeModal === 'shortcuts'}
        onClose={() => setActiveModal(null)}
      />
      <AboutModal open={activeModal === 'about'} onClose={() => setActiveModal(null)} />
      <ProjectSettingsModal
        open={activeModal === 'project-settings'}
        project={state.project}
        onRename={(name) => dispatch({ type: 'RENAME_PROJECT', name })}
        onSetTempo={(tempo) => dispatch({ type: 'SET_TEMPO', tempo })}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}
