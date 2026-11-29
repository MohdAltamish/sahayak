// Native modules that pure-logic tests import indirectly (db, network, storage).
jest.mock('expo-sqlite', () => {
  const rows = new Map();
  const db = {
    execSync: () => {},
    runSync: (sql, params) => {
      if (sql.startsWith('INSERT')) rows.set(`${params[0]}::${params[1]}`, { store: params[0], data: params[2] });
      else if (sql.includes('WHERE store = ? AND id = ?')) rows.delete(`${params[0]}::${params[1]}`);
      else if (sql.includes('WHERE store = ?')) {
        for (const [k, v] of rows) if (v.store === params[0]) rows.delete(k);
      } else rows.clear();
    },
    getFirstSync: (_sql, params) => {
      const r = rows.get(`${params[0]}::${params[1]}`);
      return r ? { data: r.data } : null;
    },
    getAllSync: (_sql, params) =>
      [...rows.values()].filter((r) => r.store === params[0]).map((r) => ({ data: r.data })),
  };
  return { openDatabaseSync: () => db };
});
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn(async () => ({ isConnected: true, isInternetReachable: true })),
  addEventListener: jest.fn(() => () => {}),
}));
