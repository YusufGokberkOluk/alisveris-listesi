import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

export interface Item {
  /** Cihazda üretilen benzersiz kimlik; sunucuya ihtiyaç duymaz. */
  id: string
  name: string
  done: boolean
  createdAt: number
  updatedAt: number
}

interface Schema extends DBSchema {
  items: { key: string; value: Item }
}

type Database = IDBPDatabase<Schema>

let connection: Promise<Database> | null = null

function connect(): Promise<Database> {
  connection ??= openDB<Schema>('alisveris-listesi', 1, {
    upgrade(database) {
      database.createObjectStore('items', { keyPath: 'id' })
    },
    terminated() {
      connection = null
    },
  })
  return connection
}

// iOS, arka planda bekleyen uygulamanın veritabanı bağlantısını koparabiliyor.
// İşlemler tekrarlanınca aynı sonucu verdiği için yeni bağlantıyla bir kez daha denemek güvenli.
async function run<T>(work: (database: Database) => Promise<T>): Promise<T> {
  try {
    return await work(await connect())
  } catch {
    connection?.then((database) => database.close()).catch(() => {})
    connection = null
    return work(await connect())
  }
}

export function loadItems(): Promise<Item[]> {
  return run((database) => database.getAll('items'))
}

export function saveItems(items: Item[]): Promise<void> {
  return run(async (database) => {
    const tx = database.transaction('items', 'readwrite')
    await Promise.all([...items.map((item) => tx.store.put(item)), tx.done])
  })
}

export function deleteItems(ids: string[]): Promise<void> {
  return run(async (database) => {
    const tx = database.transaction('items', 'readwrite')
    await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done])
  })
}
