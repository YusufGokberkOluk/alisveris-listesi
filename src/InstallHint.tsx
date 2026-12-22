import { useState } from 'react'

const DISMISSED_KEY = 'yukleme-ipucu-kapatildi'

// iOS, Chrome'daki gibi bir "yükle" penceresi açtırmaz; adımları kullanıcıya biz gösteririz.
// `standalone` yalnızca Safari'de vardır ve ana ekrandan açılınca true olur.
function shouldShow(): boolean {
  const { standalone } = navigator as Navigator & { standalone?: boolean }
  if (!/iPhone|iPad|iPod/.test(navigator.userAgent) || standalone !== false) return false
  try {
    return localStorage.getItem(DISMISSED_KEY) === null
  } catch {
    return true
  }
}

export default function InstallHint() {
  const [visible, setVisible] = useState(shouldShow)
  if (!visible) return null

  function dismiss() {
    setVisible(false)
    try {
      localStorage.setItem(DISMISSED_KEY, '1')
    } catch {
      // Kaydedilemezse ipucu bir sonraki açılışta yeniden görünür.
    }
  }

  return (
    <aside className="hint">
      <h2>Ana ekranına ekle</h2>
      <p>
        Safari’nin Paylaş menüsünden “Ana Ekrana Ekle”yi seç. Listeni oradaki simgeden tut, burada eklediklerin oraya
        taşınmaz.
      </p>
      <button type="button" onClick={dismiss}>
        Kapat
      </button>
    </aside>
  )
}
