export function parseDuration(value) {
    if (typeof value !== 'string') return null
    const match = value.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/)
    if (!match || !match.slice(1).some(part => part !== undefined)) return null
    const [, days, hours, minutes, seconds] = match
    return Number(days || 0) * 86400 + Number(hours || 0) * 3600 +
        Number(minutes || 0) * 60 + Number(seconds || 0)
}

export function isRegularTrack(track) {
    return Number.isFinite(track.duration) &&
        track.duration >= 60 && track.duration <= 600 && !track.isLive
}
