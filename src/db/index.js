
import { openDB } from 'idb'

const DB_NAME = 'pulse-music'
const DB_VERSION = 3

let dbPromise = null

export function getDB() {
    if (!dbPromise) {

        dbPromise = openDB(DB_NAME, DB_VERSION, {

            upgrade(db) {

                if (!db.objectStoreNames.contains('collection')) {
                    const store = db.createObjectStore('collection', {
                        keyPath: 'id'
                    })

                    store.createIndex('addedAt', 'addedAt')
                }

                if (!db.objectStoreNames.contains('playlists')) {
                    const store = db.createObjectStore('playlists', {
                        keyPath: 'id'
                    })

                    store.createIndex('createdAt', 'createdAt')
                }

                if (!db.objectStoreNames.contains('history')) {
                    const store = db.createObjectStore('history', {
                        keyPath: 'id'
                    })

                    store.createIndex('playedAt', 'playedAt')
                }

            }

        }).catch(error => {
            dbPromise = null
            throw error
        })
    }

    return dbPromise
}
