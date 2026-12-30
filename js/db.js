// Banco de dados do navegador (IndexedDB): os fretes ficam no aparelho.
// Browser database (IndexedDB): trips stay on the device.

const DB_NAME = "lucro-do-frete";
const DB_VERSION = 1;
const STORE = "trips";

let connection = null;

function open() {
  if (connection) { return connection; }
  connection = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => {
      const db = request.result;
      // O iPhone pode fechar a conexão em segundo plano; a próxima chamada reabre.
      // iPhone may close the connection in the background; the next call reopens it.
      db.onclose = () => { connection = null; };
      db.onversionchange = () => { db.close(); connection = null; };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  });
  connection.catch(() => { connection = null; });
  return connection;
}

// Só resolve quando a transação termina, isto é, quando o dado foi mesmo gravado.
// Resolves only when the transaction completes, that is, when data is really stored.
async function run(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function withRetry(mode, action) {
  try {
    return await run(mode, action);
  } catch (error) {
    if (error?.name !== "InvalidStateError") { throw error; }
    connection = null;
    return run(mode, action);
  }
}

export const getTrips = () => withRetry("readonly", (store) => store.getAll());

export function putTrip(trip) {
  // Copia agora: o frete pode mudar enquanto o banco abre.
  // Copy now: the trip may change while the database opens.
  const copy = structuredClone(trip);
  return withRetry("readwrite", (store) => store.put(copy));
}

export const deleteTrip = (id) => withRetry("readwrite", (store) => store.delete(id));
