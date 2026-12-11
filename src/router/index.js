import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import SearchView from '../views/SearchView.vue'
import CollectionView from '../views/CollectionView.vue'
import PlaylistsView from '../views/PlaylistsView.vue'
import WaveView from '../views/WaveView.vue'
import HistoryView from '../views/HistoryView.vue'
import SettingsView from '../views/SettingsView.vue'

const routes = [
    { path: '/', name: 'home', component: HomeView },
    { path: '/search', name: 'search', component: SearchView },
    { path: '/collection', name: 'collection', component: CollectionView },
    { path: '/playlists', name: 'playlists', component: PlaylistsView },
    { path: '/wave', name: 'wave', component: WaveView },
    { path: '/history', name: 'history', component: HistoryView },
    { path: '/settings', name: 'settings', component: SettingsView }
]
export default createRouter({ history: createWebHashHistory(), routes })
