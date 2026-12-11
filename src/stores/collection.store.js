
import { defineStore } from 'pinia'

import {
    getCollection,
    saveFavorite,
    removeFavorite,
    clearCollection
} from '../services/collection.service'

export const useCollectionStore = defineStore('collection', {

    state: () => ({

        entries: [],

        ready: false,

        busy: false,

        error: null

    }),

    getters: {

        count: state => state.entries.length,

        ids: state => state.entries.map(
            entry => entry.id
        ),

        isFavorite: state => id =>
            state.entries.some(
                entry => entry.id === id
            ),

        getGenre: state => id =>
            state.entries.find(
                entry => entry.id === id
            )?.genre || ''

    },

    actions: {

        async initialize() {

            this.error = null

            try {

                this.entries = await getCollection()

                this.entries.sort(
                    (a, b) => b.addedAt - a.addedAt
                )

                this.ready = true

            } catch (error) {

                this.error =
                    'Не удалось загрузить коллекцию: ' +
                    error.message

            }

        },

        async toggleFavorite(track) {

            if (!this.ready || this.busy) return

            this.busy = true

            this.error = null

            try {

                if (this.isFavorite(track.id)) {

                    await removeFavorite(track.id)

                    this.entries = this.entries.filter(
                        entry => entry.id !== track.id
                    )

                } else {

                    const entry = {

                        id: track.id,

                        source: track.source || 'youtube',

                        genre: '',

                        addedAt: Date.now()

                    }

                    await saveFavorite(entry)

                    this.entries.unshift(entry)

                }

            } catch (error) {

                this.error = error.message

            } finally {

                this.busy = false

            }

        },

        async setGenre(id, genre) {

            if (!this.ready || this.busy) return

            const index = this.entries.findIndex(
                entry => entry.id === id
            )

            if (index === -1) return

            this.busy = true

            this.error = null

            try {

                const updated = {

                    ...this.entries[index],

                    genre

                }

                await saveFavorite(updated)

                this.entries[index] = updated

            } catch (error) {

                this.error = error.message

            } finally {

                this.busy = false

            }

        },

        async clearAll() {

            if (!this.ready || this.busy) return

            this.busy = true

            this.error = null

            try {

                await clearCollection()

                this.entries = []

            } catch (error) {

                this.error = error.message

            } finally {

                this.busy = false

            }

        }

    }

})
