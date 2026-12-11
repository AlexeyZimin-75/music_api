<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import PulseIcon from './PulseIcon.vue'

const props = defineProps({
    modelValue: { type: String, default: '' },
    options: { type: Array, required: true },
    label: { type: String, required: true },
    placeholder: { type: String, default: 'Выбрать' },
    id: { type: String, default: '' },
    disabled: Boolean,
    action: Boolean,
    compact: Boolean
})
const emit = defineEmits(['update:modelValue', 'select'])
const uid = useId()
const menuId = `pulse-menu-${uid}`
const trigger = ref(null)
const menu = ref(null)
const opened = ref(false)
const activeIndex = ref(-1)
const menuStyle = ref({})
const selected = computed(() => props.options.find(option => option.value === props.modelValue))
const caption = computed(() => props.action ? props.placeholder : (selected.value?.label || props.placeholder))
const enabledIndices = computed(() => props.options.flatMap((option, index) => option.disabled ? [] : [index]))

function positionMenu() {
    if (!trigger.value?.getClientRects().length) { close(); return }
    const rect = trigger.value.getBoundingClientRect()
    const margin = 12
    const gap = 7
    const vw = document.documentElement.clientWidth
    const vh = window.innerHeight
    const width = Math.min(vw - margin * 2, Math.max(rect.width, props.compact ? 230 : 260))
    const below = Math.max(0, vh - rect.bottom - margin - gap)
    const above = Math.max(0, rect.top - margin - gap)
    const desired = Math.min(340, props.options.length * 45 + 12)
    const up = below < desired && above > below
    const maxHeight = Math.min(340, up ? above : below)
    const left = Math.max(margin, Math.min(props.compact ? rect.right - width : rect.left, vw - width - margin))
    if (maxHeight < 120) {
        menuStyle.value = { left: `${left}px`, top: `${margin}px`, width: `${width}px`, maxHeight: `${Math.min(340, vh - 2 * margin)}px` }
    } else {
        menuStyle.value = { left: `${left}px`, width: `${width}px`, maxHeight: `${maxHeight}px`, ...(up ? { bottom: `${vh - rect.top + gap}px` } : { top: `${rect.bottom + gap}px` }) }
    }
}
function onOutside(event) {
    if (!trigger.value?.contains(event.target) && !menu.value?.contains(event.target)) close()
}
function onScroll(event) {
    if (event.target === menu.value || menu.value?.contains(event.target)) return
    close()
}
function onResize() { if (opened.value) positionMenu() }
function addListeners() {
    document.addEventListener('pointerdown', onOutside, true)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
}
function removeListeners() {
    document.removeEventListener('pointerdown', onOutside, true)
    window.removeEventListener('scroll', onScroll, true)
    window.removeEventListener('resize', onResize)
}
function focusOption(index) {
    activeIndex.value = index
    nextTick(() => {
        if (!opened.value || activeIndex.value !== index) return
        const option = menu.value?.querySelector(`[data-index="${index}"]`)
        if (option) {
            option.focus({ preventScroll: true })
            // Scroll only the popup, not the underlying page.
            const item = option.getBoundingClientRect()
            const box = menu.value.getBoundingClientRect()
            if (item.top < box.top) menu.value.scrollTop -= box.top - item.top + 6
            if (item.bottom > box.bottom) menu.value.scrollTop += item.bottom - box.bottom + 6
        } else menu.value?.focus({ preventScroll: true })
    })
}
function open(last = false) {
    if (props.disabled || opened.value) return
    positionMenu()
    opened.value = true
    addListeners()
    const selectedIndex = props.action ? -1 : props.options.findIndex(option => option.value === props.modelValue && !option.disabled)
    focusOption(selectedIndex >= 0 ? selectedIndex : (last ? enabledIndices.value.at(-1) : enabledIndices.value[0]) ?? -1)
}
function close(restoreFocus = false) {
    if (!opened.value) return
    opened.value = false
    removeListeners()
    if (restoreFocus) trigger.value?.focus({ preventScroll: true })
}
function choose(option) {
    if (props.disabled || option.disabled) return
    close(true)
    if (!props.action) emit('update:modelValue', option.value)
    emit('select', option.value)
}
function move(step) {
    const indices = enabledIndices.value
    if (!indices.length) return
    const current = indices.indexOf(activeIndex.value)
    focusOption(indices[(current < 0 ? (step > 0 ? 0 : indices.length - 1) : (current + step + indices.length) % indices.length)])
}
function onTriggerKey(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        if (opened.value) move(event.key === 'ArrowDown' ? 1 : -1)
        else open(event.key === 'ArrowUp')
    } else if (event.key === 'Escape') close(true)
}
function onMenuKey(event) {
    if (event.key === 'Escape') { event.preventDefault(); close(true) }
    else if (event.key === 'Tab') close(true)
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault(); move(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault()
        focusOption((event.key === 'Home' ? enabledIndices.value[0] : enabledIndices.value.at(-1)) ?? -1)
    } else if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1 && event.key !== ' ') {
        const indices = enabledIndices.value
        const start = indices.indexOf(activeIndex.value) + 1
        const ordered = [...indices.slice(start), ...indices.slice(0, start)]
        const found = ordered.find(index => props.options[index].label.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()))
        if (found !== undefined) { event.preventDefault(); focusOption(found) }
    }
}
watch(() => props.disabled, value => { if (value) close() })
onBeforeUnmount(removeListeners)
</script>

<template>
    <div class="pulse-select" :class="{ 'pulse-select-compact': compact }">
        <button :id="id || undefined" ref="trigger" type="button" class="pulse-select-trigger" :class="{ 'is-open': opened }" :disabled="disabled" :aria-label="`${label}: ${caption}`" :aria-expanded="opened" :aria-haspopup="action ? 'menu' : 'listbox'" :aria-controls="opened ? menuId : undefined" @click="opened ? close(true) : open()" @keydown="onTriggerKey">
            <PulseIcon v-if="action" name="plus" :size="17" />
            <span>{{ caption }}</span>
            <PulseIcon name="down" :size="16" class="pulse-select-chevron" />
        </button>
        <Teleport to="body">
            <div v-if="opened" :id="menuId" ref="menu" class="pulse-select-menu" :style="menuStyle" :role="action ? 'menu' : 'listbox'" :aria-label="label" tabindex="-1" @keydown="onMenuKey">
                <button v-for="(option, index) in options" :key="option.value" type="button" class="pulse-select-option" :class="{ 'is-selected': !action && option.value === modelValue }" :role="action ? 'menuitem' : 'option'" :aria-selected="action ? undefined : option.value === modelValue" :disabled="option.disabled" :tabindex="activeIndex === index ? 0 : -1" :data-index="index" @focus="activeIndex = index" @click="choose(option)">
                    <span>{{ option.label }}</span>
                    <PulseIcon v-if="(!action && option.value === modelValue) || option.checked" name="check" :size="17" class="pulse-option-check" />
                </button>
            </div>
        </Teleport>
    </div>
</template>
