
let apiPromise = null

export function loadYouTubeAPI() {

    if (window.YT?.Player) {
        return Promise.resolve(window.YT)
    }

    if (apiPromise) {
        return apiPromise
    }

    apiPromise = new Promise((resolve, reject) => {

        const script = document.createElement('script')

        script.src = 'https://www.youtube.com/iframe_api'
        script.async = true

        const timeout = setTimeout(() => {
            script.remove()

            reject(
                new Error('YouTube API не загрузился')
            )
        }, 15000)

        window.onYouTubeIframeAPIReady = () => {
            clearTimeout(timeout)
            resolve(window.YT)
        }

        script.onerror = () => {
            clearTimeout(timeout)
            script.remove()

            reject(
                new Error('Ошибка загрузки YouTube API')
            )
        }

        document.head.appendChild(script)

    }).catch(error => {
        apiPromise = null
        throw error
    })

    return apiPromise
}
