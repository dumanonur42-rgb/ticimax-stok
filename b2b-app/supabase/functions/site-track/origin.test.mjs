import assert from 'node:assert/strict'

const source = await import('./origin.ts')

assert.deepEqual(source.parseSiteOrigin('https://yamansarulman.com'), {
  origin: 'https://yamansarulman.com',
  site: 'yamansarulman'
})
assert.equal(source.parseSiteOrigin('yamansarulman.com'), null)
assert.equal(source.parseSiteOrigin('http://yamansarulman.com'), null)
assert.equal(source.parseSiteOrigin('https://yamansarulman.com:8443'), null)
assert.deepEqual(source.parseSiteOrigin('https://www.rulmansitesi.com/products/1', true), {
  origin: 'https://www.rulmansitesi.com',
  site: 'rulmansitesi'
})
assert.equal(source.parseSiteOrigin('not a url', true), null)
assert.equal(source.normalizeReferrerSource(''), '')
assert.equal(source.normalizeReferrerSource('https://www.teknikkesici.com.tr/hurda'), 'teknikkesici')
assert.equal(source.normalizeReferrerSource('google.com'), 'google')
assert.equal(source.normalizeReferrerSource('news.google.co.uk'), 'google')
assert.equal(source.normalizeReferrerSource('google.evil.com'), 'google.evil.com')
assert.equal(source.normalizeReferrerSource('www.bing.com'), 'bing')
assert.equal(source.normalizeReferrerSource('bing.evil.com'), 'bing.evil.com')
assert.equal(source.normalizeReferrerSource('yandex.ru'), 'yandex')
assert.equal(source.normalizeReferrerSource('yandex.evil.com'), 'yandex.evil.com')
assert.equal(source.normalizeReferrerSource('l.instagram.com'), 'instagram')
assert.equal(source.normalizeReferrerSource('m.facebook.com'), 'facebook')
assert.equal(source.normalizeReferrerSource('fb.com'), 'facebook')
assert.equal(source.normalizeReferrerSource('youtu.be'), 'youtube')
assert.equal(source.normalizeReferrerSource('chatgpt.com'), 'chatgpt')
assert.equal(source.normalizeReferrerSource('t.co'), 'x')
assert.equal(source.normalizeReferrerSource('x.com'), 'x')
assert.equal(source.normalizeReferrerSource('linkedin.com'), 'linkedin')
assert.equal(source.normalizeReferrerSource('wa.me'), 'whatsapp')
assert.equal(source.normalizeReferrerSource('https://partner.example/path'), 'partner.example')
assert.equal(source.normalizeReferrerSource('javascript:alert(1)'), '')
console.log('site-track origin tests passed')
