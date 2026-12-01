import { createBrowserRouter, Navigate } from 'react-router-dom';

import { AppShell } from '@/app/shell/AppShell';
import { BoardPage } from '@/features/board/BoardPage';
import { GraphPage } from '@/features/graph/GraphPage';
import { JournalPage } from '@/features/journal/JournalPage';
import { NotesPage } from '@/features/notes/NotesPage';
import { AppearancePage } from '@/features/settings/AppearancePage';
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
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'notes', element: <NotesPage /> },
      { path: 'graph', element: <GraphPage /> },
      { path: 'board', element: <BoardPage /> },
      { path: 'settings', element: <Navigate to="/settings/appearance" replace /> },
      { path: 'settings/appearance', element: <AppearancePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);