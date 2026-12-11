<script setup>
import { computed } from 'vue'
import { usePlaylistStore } from '../../stores/playlist.store'
import PulseSelect from '../layout/PulseSelect.vue'
import PulseIcon from '../layout/PulseIcon.vue'

const props = defineProps({ track: { type: Object, required: true } })
const playlists = usePlaylistStore()
const options = computed(() => playlists.playlists.map(playlist => {
    const contains = playlists.containsTrack(playlist.id, props.track.id)
    return { value: playlist.id, label: playlist.name, disabled: contains, checked: contains }
}))
async function addToPlaylist(id) {
    await playlists.addTrack(id, props.track)
}
</script>

<template>
    <div class="playlist-picker">
        <PulseSelect v-if="playlists.count" :options="options" label="Добавить в плейлист" placeholder="Плейлист" compact action :disabled="!playlists.ready || playlists.busy" @select="addToPlaylist" />
        <RouterLink v-else to="/playlists" class="icon-button create-playlist-link" title="Создать плейлист" aria-label="Создать плейлист"><PulseIcon name="plus" :size="21" /></RouterLink>
    </div>
</template>
