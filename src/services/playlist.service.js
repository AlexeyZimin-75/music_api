
import { getDB } from '../db/index'

const STORE_NAME = 'playlists'

export async function getPlaylists() {

    const db = await getDB()

    return db.getAll(STORE_NAME)

}

export async function savePlaylist(playlist) {

    const db = await getDB()

    return db.put(STORE_NAME, {

        id: playlist.id,

        name: playlist.name,

        trackIds: [...playlist.trackIds],

        createdAt: playlist.createdAt,

        updatedAt: playlist.updatedAt

    })

}

export async function deletePlaylist(id) {

    const db = await getDB()

    return db.delete(STORE_NAME, id)

}
