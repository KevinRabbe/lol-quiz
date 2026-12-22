import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  FileWarning,
  Home,
  Info,
  Lock,
  Monitor,
  Play,
  PlayCircle,
} from 'lucide-react';
import { GAMEPLAY_CONFIG } from './config/gameplay';
import { getDatasetManifest } from './data/datasetLoader';
import {
  getDailyDateKey,
  getNextDailyResetInstant,
  resolveDailyChallengeWithArchive,
} from './daily/dailyInfrastructure';
import { defaultMinigameRegistry } from './engine/minigameRegistry';
import { createQuizSession, generateQuestionBatch, getSessionSummary } from './engine/quizEngine';
import {
  loadPersistedState,
  savePersistedState,
  type PersistedAppState,
} from './persistence/storage';
import type { QuizCategoryId } from './types/quiz';
import { FeedbackExportModal } from './components/FeedbackExportModal';
import { QuizPlayer } from './components/QuizPlayer';

type AppView = 'home' | 'play' | 'daily' | 'about';

export function App() {
  const manifest = useMemo(() => getDatasetManifest(), []);
  const minigames = useMemo(() => defaultMinigameRegistry.listAll(), []);

  const [persistedState, setPersistedState] = useState<PersistedAppState>(() =>
    loadPersistedState(),
  );
  const [activeView, setActiveView] = useState<AppView>(() =>
    persistedState.activeSession && !getSessionSummary(persistedState.activeSession).isComplete
      ? 'play'
      : 'home',
  );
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

  const startPracticeSession = (category: QuizCategoryId) => {
    const count = category === 'classic' ? 1 : 5;
    const seed = `practice-${category}-${Date.now()}`;
    const batch = generateQuestionBatch({
      categories: [category],
      count,
      seed,
      difficulty: 'mixed',
      inputMode: category === 'classic' ? 'open' : 'mixed',
    });

    const session = createQuizSession({
      sessionId: seed,
      mode: 'freeplay',
      categories: [category],
      difficulty: 'mixed',
      answerInputMode: category === 'classic' ? 'open' : 'mixed',
      targetQuestionCount: count,
      questions: batch.questions,
    });

    updateState((prev) => ({
      ...prev,
      activeSession: session,
    }));
    setActiveView('play');
  };

  const presentationMode = persistedState.preferences.presentationMode;
  const activeSession = persistedState.activeSession;
  const activeDailyRecord = persistedState.dailyArchive[dailyDateKey];
  const archiveDates = Object.keys(persistedState.dailyArchive).sort((a, b) => b.localeCompare(a));

  return (
    <div className={`app-shell ${presentationMode ? 'presentation-mode' : ''}`}>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand" style={{ cursor: 'pointer' }} onClick={() => setActiveView('home')}>
            <div className="brand-mark" aria-hidden="true">
              LQ
            </div>
            <div>
              <h1 className="brand-title">{GAMEPLAY_CONFIG.appName}</h1>
              <p className="brand-subtitle hide-in-presentation">
                Patch {manifest.patchVersion} · Discord &amp; Solo Trivia
              </p>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-tab ${activeView === 'home' ? 'active' : ''}`}
              onClick={() => setActiveView('home')}
            >
              <Home size={15} />
              Home
            </button>
            {activeSession && (
              <button
                type="button"
                className={`nav-tab ${activeView === 'play' ? 'active' : ''}`}
                onClick={() => setActiveView('play')}
              >
                <PlayCircle size={15} />
                Active Quiz
              </button>
            )}
            <button
              type="button"
              className={`nav-tab ${activeView === 'daily' ? 'active' : ''}`}
              onClick={() => setActiveView('daily')}
            >
              <CalendarClock size={15} />
              Daily &amp; Archive
            </button>
            <button
              type="button"
              className={`nav-tab ${activeView === 'about' ? 'active' : ''}`}
              onClick={() => setActiveView('about')}
            >
              <Info size={15} />
              About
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
        {activeView === 'home' && (
          <>
            <section className="card">
              <div className="card-header" style={{ marginBottom: '0.4rem' }}>
                <div>
                  <h2 className="card-title" style={{ fontSize: '1.3rem' }}>
                    League of Legends Quiz
                  </h2>
                  <p className="card-subtitle">
                    Built for Discord screen sharing and solo play. Pick a category below to start
                    playing immediately — no account or timer required.
                  </p>
                </div>
                <span className="badge badge-cyan">Patch {manifest.patchVersion}</span>
              </div>

              {activeSession && !getSessionSummary(activeSession).isComplete && (
                <div
                  className="stat-box"
                  style={{
                    marginTop: '0.8rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                    borderColor: 'var(--accent-cyan)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                      Unfinished Session Available
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Question {activeSession.currentIndex + 1} of {activeSession.questions.length}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setActiveView('play')}
                  >
                    <Play size={15} />
                    Resume Session
                  </button>
                </div>
              )}
            </section>

            <section className="grid-categories">
              {minigames.map((mg) => {
                const isReady = mg.availability === 'ready';
                return (
                  <article
                    key={mg.id}
                    className="card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '0.85rem',
                      opacity: isReady ? 1 : 0.72,
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <h3 className="card-title" style={{ fontSize: '1.08rem' }}>{mg.name}</h3>
                        <span className={`badge ${isReady ? 'badge-success' : 'badge-warning'}`}>
                          {isReady ? 'Playable' : 'Coming Soon'}
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                        {mg.shortDescription}
                      </p>
                    </div>

                    {isReady ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => startPracticeSession(mg.id)}
                      >
                        <Play size={15} />
                        Play {mg.name}
                      </button>
                    ) : (
                      <button type="button" className="btn" disabled title={mg.availabilityNote}>
                        <Lock size={14} />
                        Unavailable ({mg.id === 'voice' ? 'M03 Dependency' : 'M03'})
                      </button>
                    )}
                  </article>
                );
              })}
            </section>
          </>
        )}

        {activeView === 'play' && activeSession && (
          <QuizPlayer
            session={activeSession}
            onSessionChange={(next) =>
              updateState((prev) => ({
                ...prev,
                activeSession: next,
              }))
            }
            onReplay={() => {
              const firstCategory = activeSession.categories[0] ?? 'classic';
              startPracticeSession(firstCategory);
            }}
            onExitHome={() => setActiveView('home')}
          />
        )}

        {activeView === 'daily' && (
          <section className="grid-2">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Daily Challenge Schedule</h2>
                  <p className="card-subtitle">
                    Resets at 03:00 {GAMEPLAY_CONFIG.daily.timezone} (DST-aware). Full Daily
                    progression launches in M04.
                  </p>
                </div>
                <span className="badge badge-cyan">{dailyDateKey}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.88rem' }}>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Next Reset (UTC): </span>
                  <span className="mono">{nextReset.toISOString()}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Challenge Version: </span>
                  <span className="mono">{activeDailyRecord?.challengeVersion ?? 'Generating...'}</span>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Archived Daily Manifests</h2>
                  <p className="card-subtitle">
                    Published manifests are frozen against patch and generator updates.
                  </p>
                </div>
              </div>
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
                        Patch {rec.patchVersion} · Gen {rec.generatorVersion}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {activeView === 'about' && (
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h2 className="card-title">About &amp; Attribution</h2>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              LoL Quiz is an independent, free-to-play fan project designed for Discord screen
              sharing and solo League of Legends trivia.
            </p>
            <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              <li>Champion, ability, skin, stat, and item data: Riot Data Dragon (Patch {manifest.patchVersion}).</li>
              <li>Classic champion region, position, and release year metadata: Meraki Analytics CDN.</li>
              <li>No accounts, no paid services, and no mandatory countdown timers.</li>
            </ul>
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
