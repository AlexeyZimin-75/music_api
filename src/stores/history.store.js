
import { defineStore } from 'pinia'

import {
    getHistory,
    saveHistoryEntry,
    deleteHistoryEntry,
    clearHistory
} from '../services/history.service'

const SETTINGS_KEY = 'pulse-history-enabled'

let pending = Promise.resolve()

export const useHistoryStore = defineStore('history', {

    state: () => ({

        entries: [],

        enabled: false,

        ready: false,

        error: null

    }),

    getters: {

        count: state => state.entries.length,

        ids: state => state.entries.map(
            entry => entry.id
        )

    },

    actions: {

        async initialize() {
            try {
                this.enabled =
                    localStorage.getItem(SETTINGS_KEY) === 'true'

                this.entries = await getHistory()

                this.ready = true

            } catch (error) {
                this.error = error.message
            }
        },

        setEnabled(value) {
            try {
                localStorage.setItem(
                    SETTINGS_KEY,
                    String(value)
                )

                this.enabled = value
                this.error = null

            } catch (error) {
                this.error = error.message
            }
        },

        enqueue(operation) {

            pending = pending.then(async () => {
                try {
                    this.error = null

                    await operation()

                } catch (error) {
                    this.error = error.message
                }
            })

            return pending
        },

        async recordTrack(id) {
            if (!this.ready || !this.enabled || !id) {
                return
            }

            return this.enqueue(async () => {

                if (!this.enabled) return

                this.entries = await saveHistoryEntry(id)

            })
        },

        async refresh() {
            return this.enqueue(async () => {
                this.entries = await getHistory()
            })
        },

        async removeTrack(id) {
            return this.enqueue(async () => {

                await deleteHistoryEntry(id)

                this.entries = this.entries.filter(
                    entry => entry.id !== id
                )

            })
        },

        async clearAll() {
            return this.enqueue(async () => {

                await clearHistory()

                this.entries = []

            })
        }

    }

})
