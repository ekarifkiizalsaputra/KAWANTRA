/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AdminPortal } from './components/AdminPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicSite } from './components/PublicSite';
import { DEFAULT_SITE_SETTINGS } from './data/defaultShowcase';
import { auth } from './lib/firebase';
import {
  subscribePublishedPrograms,
  subscribePublishedPublications,
  subscribePublishedWorks,
  subscribeSiteSettings,
} from './lib/kawantraService';
import type {
  ProgramItem,
  PublicationItem,
  SiteSettings,
  WorkItem,
} from './types/kawantra';

type AppMode = 'public' | 'admin';

function resolveInitialMode(): AppMode {
  if (typeof window === 'undefined') return 'public';
  const { pathname, hash } = window.location;
  if (pathname.startsWith('/admin') || hash === '#admin') {
    return 'admin';
  }
  return 'public';
}

export default function App() {
  const [mode, setMode] = useState<AppMode>(resolveInitialMode);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [publications, setPublications] = useState<PublicationItem[]>([]);
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [works, setWorks] = useState<WorkItem[]>([]);
  const [publicLoading, setPublicLoading] = useState(true);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setMode(resolveInitialMode());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Subscribe to public published content & settings
  useEffect(() => {
    let settledCount = 0;
    const markLoaded = () => {
      settledCount += 1;
      if (settledCount >= 3) {
        setPublicLoading(false);
      }
    };

    const unsubSettings = subscribeSiteSettings(
      (data) => setSiteSettings(data),
      () => {}
    );
    const unsubPubs = subscribePublishedPublications(
      (items) => {
        setPublications(items);
        markLoaded();
      },
      () => setPublicLoading(false)
    );
    const unsubProgs = subscribePublishedPrograms(
      (items) => {
        setPrograms(items);
        markLoaded();
      },
      () => setPublicLoading(false)
    );
    const unsubWorks = subscribePublishedWorks(
      (items) => {
        setWorks(items);
        markLoaded();
      },
      () => setPublicLoading(false)
    );

    const fallbackTimer = setTimeout(() => setPublicLoading(false), 2000);

    return () => {
      clearTimeout(fallbackTimer);
      unsubSettings();
      unsubPubs();
      unsubProgs();
      unsubWorks();
    };
  }, []);

  const openAdmin = () => {
    setMode('admin');
    window.history.pushState({}, '', '/admin');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const backToPublic = () => {
    setMode('public');
    window.history.pushState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  return (
    <ErrorBoundary>
      {mode === 'admin' ? (
        <AdminPortal
          user={user}
          authLoading={authLoading}
          siteSettings={siteSettings}
          onBackToPublic={backToPublic}
        />
      ) : (
        <PublicSite
          settings={siteSettings}
          publications={publications}
          programs={programs}
          works={works}
          loading={publicLoading}
          onOpenAdmin={openAdmin}
        />
      )}
    </ErrorBoundary>
  );
}
