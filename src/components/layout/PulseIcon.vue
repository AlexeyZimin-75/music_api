<script setup>
defineProps({ name: { type: String, required: true }, size: { type: [Number, String], default: 22 } })
const paths = {
    home: 'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z',
    search: 'M21 21l-5.2-5.2M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z',
    wave: 'M2 12h3l3-7 4 14 4-14 3 7h3',
    heart: 'M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.4 1-1.1a5.5 5.5 0 0 0 0-7.8z',
    list: 'M3 6h13M3 11h13M3 16h8M17 20a3 3 0 1 1 0-6c1 0 2 .3 2 1V5l3-1',
    history: 'M3 12a9 9 0 1 1 2.7 6.4M3 5v7h7M12 7v5l3 2',
    settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM10 2h4l.6 3 2 .9 2.6-1.6 2.8 2.8-1.6 2.6.9 2L24 12l-2.7.6-.9 2 1.6 2.6-2.8 2.8-2.6-1.6-2 .9L14 22h-4l-.6-2.7-2-.9-2.6 1.6-2.8-2.8 1.6-2.6-.9-2L0 12l2.7-.6.9-2L2 6.8 4.8 4l2.6 1.6 2-.9z',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
    play: 'M8 5v14l12-7z', pause: 'M9 5v14M15 5v14',
    prev: 'M5 5v14M19 5 8 12l11 7z', next: 'M19 5v14M5 5l11 7-11 7z',
    volume: 'M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12',
    down: 'm6 9 6 6 6-6', up: 'm6 15 6-6 6 6',
    expand: 'M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5',
    music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3c1.7 0 3 1 3 3zM20 16a3 3 0 1 1-3-3c1.7 0 3 1 3 3z',
    external: 'M13 5h6v6M19 5l-9 9M19 13v6H5V5h6',
    plus: 'M12 5v14M5 12h14', close: 'm6 6 12 12M18 6 6 18',
    shuffle: 'M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 4-2 5-4m3-4c1-2 3-4 5-4h2m-4-4 4 4-4 4',
    check: 'm5 12 4 4L19 6', back: 'm15 6-6 6 6 6'
}
</script>
<template>
    <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
        <path :d="paths[name] || paths.music" :stroke-width="name === 'more' ? 3.5 : name === 'pause' ? 3 : 1.7" :fill="name === 'play' || name === 'prev' || name === 'next' ? 'currentColor' : 'none'" />
    </svg>
</template>
