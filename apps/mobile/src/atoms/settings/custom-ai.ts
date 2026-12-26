import { setRuntimeByokProviders } from "@follow/store/services/custom-ai"

import { createSettingAtom } from "./internal/helper"

export interface CustomAISettings {
  enabled: boolean
  baseURL: string
  apiKey: string
  model: string
}

export const createDefaultCustomAISettings = (): CustomAISettings => ({
  enabled: false,
  baseURL: "https://api.openai.com/v1",
  apiKey: "",
  model: "gpt-4o-mini",
})

export const {
  useSettingKey: useCustomAISettingKey,
  setSetting: setCustomAISetting,
  getSettings: getCustomAISettings,
} = createSettingAtom("custom-ai", createDefaultCustomAISettings)

/**
 * The shared AI service reads BYOK providers from web storage on desktop. React Native has none, so
 * the app hands its own persisted configuration to the service: once at startup, and after saving.
 */
export function syncCustomAIProviders(settings: CustomAISettings = getCustomAISettings()) {
  const apiKey = settings.apiKey.trim()
  if (!settings.enabled || !apiKey) {
    setRuntimeByokProviders(null)
    return
  }
  setRuntimeByokProviders([
    {
      provider: "openai_compatible",
      baseURL: settings.baseURL.trim() || undefined,
      apiKey,
      model: settings.model.trim() || undefined,
    },
  ])
}
