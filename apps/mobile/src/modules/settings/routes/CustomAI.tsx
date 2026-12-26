import { useTranslation } from "react-i18next"
import { TextInput, View } from "react-native"

import {
  getCustomAISettings,
  setCustomAISetting,
  syncCustomAIProviders,
  useCustomAISettingKey,
} from "@/src/atoms/settings/custom-ai"
import {
  NavigationBlurEffectHeaderView,
  SafeNavigationScrollView,
} from "@/src/components/layouts/views/SafeNavigationScrollView"
import {
  GroupedInsetListBaseCell,
  GroupedInsetListCard,
  GroupedInsetListCell,
  GroupedInsetListSectionHeader,
} from "@/src/components/ui/grouped/GroupedList"
import { Switch } from "@/src/components/ui/switch/Switch"
import { Text } from "@/src/components/ui/typography/Text"
import { toast } from "@/src/lib/toast"

const inputClassName = "mt-2 w-full rounded-xl bg-tertiary-system-fill px-3 py-2 text-[15px] text-label"

export const CustomAIScreen = () => {
  const { t } = useTranslation("settings")

  const enabled = useCustomAISettingKey("enabled")
  const baseURL = useCustomAISettingKey("baseURL")
  const apiKey = useCustomAISettingKey("apiKey")
  const model = useCustomAISettingKey("model")

  const handleSave = () => {
    syncCustomAIProviders(getCustomAISettings())
    toast.success(t("custom_ai.saved"))
  }

  return (
    <SafeNavigationScrollView
      Header={<NavigationBlurEffectHeaderView title={t("titles.custom_ai")} />}
      className="bg-system-grouped-background"
      contentViewClassName="pt-6"
    >
      <GroupedInsetListSectionHeader label={t("custom_ai.section.provider")} />
      <GroupedInsetListCard>
        <GroupedInsetListBaseCell className="flex-row items-center justify-between">
          <View className="flex-1 pr-4">
            <Text className="text-[15px] text-label">{t("custom_ai.enabled.label")}</Text>
            <Text className="mt-1 text-xs text-tertiary-label">
              {t("custom_ai.enabled.description")}
            </Text>
          </View>
          <Switch
            value={enabled}
            onValueChange={(value) => {
              setCustomAISetting("enabled", value)
            }}
          />
        </GroupedInsetListBaseCell>

        <GroupedInsetListBaseCell className="flex-col items-start">
          <Text className="text-[15px] text-label">{t("custom_ai.base_url.label")}</Text>
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            className={inputClassName}
            placeholder={t("custom_ai.base_url.placeholder")}
            placeholderTextColor="#8E8E93"
            value={baseURL}
            onChangeText={(value) => {
              setCustomAISetting("baseURL", value)
            }}
          />
          <Text className="mt-1 text-xs text-tertiary-label">
            {t("custom_ai.base_url.description")}
          </Text>
        </GroupedInsetListBaseCell>

        <GroupedInsetListBaseCell className="flex-col items-start">
          <Text className="text-[15px] text-label">{t("custom_ai.api_key.label")}</Text>
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            className={inputClassName}
            placeholder={t("custom_ai.api_key.placeholder")}
            placeholderTextColor="#8E8E93"
            secureTextEntry
            value={apiKey}
            onChangeText={(value) => {
              setCustomAISetting("apiKey", value)
            }}
          />
          <Text className="mt-1 text-xs text-tertiary-label">
            {t("custom_ai.api_key.description")}
          </Text>
        </GroupedInsetListBaseCell>

        <GroupedInsetListBaseCell className="flex-col items-start">
          <Text className="text-[15px] text-label">{t("custom_ai.model.label")}</Text>
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            className={inputClassName}
            placeholder={t("custom_ai.model.placeholder")}
            placeholderTextColor="#8E8E93"
            value={model}
            onChangeText={(value) => {
              setCustomAISetting("model", value)
            }}
          />
          <Text className="mt-1 text-xs text-tertiary-label">{t("custom_ai.model.description")}</Text>
        </GroupedInsetListBaseCell>
      </GroupedInsetListCard>

      <GroupedInsetListSectionHeader label={t("custom_ai.section.actions")} />
      <GroupedInsetListCard>
        <GroupedInsetListCell label={t("custom_ai.save")} onPress={handleSave} />
      </GroupedInsetListCard>

      <Text className="mt-4 px-6 text-xs text-tertiary-label">{t("custom_ai.footnote")}</Text>
    </SafeNavigationScrollView>
  )
}
