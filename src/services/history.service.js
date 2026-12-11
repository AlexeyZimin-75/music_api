
import { getDB } from '../db/index'

const STORE_NAME = 'history'
const MAX_HISTORY = 200
const RETENTION = 30 * 24 * 60 * 60 * 1000

export async function getHistory() {
    const db = await getDB()

    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)

    const entries = await store.getAll()

    const sorted = entries.sort(
        (a, b) => b.playedAt - a.playedAt
    )

    const now = Date.now()
    const result = []

    for (const entry of sorted) {
        if (
            now - entry.playedAt >= RETENTION ||
            result.length >= MAX_HISTORY
        ) {
            await store.delete(entry.id)
        } else {
            result.push(entry)
        }
    }

    await tx.done

    return result
}

export async function saveHistoryEntry(id) {
    const db = await getDB()

    await db.put(STORE_NAME, {
        id,
        playedAt: Date.now()
    })

    return getHistory()
}

export async function deleteHistoryEntry(id) {
    const db = await getDB()

    await db.delete(STORE_NAME, id)
}

export async function clearHistory() {
    const db = await getDB()

    await db.clear(STORE_NAME)
}
