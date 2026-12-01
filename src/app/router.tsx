import { createBrowserRouter, Navigate } from 'react-router-dom';

import { AppShell } from '@/app/shell/AppShell';
import { BoardPage } from '@/features/board/BoardPage';
import { GraphPage } from '@/features/graph/GraphPage';
import { JournalPage } from '@/features/journal/JournalPage';
import { NotesPage } from '@/features/notes/NotesPage';
import { AppearancePage } from '@/features/settings/AppearancePage';
import { DataPage } from '@/features/settings/DataPage';
import { ItemDetailPage } from '@/features/detail/ItemDetailPage';
import { ProjectsPage } from '@/features/tasks/ProjectsPage';
import { TodayPage } from '@/features/today/TodayPage';

import { NotFoundPage } from './NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/today" replace /> },
      { path: 'today', element: <TodayPage /> },
      { path: 'journal', element: <JournalPage /> },
      { path: 'journal/e/:entryId', element: <JournalPage /> },
      { path: 'journal/:date', element: <JournalPage /> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'projects/:id', element: <ItemDetailPage kind="project" /> },
      { path: 'notes', element: <NotesPage /> },
      { path: 'notes/:id', element: <ItemDetailPage kind="note" /> },
      { path: 'tasks/:id', element: <ItemDetailPage kind="task" /> },
      { path: 'graph', element: <GraphPage /> },
      { path: 'board', element: <BoardPage /> },
      { path: 'settings', element: <Navigate to="/settings/appearance" replace /> },
      { path: 'settings/appearance', element: <AppearancePage /> },
      { path: 'settings/data', element: <DataPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);