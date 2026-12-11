import { defineStore } from 'pinia'
import { useCollectionStore } from './collection.store'
import { usePlayerStore } from './player.store'
import { useHistoryStore } from './history.store'
import { getGenrePreferences, fetchWaveBatch } from '../services/wave.service'

let pendingFill = null

export const useWaveStore = defineStore('wave', {
    state: () => ({
        selectedGenre: '', onlySongs: true, skipRecent: false,
        activeOptions: {}, excludedRecentIds: [],
        activePreferences: [], pageTokens: {}, currentGenre: null,
        loading: false, error: null, exhausted: false,
        session: null, runId: 0
    }),
    getters: {
        preferences() {
            return getGenrePreferences(useCollectionStore().entries)
        },
        active() {
            const player = usePlayerStore()
            return player.mode === 'wave' && player.queueSession === this.session
        }
    },
    actions: {
        async start() {
            if (this.loading) return
            const player = usePlayerStore()
            const preferences = this.selectedGenre
                ? [{ genre: this.selectedGenre, count: 1, weight: 1 }]
                : this.preferences
            if (!preferences.length) {
                this.error = 'Укажи жанры в коллекции или выбери жанр вручную'
                return
            }
            this.stop()
            const run = this.runId
            const previousSession = player.queueSession
            this.loading = true
            this.error = null
            this.exhausted = false
            this.activePreferences = preferences.map(item => ({ ...item }))
            this.pageTokens = {}
            this.currentGenre = null
            const history = useHistoryStore()
            const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
            this.activeOptions = { onlySongs: this.onlySongs }
            this.excludedRecentIds = this.skipRecent && history.enabled
                ? history.entries.filter(entry => entry.playedAt >= cutoff).map(entry => entry.id)
                : []
            try {
                const result = await fetchWaveBatch(this.activePreferences, {},
                    this.excludedRecentIds, this.activeOptions)
                if (run !== this.runId || previousSession !== player.queueSession) return
                if (!result.tracks.length) {
                    this.error = 'Не удалось найти подходящую музыку. Попробуй другой жанр или отключи фильтры.'
                    return
                }
                this.pageTokens = result.pages
                this.currentGenre = result.genre
                this.exhausted = result.exhausted
                player.selectTrack(result.tracks[0], result.tracks, 'wave')
                this.session = player.queueSession
            } catch (error) {
                if (run === this.runId) this.error = error.message
            } finally {
                if (run === this.runId) this.loading = false
            }
        },
        async ensureMore() {
            const player = usePlayerStore()
            if (!this.active || this.exhausted) return 0
            const run = this.runId
            const session = this.session
            if (pendingFill && pendingFill.run === run && pendingFill.session === session) {
                return pendingFill.promise
            }
            if (this.loading) return 0
            this.loading = true
            this.error = null
            const record = { run, session, promise: null }
            pendingFill = record
            record.promise = (async () => {
                try {
                    const result = await fetchWaveBatch(this.activePreferences, this.pageTokens,
                        [...this.excludedRecentIds, ...player.queue.map(track => track.id)],
                        this.activeOptions)
                    if (run !== this.runId || session !== player.queueSession || player.mode !== 'wave') return 0
                    this.pageTokens = result.pages
                    this.exhausted = result.exhausted
                    if (result.genre) this.currentGenre = result.genre
                    player.appendTracks(result.tracks)
                    if (!result.tracks.length && !result.exhausted) {
                        this.error = 'Новых песен пока нет. Попробуй загрузить ещё'
                    }
                    return result.tracks.length
                } catch (error) {
                    if (run === this.runId && this.active) this.error = error.message
                    return 0
                } finally {
                    if (run === this.runId) this.loading = false
                    if (pendingFill === record) pendingFill = null
                }
            })()
            return record.promise
        },
        stop() {
            const player = usePlayerStore()
            this.runId++
            this.session = null
            this.loading = false
            this.error = null
            if (player.mode === 'wave') player.mode = 'normal'
        }
    }
})
