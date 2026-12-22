import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Database,
  FileWarning,
  Layers,
  Monitor,
  PlayCircle,
  ShieldCheck,
} from 'lucide-react';
import { GAMEPLAY_CONFIG } from './config/gameplay';
import { getChampions, getDatasetManifest, getItems } from './data/datasetLoader';
import {
  getDailyDateKey,
  getNextDailyResetInstant,
  resolveDailyChallengeWithArchive,
} from './daily/dailyInfrastructure';
import { defaultMinigameRegistry } from './engine/minigameRegistry';
import {
  loadPersistedState,
  savePersistedState,
  type PersistedAppState,
} from './persistence/storage';
import { EngineDiagnosticRunner } from './components/EngineDiagnosticRunner';
import { FeedbackExportModal } from './components/FeedbackExportModal';

type AppTab = 'overview' | 'probe' | 'daily' | 'dataset';

export function App() {
  const manifest = useMemo(() => getDatasetManifest(), []);
  const champions = useMemo(() => getChampions(), []);
  const items = useMemo(() => getItems(), []);
  const minigames = useMemo(() => defaultMinigameRegistry.listAll(), []);

  const [persistedState, setPersistedState] = useState<PersistedAppState>(() =>
    loadPersistedState(),
  );
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const now = new Date();
  const dailyDateKey = getDailyDateKey(now);
  const nextReset = getNextDailyResetInstant(now);

  useEffect(() => {
    const resolved = resolveDailyChallengeWithArchive(
      dailyDateKey,
      persistedState.dailyArchive,
      manifest,
    );
    if (resolved.wasCreated) {
      setPersistedState((prev) =>
        savePersistedState({
          ...prev,
          dailyArchive: resolved.archive,
        }),
      );
    }
  }, [dailyDateKey, manifest, persistedState.dailyArchive]);

  const updateState = (updater: (prev: PersistedAppState) => PersistedAppState) => {
    setPersistedState((prev) => savePersistedState(updater(prev)));
  };

  const presentationMode = persistedState.preferences.presentationMode;
  const activeDailyRecord = persistedState.dailyArchive[dailyDateKey];
  const archiveDates = Object.keys(persistedState.dailyArchive).sort((a, b) => b.localeCompare(a));

  return (
    <div className={`app-shell ${presentationMode ? 'presentation-mode' : ''}`}>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              LQ
            </div>
            <div>
              <h1 className="brand-title">{GAMEPLAY_CONFIG.appName}</h1>
              <p className="brand-subtitle hide-in-presentation">
                Patch {manifest.patchVersion} · M01 Foundation
              </p>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <Layers size={15} />
              Overview
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'probe' ? 'active' : ''}`}
              onClick={() => setActiveTab('probe')}
            >
              <PlayCircle size={15} />
              Engine Probe
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'daily' ? 'active' : ''}`}
              onClick={() => setActiveTab('daily')}
            >
              <CalendarClock size={15} />
              Daily &amp; Archive
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'dataset' ? 'active' : ''}`}
              onClick={() => setActiveTab('dataset')}
            >
              <Database size={15} />
              Dataset
            </button>
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className={`btn ${presentationMode ? 'btn-cyan' : ''}`}
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  preferences: {
                    ...prev.preferences,
                    presentationMode: !prev.preferences.presentationMode,
                  },
                }))
              }
              title="Toggle screen-sharing presentation mode"
            >
              <Monitor size={15} />
              {presentationMode ? 'Stream View: On' : 'Stream View'}
            </button>
            <button
              type="button"
              className="btn hide-in-presentation"
              onClick={() => setFeedbackOpen(true)}
            >
              <FileWarning size={15} />
              Feedback
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {activeTab === 'overview' && (
          <>
            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">M01 Technical Foundation</h2>
                  <p className="card-subtitle">
                    Reusable quiz engine, normalized Riot Data Dragon dataset, deterministic daily
                    infrastructure, and versioned local persistence.
                  </p>
                </div>
                <span className="badge badge-cyan">
                  <ShieldCheck size={13} />
                  Patch {manifest.patchVersion} Verified
                </span>
              </div>

              <div className="stat-strip">
                <div className="stat-box">
                  <div className="stat-label">Champions</div>
                  <div className="stat-value">{manifest.counts.champions}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Abilities</div>
                  <div className="stat-value">{manifest.counts.abilities}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Skins</div>
                  <div className="stat-value">{manifest.counts.skins}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Items</div>
                  <div className="stat-value">{manifest.counts.items}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Daily Key (Berlin)</div>
                  <div className="stat-value">{dailyDateKey}</div>
                </div>
              </div>
            </section>

            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Registered Minigame Categories (7)</h2>
                  <p className="card-subtitle">
                    Modular registry contracts prepared for M02 (Core Gameplay) and M03 (Extended
                    Content).
                  </p>
                </div>
              </div>

              <div className="grid-categories">
                {minigames.map((mg) => (
                  <article
                    key={mg.id}
                    className="stat-box"
                    style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '0.96rem' }}>{mg.name}</strong>
                      <span
                        className={`badge ${
                          mg.availability === 'blocked-dependency' ? 'badge-warning' : 'badge-blue'
                        }`}
                      >
                        {mg.availability === 'blocked-dependency'
                          ? 'M03 Dependency'
                          : 'Foundation Ready'}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {mg.shortDescription}
                    </p>
                    <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {mg.availabilityNote}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'probe' && (
          <EngineDiagnosticRunner
            activeSession={persistedState.activeSession}
            onSessionChange={(session) =>
              updateState((prev) => ({
                ...prev,
                activeSession: session,
              }))
            }
          />
        )}

        {activeTab === 'daily' && (
          <section className="grid-2">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Deterministic Daily Schedule</h2>
                  <p className="card-subtitle">
                    Resets at 03:00 {GAMEPLAY_CONFIG.daily.timezone} (DST-aware).
                  </p>
                </div>
                <span className="badge badge-cyan">{dailyDateKey}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.88rem' }}>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Next Reset (UTC): </span>
                  <span className="mono">{nextReset.toISOString()}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Challenge Version: </span>
                  <span className="mono">{activeDailyRecord?.challengeVersion ?? 'Generating...'}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Frozen in Archive: </span>
                  <span className="mono">{activeDailyRecord?.frozen ? 'true' : 'false'}</span>
                </div>
              </div>

              {activeDailyRecord && (
                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {activeDailyRecord.slots.map((slot) => (
                    <div
                      key={slot.category}
                      className="stat-box"
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                        {slot.category} ({slot.questionCount}q)
                      </span>
                      <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {slot.seed}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Historical Challenge Archive</h2>
                  <p className="card-subtitle">
                    Published challenges stay locked to their original patch and generator version.
                  </p>
                </div>
              </div>
              {archiveDates.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  No archived challenges recorded yet.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {archiveDates.map((dateKey) => {
                    const rec = persistedState.dailyArchive[dateKey];
                    if (!rec) return null;
                    return (
                      <div key={dateKey} className="stat-box">
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <strong className="mono">{rec.dailyDateKey}</strong>
                          <span className="badge badge-success">Frozen</span>
                        </div>
                        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                          Patch {rec.patchVersion} · Gen {rec.generatorVersion} · Hash {rec.datasetHash.slice(0, 12)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === 'dataset' && (
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Validated Riot Data Dragon Snapshot</h2>
                <p className="card-subtitle">
                  Source: <span className="mono">{manifest.source}</span> · Hash:{' '}
                  <span className="mono">{manifest.datasetHash.slice(0, 16)}...</span>
                </p>
              </div>
              <span className="badge badge-success">Schema v{manifest.schemaVersion}</span>
            </div>

            <div className="grid-2">
              <div className="stat-box">
                <div className="stat-label">Sample Champions ({champions.length} total)</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.6rem' }}>
                  {champions.slice(0, 5).map((c) => (
                    <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <img
                        src={c.portraitUrl}
                        alt={c.name}
                        className="autocomplete-portrait"
                        loading="lazy"
                      />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {c.title} · {c.spells.length} spells · {c.skins.length} skins
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="stat-box">
                <div className="stat-label">Sample Items ({items.length} total)</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.6rem' }}>
                  {items.slice(0, 5).map((item) => (
                    <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="autocomplete-portrait"
                        loading="lazy"
                      />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {item.gold.total}g · {item.from.length} components
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="footer hide-in-presentation">
        LoL Quiz is a fan-made project and is not endorsed by Riot Games. Official game assets sourced
        from Riot Data Dragon (Patch {manifest.patchVersion}).
      </footer>

      <FeedbackExportModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        patchVersion={manifest.patchVersion}
        state={persistedState}
      />
    </div>
  );
}
export default App;
