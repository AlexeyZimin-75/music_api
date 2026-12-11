
import { defineStore } from 'pinia'

import { searchTracks } from '../services/youtube.service'

export const useSearchStore = defineStore('search', {

    state: () => ({
        query: '',
        tracks: [],
        loading: false,
        error: null,
        nextPageToken: null,
        hasSearched: false
    }),

    actions: {

        async search(query) {

            const value = query.trim()

            if (!value || this.loading) return

            this.query = value
            this.loading = true
            this.error = null
            this.tracks = []
            this.nextPageToken = null
            this.hasSearched = true

            try {

                const result = await searchTracks(value)

                this.tracks = result.tracks

                this.nextPageToken =
                    result.nextPageToken

            } catch (error) {

                this.error = error.message

            } finally {

                this.loading = false
            }
        },

        async loadMore() {

            if (
                !this.nextPageToken ||
                this.loading
            ) return

            this.loading = true
            this.error = null

            try {

                const result = await searchTracks(
                    this.query,
                    this.nextPageToken
                )

                const existingIds = new Set(
                    this.tracks.map(track => track.id)
                )

                const newTracks = result.tracks.filter(
                    track => !existingIds.has(track.id)
                )

                this.tracks.push(...newTracks)

                this.nextPageToken =
                    result.nextPageToken

            } catch (error) {

                this.error = error.message

            } finally {

                this.loading = false
            }
        },

        clearSearch() {

            if (this.loading) return

            this.query = ''
            this.tracks = []
            this.error = null
            this.nextPageToken = null
            this.hasSearched = false
        }
    }
})
