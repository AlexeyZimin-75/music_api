import { searchTracks } from './youtube.service'
import { isRegularTrack } from '../utils/musicFilters'

export function getGenrePreferences(entries) {
    const counts = new Map()
    for (const entry of entries) {
        if (!entry.genre) continue
        counts.set(entry.genre, (counts.get(entry.genre) || 0) + 1)
    }
    const total = [...counts.values()].reduce((sum, count) => sum + count, 0)
    return [...counts.entries()].map(([genre, count]) => ({
        genre, count, weight: count / total
    })).sort((a, b) => b.count - a.count)
}

export function chooseGenre(preferences) {
    const total = preferences.reduce((sum, item) => sum + item.weight, 0)
    let random = Math.random() * total
    for (const item of preferences) {
        random -= item.weight
        if (random < 0) return item.genre
    }
    return preferences.at(-1)?.genre || null
}

export async function fetchWaveBatch(preferences, pageTokens, excludedIds = [], options = {}) {
    const excluded = new Set(excludedIds)
    const pages = { ...pageTokens }
    for (let attempt = 0; attempt < 3; attempt++) {
        const availableGenres = preferences.filter(item => pages[item.genre] !== null)
        if (!availableGenres.length) break
        const genre = chooseGenre(availableGenres)
        const result = await searchTracks(`${genre} music official`, pages[genre] || '')
        pages[genre] = result.nextPageToken || null
        const tracks = result.tracks.filter(track => {
            if (track.available !== true || excluded.has(track.id)) return false
            if (options.onlySongs && !isRegularTrack(track)) return false
            excluded.add(track.id)
            return true
        })
        if (tracks.length) return {
            tracks, pages, genre,
            exhausted: preferences.every(item => pages[item.genre] === null)
        }
    }
    return { tracks: [], pages, genre: null,
        exhausted: preferences.every(item => pages[item.genre] === null) }
}
