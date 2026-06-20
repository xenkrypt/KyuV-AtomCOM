import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { MainContent } from './components/layout/MainContent';

function App() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-surface-0 text-text-primary font-sans">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <Topbar />
        <MainContent />
      </div>
    </div>
  );
}

export default App;
