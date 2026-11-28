"use client"

import { useSyncExternalStore } from "react"

import {
  ACCENT_EVENT,
  ACCENT_STORAGE_KEY,
  DEFAULT_ACCENT_ID,
  getAccent,
  isAccentId,
} from "@/lib/accent"

function syncFromStorage() {
  try {
    const stored = localStorage.getItem(ACCENT_STORAGE_KEY)
    if (!isAccentId(stored)) {
      return
    }
    const accent = getAccent(stored)
    document.documentElement.setAttribute("data-accent", accent.id)
    document.documentElement.setAttribute("data-accent-kind", accent.kind)
  } catch {
    // Storage blocked: rely on the current DOM attribute.
  }
}

function subscribe(onStoreChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === ACCENT_STORAGE_KEY) {
      syncFromStorage()
      onStoreChange()
    }
  }

  window.addEventListener(ACCENT_EVENT, onStoreChange)
  window.addEventListener("storage", onStorage)

  return () => {
    window.removeEventListener(ACCENT_EVENT, onStoreChange)
    window.removeEventListener("storage", onStorage)
  }
}

function getSnapshot() {
  const id = document.documentElement.getAttribute("data-accent")
  return isAccentId(id) ? id : DEFAULT_ACCENT_ID
}

function getServerSnapshot() {
  return DEFAULT_ACCENT_ID
}

function useAccent() {
  const id = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return getAccent(id)
}

export { useAccent }
