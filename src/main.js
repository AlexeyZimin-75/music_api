import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { useCollectionStore } from './stores/collection.store'
import { usePlaylistStore } from './stores/playlist.store'
import { useHistoryStore } from './stores/history.store'
import { initializePreferences } from './services/settings.service'
import './assets/styles/main.css'

async function bootstrap() {
    const app = createApp(App)
    const pinia = createPinia()
    app.use(pinia)
    app.use(router)
    initializePreferences(pinia)
    const collection = useCollectionStore(pinia)
    const playlists = usePlaylistStore(pinia)
    const history = useHistoryStore(pinia)
    await Promise.all([collection.initialize(), playlists.initialize(), history.initialize()])
    app.mount('#app')
}
bootstrap()
