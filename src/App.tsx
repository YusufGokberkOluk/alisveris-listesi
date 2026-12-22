import { useEffect, useRef, useState, type FormEvent } from 'react'
import { deleteItems, loadItems, saveItems, type Item } from './db'
import InstallHint from './InstallHint'

const UNDO_MS = 6000

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

export default function App() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [draft, setDraft] = useState('')
  const [removed, setRemoved] = useState<Item[]>([])
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const online = useOnline()

  useEffect(() => {
    // Tarayıcıdan, yer açmak için bu listeyi silmemesini ister.
    void navigator.storage?.persist?.().catch(() => {})
    loadItems()
      .then((stored) => {
        // Kayıtlar okunurken eklenen ürün varsa onu da koru.
        const ids = new Set(stored.map((i) => i.id))
        setItems((current) => [...stored, ...(current ?? []).filter((i) => !ids.has(i.id))])
      })
      .catch(() => {
        setItems((current) => current ?? [])
        setError('Kayıtlı liste açılamadı. Tarayıcının site verilerine izin verdiğini kontrol et.')
      })
  }, [])

  useEffect(() => {
    if (removed.length === 0) return
    const timer = setTimeout(() => setRemoved([]), UNDO_MS)
    return () => clearTimeout(timer)
  }, [removed])

  // Önce cihaza yazılır, ekran sonra güncellenir: görünen her şey gerçekten kayıtlıdır.
  async function commit(write: Promise<void>, apply: (current: Item[]) => Item[]) {
    try {
      await write
      setItems((current) => apply(current ?? []))
      setError('')
      return true
    } catch {
      setError('Değişiklik kaydedilemedi. Cihazda boş yer olduğunu kontrol edip yeniden dene.')
      return false
    }
  }

  async function add(event: FormEvent) {
    event.preventDefault()
    const name = draft.trim()
    if (!name) {
      // Boş kutuda "Bitti" tuşu klavyeyi kapatır.
      setDraft('')
      input.current?.blur()
      return
    }
    const now = Date.now()
    const item: Item = { id: crypto.randomUUID(), name, done: false, createdAt: now, updatedAt: now }
    setDraft('')
    input.current?.focus()
    const saved = await commit(saveItems([item]), (current) => [...current, item])
    if (!saved) setDraft(name)
  }

  function toggle(item: Item) {
    const next = { ...item, done: !item.done, updatedAt: Date.now() }
    void commit(saveItems([next]), (current) => current.map((i) => (i.id === next.id ? next : i)))
  }

  async function remove(targets: Item[]) {
    // iOS klavyesi ekranın altındaki "Geri al" bildirimini örter; önce klavyeyi kapat.
    input.current?.blur()
    const ids = new Set(targets.map((i) => i.id))
    const ok = await commit(deleteItems([...ids]), (current) => current.filter((i) => !ids.has(i.id)))
    if (ok) setRemoved(targets)
  }

  async function undo() {
    const restored = removed
    const ids = new Set(restored.map((i) => i.id))
    setRemoved([])
    // Çift dokunuş ürünü listeye iki kez eklemesin diye önce aynı kimlikliler çıkarılır.
    const ok = await commit(saveItems(restored), (current) => [...current.filter((i) => !ids.has(i.id)), ...restored])
    if (!ok) setRemoved(restored)
  }

  const all = items ?? []
  const todo = all.filter((i) => !i.done).sort((a, b) => b.createdAt - a.createdAt)
  const done = all.filter((i) => i.done).sort((a, b) => b.updatedAt - a.updatedAt)

  const row = (item: Item) => (
    <li key={item.id} className={item.done ? 'row is-done' : 'row'}>
      <label>
        <input type="checkbox" checked={item.done} onChange={() => toggle(item)} />
        <span className="name">{item.name}</span>
      </label>
      <button type="button" className="delete" aria-label={`${item.name} ürününü sil`} onClick={() => remove([item])}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </li>
  )

  return (
    <div className="app">
      <header>
        <div className="title">
          <h1>Alışveriş listesi</h1>
          {!online && <span className="offline">İnternet yok, liste çalışıyor</span>}
        </div>
        {all.length > 0 && (
          <>
            <p className="count">
              <strong>{todo.length}</strong> {todo.length === 0 ? 'ürün kaldı, hepsi tamam' : 'ürün kaldı'}
            </p>
            <progress max={all.length} value={done.length} aria-label="Alınan ürünler" />
          </>
        )}
        <form onSubmit={add}>
          <input
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="2 litre süt"
            aria-label="Eklenecek ürün"
            maxLength={120}
            autoComplete="off"
            enterKeyHint="done"
          />
          <button type="submit">Ekle</button>
        </form>
      </header>

      <main>
        <InstallHint />

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {items && all.length === 0 && (
          <div className="empty">
            <h2>Listen boş</h2>
            <p>Yukarıya ilk ürünü yaz. İnternetin olmasa da bu cihazda saklanır.</p>
          </div>
        )}

        {todo.length > 0 && <ul role="list" aria-label="Alınacaklar">{todo.map(row)}</ul>}

        {done.length > 0 && (
          <section>
            <div className="section-head">
              <h2>Sepette ({done.length})</h2>
              <button type="button" onClick={() => remove(done)}>
                Sepettekileri sil
              </button>
            </div>
            <ul role="list" aria-label="Sepettekiler">{done.map(row)}</ul>
          </section>
        )}
      </main>

      <div className="toast-area" role="status">
        {removed.length > 0 && (
          <div className="toast">
            <span>{removed.length === 1 ? `${removed[0].name} silindi` : `${removed.length} ürün silindi`}</span>
            <button type="button" onClick={undo}>
              Geri al
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
