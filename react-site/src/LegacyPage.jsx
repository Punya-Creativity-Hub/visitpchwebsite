import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const pageHtmlCache = new Map()

const routeMap = {
  'index.html': '/',
  'team.html': '/team',
  'alumni.html': '/alumni',
  alumni: '/alumni',
  alumini: '/alumni',
  '/alumni': '/alumni',
  '/alumini': '/alumni',
  'champaigns.html': '/champaigns',
  champaigns: '/champaigns',
  '/champaigns': '/champaigns',
  'new.html': '/new',
  new: '/new',
  '/new': '/new',
  'budgetdata.html': '/budgetData',
  budgetdata: '/budgetData',
  '/budgetdata': '/budgetData',
  'fund.html': '/fund',
  fund: '/fund',
  '/fund': '/fund',
  'foundermsg.html': '/foundermsg',
  foundermsg: '/foundermsg',
  '/foundermsg': '/foundermsg',
  'gallery.html': '/gallery',
  gallery: '/gallery',
  '/gallery': '/gallery',
}

function absolutizeAssetUrl(url) {
  if (!url) return url
  const value = url.trim()
  if (
    value.startsWith('/') ||
    value.startsWith('#') ||
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('//') ||
    value.startsWith('data:') ||
    value.startsWith('mailto:') ||
    value.startsWith('tel:') ||
    value.startsWith('javascript:')
  ) {
    return value
  }
  return `/${value.replace(/^\.?\//, '').replace(/^legacy\//i, '')}`
}

function normalizeHref(href) {
  if (!href) return null
  const [path, hash] = href.split('#')
  const raw = (path || '').trim().replace(/^legacy\//i, '')
  const loweredRaw = raw.toLowerCase()
  const normalizedNoLeading = loweredRaw.replace(/^\.?\//, '')
  const candidates = [
    loweredRaw,
    normalizedNoLeading,
    normalizedNoLeading.replace(/\.html$/i, ''),
  ]

  const mappedPath = candidates.map((item) => routeMap[item]).find(Boolean)
  if (!mappedPath) return null
  if (!hash) return mappedPath
  return `${mappedPath}#${hash}`
}

export default function LegacyPage({ fileName }) {
  const containerRef = useRef(null)
  const loadIdRef = useRef(0)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    let mounted = true
    const loadId = ++loadIdRef.current
    const abortController = new AbortController()
    const addedHeadNodes = []
    let preloaderFallbackTimer = null
    const isStale = () => !mounted || loadId !== loadIdRef.current

    async function loadPage() {
      let html = pageHtmlCache.get(fileName)
      if (!html) {
        const response = await fetch(`/legacy/${fileName}`, { signal: abortController.signal })
        if (!response.ok) {
          throw new Error(`Unable to load ${fileName}`)
        }
        html = await response.text()
        pageHtmlCache.set(fileName, html)
      }
      if (isStale() || !containerRef.current) return

      const parser = new DOMParser()
      const doc = parser.parseFromString(html, 'text/html')

      document.title = doc.title || 'PCH Website'

      doc.head.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
        const clone = node.cloneNode(true)
        if (clone.tagName === 'LINK') {
          const href = clone.getAttribute('href')
          if (href) clone.setAttribute('href', absolutizeAssetUrl(href))
        }
        document.head.appendChild(clone)
        addedHeadNodes.push(clone)
      })

      const pageRoot = containerRef.current
      pageRoot.innerHTML = doc.body.innerHTML
      pageRoot.querySelectorAll('[src]').forEach((el) => {
        const src = el.getAttribute('src')
        if (src) el.setAttribute('src', absolutizeAssetUrl(src))
      })
      pageRoot.querySelectorAll('[poster]').forEach((el) => {
        const poster = el.getAttribute('poster')
        if (poster) el.setAttribute('poster', absolutizeAssetUrl(poster))
      })
      pageRoot.querySelectorAll('img').forEach((img, index) => {
        if (!img.getAttribute('loading')) {
          img.setAttribute('loading', index < 2 ? 'eager' : 'lazy')
        }
        if (!img.getAttribute('decoding')) {
          img.setAttribute('decoding', 'async')
        }
      })
      pageRoot.querySelectorAll('iframe').forEach((iframe) => {
        if (!iframe.getAttribute('loading')) {
          iframe.setAttribute('loading', 'lazy')
        }
      })
      pageRoot.querySelectorAll('video').forEach((video) => {
        if (!video.getAttribute('preload')) {
          video.setAttribute('preload', 'metadata')
        }
      })

      const anchorCleanups = []
      pageRoot.querySelectorAll('a[href]').forEach((anchor) => {
        const href = anchor.getAttribute('href')
        const mapped = normalizeHref(href)
        if (!mapped) return
        const handler = (event) => {
          event.preventDefault()
          navigate(mapped)
        }
        anchor.addEventListener('click', handler)
        anchorCleanups.push(() => anchor.removeEventListener('click', handler))
      })

      const scripts = Array.from(pageRoot.querySelectorAll('script'))
      for (const script of scripts) {
        if (isStale()) return
        const newScript = document.createElement('script')
        Array.from(script.attributes).forEach((attribute) => {
          if (attribute.name === 'src') {
            newScript.setAttribute(attribute.name, absolutizeAssetUrl(attribute.value))
          } else {
            newScript.setAttribute(attribute.name, attribute.value)
          }
        })
        if (newScript.src) {
          newScript.textContent = ''
        } else {
          // Run inline scripts inside an IIFE to avoid global redeclaration
          // errors on repeated route visits.
          newScript.textContent = `(function(){\n${script.textContent}\n})();`
        }

        const scriptLoaded = new Promise((resolve) => {
          if (newScript.src) {
            newScript.addEventListener('load', resolve, { once: true })
            newScript.addEventListener('error', resolve, { once: true })
          } else {
            resolve()
          }
        })

        script.replaceWith(newScript)
        await scriptLoaded
        if (isStale()) return
      }

      setTimeout(() => {
        if (isStale()) return
        document.dispatchEvent(new Event('DOMContentLoaded'))
        window.dispatchEvent(new Event('load'))
      }, 0)

      // Fallback: if preloader still exists after script boot, force-hide it.
      preloaderFallbackTimer = window.setTimeout(() => {
        if (isStale()) return
        const preloader = pageRoot.querySelector('#preloader')
        if (!preloader) return
        preloader.classList.add('hide')
        window.setTimeout(() => preloader.remove(), 700)
      }, 900)

      if (location.hash) {
        setTimeout(() => {
          if (isStale()) return
          const target = pageRoot.querySelector(location.hash)
          if (target) target.scrollIntoView()
        }, 0)
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' })
      }

      return () => {
        anchorCleanups.forEach((cleanup) => cleanup())
      }
    }

    let releaseLinks = null
    loadPage()
      .then((cleanup) => {
        releaseLinks = cleanup
      })
      .catch((error) => {
      if (containerRef.current) {
        containerRef.current.innerHTML = `<main style="padding:2rem;">${error.message}</main>`
      }
      })

    return () => {
      mounted = false
      abortController.abort()
      loadIdRef.current += 1
      if (releaseLinks) releaseLinks()
      if (preloaderFallbackTimer) window.clearTimeout(preloaderFallbackTimer)
      addedHeadNodes.forEach((node) => node.remove())
      if (containerRef.current) {
        containerRef.current.innerHTML = ''
      }
    }
  }, [fileName, location.pathname, navigate])

  return <div ref={containerRef} />
}
