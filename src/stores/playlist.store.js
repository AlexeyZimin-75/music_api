
import { defineStore } from 'pinia'

import {
    getPlaylists,
    savePlaylist,
    deletePlaylist
} from '../services/playlist.service'

export const usePlaylistStore = defineStore('playlists', {

    state: () => ({

        playlists: [],

        ready: false,

        busy: false,

        error: null

    }),

    getters: {

        count: state => state.playlists.length,

        getById: state => id =>

            state.playlists.find(
                playlist => playlist.id === id
            ),

        containsTrack: state => (playlistId, trackId) =>

            state.playlists.find(
                playlist => playlist.id === playlistId
            )?.trackIds.includes(trackId) || false

    },

    actions: {

        async initialize() {

            this.error = null

            try {

                this.playlists = await getPlaylists()

                this.playlists.sort(
                    (a, b) => b.createdAt - a.createdAt
                )

                this.ready = true

            } catch (error) {

                this.error =
                    'Не удалось загрузить плейлисты: ' +
                    error.message

            }

        },


        // Общая обработка операций записи

        async mutate(operation) {

            if (!this.ready || this.busy) return null

            this.busy = true

            this.error = null

            try {

                return await operation()

            } catch (error) {

                this.error = error.message

                return null

            } finally {

                this.busy = false

            }

        },


        // Создание плейлиста

        async createPlaylist(name) {

            const value = name.trim()

            if (!value || value.length > 60) return null

            return this.mutate(async () => {

                const playlist = {

                    id: crypto.randomUUID(),

                    name: value,

                    trackIds: [],

                    createdAt: Date.now(),

                    updatedAt: Date.now()

                }

                await savePlaylist(playlist)

                this.playlists.unshift(playlist)

                return playlist.id

            })

        },


        // Обновление плейлиста

        async updatePlaylist(id, changes) {

            const playlist = this.getById(id)

            if (!playlist) return null

            return this.mutate(async () => {

                const updated = {

                    ...playlist,

                    ...changes,

                    updatedAt: Date.now()

                }

                await savePlaylist(updated)

                const index = this.playlists.findIndex(
                    item => item.id === id
                )

                this.playlists[index] = updated

                return true

            })

        },


        // Переименование

        async renamePlaylist(id, name) {

            const value = name.trim()

            if (!value || value.length > 60) return null

            return this.updatePlaylist(id, {
                name: value
            })

        },


        // Добавление композиции

        async addTrack(playlistId, track) {

            const playlist = this.getById(playlistId)

            if (!playlist || !track?.id) return null

            if (this.containsTrack(playlistId, track.id)) {

                return true

            }

            return this.updatePlaylist(playlistId, {

                trackIds: [
                    ...playlist.trackIds,
                    track.id
                ]

            })

        },


        // Удаление композиции

        async removeTrack(playlistId, trackId) {

            const playlist = this.getById(playlistId)

            if (!playlist) return null

            return this.updatePlaylist(playlistId, {

                trackIds: playlist.trackIds.filter(
                    id => id !== trackId
                )

            })

        },


        // Удаление плейлиста

        async removePlaylist(id) {

            return this.mutate(async () => {

                await deletePlaylist(id)

                this.playlists = this.playlists.filter(
                    playlist => playlist.id !== id
                )

                return true

            })

        }

    }

})
