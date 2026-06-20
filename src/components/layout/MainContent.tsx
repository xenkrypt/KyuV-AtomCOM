import { useAppStore } from '../../store/useAppStore';
import { indexerService } from '../../core/indexer/indexer';
import { EmptyState } from '../features/EmptyState';
import { IndexingProgress } from '../features/IndexingProgress';
import { RepoStatsView } from '../features/RepoStats';

export function MainContent() {
  const { isIndexing, isRepoLoaded, setIndexing, setIndexingProgress, setRepoLoaded } = useAppStore();

  const handleImport = async () => {
    try {
      // File System Access API
      const dirHandle = await (window as unknown as { showDirectoryPicker: () => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker();
      
      setIndexing(true);
      const stats = await indexerService.indexDirectory(dirHandle, (progress) => {
        setIndexingProgress(progress);
      });
      setRepoLoaded(dirHandle.name, stats);
    } catch (err) {
      // User cancelled the picker — do nothing
      if (err instanceof DOMException && err.name === 'AbortError') return;
      console.error('Import failed:', err);
      setIndexing(false);
    }
  };

  return (
    <main className="flex flex-col flex-1 overflow-hidden">
      {isIndexing ? (
        <IndexingProgress />
      ) : isRepoLoaded ? (
        <RepoStatsView />
      ) : (
        <EmptyState onImport={handleImport} />
      )}
    </main>
  );
}
