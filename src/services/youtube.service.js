import { parseDuration } from '../utils/musicFilters'

const YOUTUBE_URL = 'https://www.youtube.com'
const API_URL = 'https://www.googleapis.com/youtube/v3'
const API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY

export function getEmbedUrl(videoId) {
    return `${YOUTUBE_URL}/embed/${encodeURIComponent(videoId)}`
}
export function getThumbnailUrl(videoId) {
    return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`
}
export function getWatchUrl(videoId) {
    return `${YOUTUBE_URL}/watch?v=${encodeURIComponent(videoId)}`
}

async function request(endpoint, params = {}) {
    if (!API_KEY) throw new Error('Не настроен API-ключ YouTube')
    const url = new URL(`${API_URL}/${endpoint}`)
    url.search = new URLSearchParams({ ...params, key: API_KEY }).toString()
    const response = await fetch(url)
    const data = await response.json().catch(() => null)
    if (!response.ok) {
        const reason = data?.error?.errors?.[0]?.reason
        if (['quotaExceeded', 'dailyLimitExceeded', 'rateLimitExceeded'].includes(reason)) {
            throw new Error('Достигнут лимит запросов YouTube API')
        }
        throw new Error(data?.error?.message || `Ошибка YouTube API (${response.status})`)
    }
    if (!data || !Array.isArray(data.items)) throw new Error('Некорректный ответ YouTube API')
    return data
}

function normalizeTrack(item) {
    const snippet = item.snippet || {}
    return {
        id: item.id,
        title: snippet.title || '',
        artist: snippet.channelTitle || '',
        channelTitle: snippet.channelTitle || '',
        thumbnail: snippet.thumbnails?.high?.url || snippet.thumbnails?.default?.url,
        genre: null,
        source: 'youtube',
        duration: parseDuration(item.contentDetails?.duration),
        isLive: ['live', 'upcoming'].includes(snippet.liveBroadcastContent),
        available: item.status?.embeddable === true,
        madeForKids: item.status?.madeForKids ?? null
    }
}

export async function getTracksByIds(ids) {
    const uniqueIds = [...new Set(ids.filter(Boolean))]
    const tracks = []
    for (let i = 0; i < uniqueIds.length; i += 50) {
        const data = await request('videos', {
            part: 'snippet,status,contentDetails',
            id: uniqueIds.slice(i, i + 50).join(',')
        })
        tracks.push(...data.items.map(normalizeTrack))
    }
    return tracks
}

export async function searchTracks(query, pageToken = '') {
    const normalizedQuery = query.trim()
    if (!normalizedQuery) return { tracks: [], nextPageToken: null }
    const params = {
        part: 'snippet', type: 'video', q: normalizedQuery,
        maxResults: '20', videoCategoryId: '10',
        videoEmbeddable: 'true', videoSyndicated: 'true'
    }
    if (pageToken) params.pageToken = pageToken
    const data = await request('search', params)
    const ids = [...new Set(data.items.map(item => item.id?.videoId).filter(Boolean))]
    const details = await getTracksByIds(ids)
    const trackMap = new Map(details.map(track => [track.id, track]))
    // Сохраняем порядок результатов YouTube; не создаём записи для исчезнувших видео.
    const tracks = ids.map(id => trackMap.get(id)).filter(track => track?.available)
    return { tracks, nextPageToken: data.nextPageToken || null }
}
