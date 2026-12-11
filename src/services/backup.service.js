import { getDB } from '../db/index'
import { genres } from '../data/genres'

const FORMAT = 'pulse-music-backup'
const VERSION = 1
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const validVideoId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id)
const validPlaylistId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id)
const validTimestamp = value => Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000

function invalid(message) { throw new Error(`Некорректная копия: ${message}`) }

export function validateBackup(data) {
    if (!isRecord(data) || data.format !== FORMAT || data.version !== VERSION) invalid('неподдерживаемый формат или версия')
    if (!Array.isArray(data.collection) || !Array.isArray(data.playlists)) invalid('нет коллекции или плейлистов')
    if (data.collection.length > 100000 || data.playlists.length > 10000) invalid('слишком много записей')
    const collection = new Map()
    for (const entry of data.collection) {
        if (!isRecord(entry) || !validVideoId(entry.id) || entry.source !== 'youtube' || !validTimestamp(entry.addedAt)) invalid('неверная запись коллекции')
        if (typeof entry.genre !== 'string' || (entry.genre !== '' && !genres.includes(entry.genre))) invalid('неизвестная жанровая метка')
        if (!collection.has(entry.id)) collection.set(entry.id, { id: entry.id, source: 'youtube', genre: entry.genre, addedAt: entry.addedAt })
    }
    const playlists = new Map()
    for (const entry of data.playlists) {
        if (!isRecord(entry) || !validPlaylistId(entry.id) || typeof entry.name !== 'string' || !entry.name.trim() || entry.name.trim().length > 60 || !validTimestamp(entry.createdAt) || !validTimestamp(entry.updatedAt) || !Array.isArray(entry.trackIds)) invalid('неверная запись плейлиста')
        if (entry.trackIds.length > 100000 || !entry.trackIds.every(validVideoId)) invalid('неверные ID композиций')
        if (playlists.has(entry.id)) invalid('повторяющийся ID плейлиста')
        playlists.set(entry.id, { id: entry.id, name: entry.name.trim(), trackIds: [...new Set(entry.trackIds)], createdAt: entry.createdAt, updatedAt: entry.updatedAt })
    }
    return { collection: [...collection.values()], playlists: [...playlists.values()] }
}

export async function exportBackup() {
    const db = await getDB()
    const tx = db.transaction(['collection', 'playlists'], 'readonly')
    const [collection, playlists] = await Promise.all([
        tx.objectStore('collection').getAll(), tx.objectStore('playlists').getAll()
    ])
    await tx.done
    const data = { format: FORMAT, version: VERSION, exportedAt: new Date().toISOString(), collection, playlists }
    return { ...data, ...validateBackup(data) }
}

// Существующие данные не удаляются, совпадающие плейлисты объединяются.
export async function importBackup(data) {
    const backup = validateBackup(data)
    const db = await getDB()
    const tx = db.transaction(['collection', 'playlists'], 'readwrite')
    const favorites = tx.objectStore('collection')
    const lists = tx.objectStore('playlists')
    const stats = { favorites: 0, playlists: 0, merged: 0 }
    try {
        for (const entry of backup.collection) {
            const previous = await favorites.get(entry.id)
            if (!previous) { await favorites.add(entry); stats.favorites++ }
            else if (!previous.genre && entry.genre) await favorites.put({ ...previous, genre: entry.genre })
        }
        for (const entry of backup.playlists) {
            const previous = await lists.get(entry.id)
            if (!previous) { await lists.add(entry); stats.playlists++ }
            else {
                const trackIds = [...new Set([...previous.trackIds, ...entry.trackIds])]
                if (trackIds.length !== previous.trackIds.length) {
                    await lists.put({ ...previous, trackIds, updatedAt: Date.now() })
                    stats.merged++
                }
            }
        }
        await tx.done
        return stats
    } catch (error) {
        try { tx.abort() } catch { /* transaction already ended */ }
        await tx.done.catch(() => {})
        throw error
    }
}
