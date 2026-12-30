import { useState } from 'react';
import type { AppTab } from './types';
import { SCENES } from './data/scenes';
import { AppShell } from './components/AppShell';
import { HomePage } from './pages/HomePage';
import { ListeningPage } from './pages/ListeningPage';
import { PathPage } from './pages/PathPage';
import { ScenePlayerPage } from './pages/ScenePlayerPage';
import { SpeakPage } from './pages/SpeakPage';
import { ReviewPage } from './pages/ReviewPage';
import { ProfilePage } from './pages/ProfilePage';

export default function App() {
  const [tab, setTab] = useState<AppTab>('home');
  const [activeSceneId, setActiveSceneId] = useState<string | null>(null);

  const activeScene = activeSceneId ? SCENES.find((s) => s.id === activeSceneId) : null;

  if (activeScene) {
    return <ScenePlayerPage scene={activeScene} onExit={() => setActiveSceneId(null)} />;
  }

  return (
    <AppShell activeTab={tab} onSelectTab={setTab}>
      {tab === 'home' && (
        <HomePage
          onOpenScene={(id) => setActiveSceneId(id)}
          onGoListen={() => setTab('listen')}
          onGoSpeak={() => setTab('speak')}
          onGoReview={() => setTab('review')}
        />
      )}
      {tab === 'listen' && <ListeningPage />}
      {tab === 'path' && <PathPage onOpenScene={(id) => setActiveSceneId(id)} />}
      {tab === 'speak' && <SpeakPage />}
      {tab === 'review' && <ReviewPage />}
      {tab === 'profile' && <ProfilePage />}
    </AppShell>
  );
}
