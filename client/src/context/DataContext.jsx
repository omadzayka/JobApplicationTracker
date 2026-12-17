// Solves the proposal's "state synchronization" challenge.
//
// Any successful create / update / delete calls `notifyChange()`, which bumps
// `refreshKey`. Pages list `refreshKey` in their useEffect dependencies, so the
// dashboard numbers, table and board all refetch fresh data from the server.
//
// It also owns the global Add/Edit modal, so the "+ Add Application" button in
// the navbar works from every page.
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import AddEditJobModal from '../components/AddEditJobModal';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [modal, setModal] = useState({ open: false, application: null, defaults: null });

  const notifyChange = useCallback(() => setRefreshKey((k) => k + 1), []);

  /** Open the form. Pass an application to edit it, or defaults (e.g. a status) to create one. */
  const openApplicationForm = useCallback((application = null, defaults = null) => {
    setModal({ open: true, application, defaults });
  }, []);

  const closeForm = useCallback(() => setModal({ open: false, application: null, defaults: null }), []);

  const value = useMemo(
    () => ({ refreshKey, notifyChange, openApplicationForm }),
    [refreshKey, notifyChange, openApplicationForm],
  );

  return (
    <DataContext.Provider value={value}>
      {children}
      {modal.open && (
        <AddEditJobModal
          application={modal.application}
          defaults={modal.defaults}
          onClose={closeForm}
          onSaved={() => {
            closeForm();
            notifyChange();
          }}
        />
      )}
    </DataContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
