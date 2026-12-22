import { expect, test, type Page } from '@playwright/test'

async function add(page: Page, name: string) {
  await page.getByLabel('Eklenecek ürün').fill(name)
  await page.getByLabel('Eklenecek ürün').press('Enter')
  await expect(page.getByRole('checkbox', { name })).toBeVisible()
}

/** Safari sekmesi (false) veya ana ekrandan açılmış uygulama (true) gibi davranır. */
async function setStandalone(page: Page, value: boolean) {
  await page.addInitScript((standalone) => {
    Object.defineProperty(navigator, 'standalone', { value: standalone, configurable: true })
  }, value)
}

test('ürün eklenir, işaretlenir ve yeniden açılınca yerinde durur', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Listen boş' })).toBeVisible()
  await add(page, '2 litre süt')
  await add(page, 'Ekmek')
  await expect(page.getByLabel('Eklenecek ürün')).toBeFocused()

  await page.getByText('2 litre süt').tap()
  await expect(page.getByRole('list', { name: 'Sepettekiler' })).toContainText('2 litre süt')

  await page.reload()
  await expect(page.getByRole('checkbox', { name: '2 litre süt' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Ekmek' })).not.toBeChecked()
})

test('silinen ürün geri alınır, çift dokunuş kopya oluşturmaz', async ({ page }) => {
  await page.goto('/')
  await add(page, 'Yumurta')
  await page.getByRole('button', { name: 'Yumurta ürününü sil' }).tap()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await expect(page.getByLabel('Eklenecek ürün')).not.toBeFocused()

  await page.getByRole('button', { name: 'Geri al' }).evaluate((button: HTMLButtonElement) => {
    button.click()
    button.click()
  })
  await expect(page.getByRole('checkbox', { name: 'Yumurta' })).toHaveCount(1)
  await page.reload()
  await expect(page.getByRole('checkbox', { name: 'Yumurta' })).toHaveCount(1)
})

test('sepettekiler topluca silinir', async ({ page }) => {
  await page.goto('/')
  await add(page, 'Peynir')
  await add(page, 'Zeytin')
  await page.getByText('Peynir').tap()
  await page.getByRole('button', { name: 'Sepettekileri sil' }).tap()
  await expect(page.getByRole('checkbox', { name: 'Peynir' })).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: 'Zeytin' })).toBeVisible()
})

test('boş kutuda Bitti tuşu klavyeyi kapatır, ürün eklemez', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Eklenecek ürün').fill('   ')
  await page.getByLabel('Eklenecek ürün').press('Enter')
  await expect(page.getByLabel('Eklenecek ürün')).not.toBeFocused()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
})

test('veritabanı bağlantısı kopsa da ürün kaydedilir', async ({ page }) => {
  await page.goto('/')
  await add(page, 'Çay')
  await page.evaluate(() => {
    const original = IDBDatabase.prototype.transaction
    IDBDatabase.prototype.transaction = function () {
      IDBDatabase.prototype.transaction = original
      throw new DOMException('Connection to Indexed Database server lost', 'UnknownError')
    }
  })
  await add(page, 'Şeker')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('checkbox')).toHaveCount(2)
})

test('yükleme ipucu yalnızca Safari sekmesinde görünür ve kapalı kalır', async ({ page }) => {
  await setStandalone(page, false)
  await page.goto('/')
  const hint = page.getByRole('heading', { name: 'Ana ekranına ekle' })
  await expect(hint).toBeVisible()
  await page.getByRole('button', { name: 'Kapat' }).tap()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Listen boş' })).toBeVisible()
  await expect(hint).toHaveCount(0)
})

test('ana ekrandan açılınca yükleme ipucu görünmez', async ({ page }) => {
  await setStandalone(page, true)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Listen boş' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ana ekranına ekle' })).toHaveCount(0)
})

test('ekran taşmaz, dokunma alanları yeterince büyük', async ({ page }) => {
  await setStandalone(page, false)
  await page.goto('/')
  await add(page, 'Tam buğday unlu ekşi mayalı köy ekmeği')
  await add(page, 'Uzunbitişikkelime'.repeat(6))
  await page.getByText('Tam buğday').tap()
  await expect(page.getByRole('button', { name: 'Sepettekileri sil' })).toBeVisible()

  const result = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    small: [...document.querySelectorAll('button, .row label, form input')]
      .map((el) => ({ text: el.textContent, height: el.getBoundingClientRect().height }))
      .filter((el) => el.height < 44),
    inputFont: parseFloat(getComputedStyle(document.querySelector('form input')!).fontSize),
  }))
  expect(result.overflow).toBeLessThanOrEqual(0)
  expect(result.small).toEqual([])
  // iOS, 16 pikselden küçük yazılı kutuya dokununca sayfayı yakınlaştırır.
  expect(result.inputFont).toBeGreaterThanOrEqual(16)
})

test('internetsiz açılır ve kayıt yapar', async ({ page, context }) => {
  await page.goto('/')
  test.skip(!(await page.evaluate(() => 'serviceWorker' in navigator)), 'Bu WebKit sürümünde service worker yok')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await add(page, 'Domates')
  await page.reload()
  await expect(page.getByRole('checkbox', { name: 'Domates' })).toBeVisible()
})
