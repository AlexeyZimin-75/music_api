
import { defineStore } from 'pinia'

export const usePlayerStore = defineStore('player', {

    state: () => ({

        currentTrack: null,
        queue: [],
        currentIndex: -1,

        isPlaying: false,
        currentTime: 0,
        duration: 0,
        volume: 70,

        requestId: 0,
        status: 'idle',
        error: null,

        mode: 'normal',
        queueSession: 0

    }),

    getters: {

        hasNext: state =>
            state.currentIndex >= 0 &&
            state.currentIndex < state.queue.length - 1,

        hasPrevious: state =>
            state.currentIndex > 0,

        upcomingTracks: state =>
            state.queue.slice(state.currentIndex + 1)

    },

    actions: {

        selectTrack(track, tracks = [track], mode = 'normal') {

            const uniqueTracks = [
                ...new Map(
                    tracks.map(item => [item.id, item])
                ).values()
            ]

            if (!uniqueTracks.some(item => item.id === track.id)) {
                uniqueTracks.unshift(track)
            }

            this.queue = uniqueTracks
            this.mode = mode
            this.queueSession++

            this.currentIndex = this.queue.findIndex(
                item => item.id === track.id
            )

            this.activateTrack(track)
        },

        activateTrack(track) {

            this.currentTrack = track
            this.currentTime = 0
            this.duration = 0
            this.isPlaying = false
            this.error = null
            this.status = 'loading'

            this.requestId++
        },

        appendTracks(tracks) {

            const existingIds = new Set(
                this.queue.map(track => track.id)
            )

            for (const track of tracks) {

                if (existingIds.has(track.id)) continue

                existingIds.add(track.id)

                this.queue.push(track)
            }
        },

        nextTrack() {

            if (!this.hasNext) return

            this.currentIndex++

            this.activateTrack(
                this.queue[this.currentIndex]
            )
        },

        previousTrack() {

            if (!this.hasPrevious) return

            this.currentIndex--

            this.activateTrack(
                this.queue[this.currentIndex]
            )
        },

        playFromQueue(index) {

            if (index < 0 || index >= this.queue.length) {
                return
            }

            this.currentIndex = index

            this.activateTrack(
                this.queue[index]
            )
        }

    }
})
