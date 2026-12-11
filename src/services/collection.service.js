
import { getDB } from '../db/index'

const STORE_NAME = 'collection'

export async function getCollection() {

    const db = await getDB()

    return db.getAll(STORE_NAME)

}

export async function saveFavorite(entry) {

    const db = await getDB()

    return db.put(STORE_NAME, {

        id: entry.id,

        source: entry.source,

        genre: entry.genre,

        addedAt: entry.addedAt

    })

}

export async function removeFavorite(id) {

    const db = await getDB()

    return db.delete(STORE_NAME, id)

}

export async function clearCollection() {

    const db = await getDB()

    return db.clear(STORE_NAME)

}
