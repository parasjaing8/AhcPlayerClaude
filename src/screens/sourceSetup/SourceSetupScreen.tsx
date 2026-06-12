import React, {useCallback, useEffect, useRef, useState} from 'react'
import {
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableHighlight,
  View,
} from 'react-native'
import * as Keychain from 'react-native-keychain'
import type {StackNavigationProp} from '@react-navigation/stack'
import type {RootStackParamList} from '@/types/navigation'
import type {SourceType} from '@/types/source'
import {useSourceStore} from '@/store/sourceStore'
import {useScanStore} from '@/store/scanStore'
import {Colors} from '@/constants/colors'
import {Layout} from '@/constants/layout'
import {FontSize} from '@/constants/typography'
import {TVButton} from '@/components/common/TVButton'

type Props = {navigation: StackNavigationProp<RootStackParamList, 'SourceSetup'>}

type Step = 'type' | 'smb-form'

function FieldInput({
  label,
  value,
  onChange,
  placeholder,
  secure,
  keyboard,
  inputRef,
  nextRef,
  lastField,
  onSubmitLast,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  secure?: boolean
  keyboard?: 'default' | 'numeric' | 'url'
  inputRef?: React.RefObject<TextInput | null>
  nextRef?: React.RefObject<TextInput | null>
  lastField?: boolean
  onSubmitLast?: () => void
}) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={fieldStyles.wrapper}>
      <Text style={fieldStyles.label}>{label}</Text>
      <TextInput
        ref={inputRef}
        style={[fieldStyles.input, focused && fieldStyles.inputFocused]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        secureTextEntry={secure}
        keyboardType={keyboard ?? 'default'}
        returnKeyType={lastField ? 'done' : 'next'}
        onSubmitEditing={lastField ? onSubmitLast : () => nextRef?.current?.focus()}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  )
}

const fieldStyles = StyleSheet.create({
  wrapper: {marginBottom: 20},
  label: {color: Colors.textSecondary, fontSize: FontSize.small, marginBottom: 6, fontWeight: '500'},
  input: {
    backgroundColor: Colors.cardBg,
    color: Colors.textPrimary,
    fontSize: FontSize.body,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  inputFocused: {borderColor: Colors.focusBorder},
})

export default function SourceSetupScreen({navigation}: Props) {
  const [step, setStep] = useState<Step>('type')
  const {host, port, share, sourceName, sourceType, setConfig, markConfigured} = useSourceStore()
  const {startScan} = useScanStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)

  const hostRef = useRef<TextInput>(null)
  const shareRef = useRef<TextInput>(null)
  const portRef = useRef<TextInput>(null)
  const usernameRef = useRef<TextInput>(null)
  const passwordRef = useRef<TextInput>(null)

  useEffect(() => {
    if (step === 'smb-form') {
      setTimeout(() => hostRef.current?.focus(), 150)
    }
  }, [step])

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'smb-form') {
        setStep('type')
        return true
      }
      return false
    })
    return () => sub.remove()
  }, [step])

  const selectType = useCallback(
    (type: SourceType) => {
      setConfig({sourceType: type})
      if (type === 'smb') {
        setStep('smb-form')
      } else {
        markConfigured()
        navigation.replace('Main')
      }
    },
    [setConfig, markConfigured, navigation],
  )

  const handleSave = useCallback(async () => {
    if (!host.trim()) {
      hostRef.current?.focus()
      return
    }
    setSaving(true)
    try {
      if (username.trim()) {
        await Keychain.setGenericPassword(username.trim(), password, {
          service: 'ahcplayer.smb',
        })
      }
      markConfigured()
      navigation.replace('Main')
      // fire-and-forget — scan runs in background after navigation
      startScan(host.trim(), 1)
    } finally {
      setSaving(false)
    }
  }, [host, username, password, markConfigured, navigation])

  if (step === 'type') {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.heading}>Welcome to AHC Player</Text>
          <Text style={styles.subtitle}>Where is your media?</Text>
          <View style={styles.actions}>
            <TVButton
              label="AiHomeCloud / SMB"
              onPress={() => selectType('smb')}
              variant="primary"
              hasTVPreferredFocus
              style={styles.optionBtn}
            />
            <TVButton
              label="Local Storage"
              onPress={() => selectType('local')}
              variant="secondary"
              style={styles.optionBtn}
            />
            <TVButton
              label="USB Storage"
              onPress={() => selectType('usb')}
              variant="secondary"
              style={styles.optionBtn}
            />
          </View>
          <TVButton label="Skip for now" onPress={() => navigation.replace('Main')} variant="ghost" />
        </View>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.formScroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>SMB / AiHomeCloud Setup</Text>
        <Text style={styles.subtitle}>Enter your NAS details</Text>
        <FieldInput
          label="Host / IP Address"
          value={host}
          onChange={(v) => setConfig({host: v})}
          placeholder="192.168.0.100"
          keyboard="url"
          inputRef={hostRef}
          nextRef={shareRef}
        />
        <FieldInput
          label="Share Name"
          value={share}
          onChange={(v) => setConfig({share: v})}
          placeholder="media"
          inputRef={shareRef}
          nextRef={portRef}
        />
        <FieldInput
          label="Port"
          value={port}
          onChange={(v) => setConfig({port: v})}
          placeholder="445"
          keyboard="numeric"
          inputRef={portRef}
          nextRef={usernameRef}
        />
        <FieldInput
          label="Username"
          value={username}
          onChange={setUsername}
          placeholder="guest"
          inputRef={usernameRef}
          nextRef={passwordRef}
        />
        <FieldInput
          label="Password"
          value={password}
          onChange={setPassword}
          secure
          inputRef={passwordRef}
          nextRef={usernameRef}
          lastField
          onSubmitLast={handleSave}
        />
        <FieldInput
          label="Source Name (optional)"
          value={sourceName}
          onChange={(v) => setConfig({sourceName: v})}
          placeholder="AiHomeCloud"
        />
        <View style={styles.formActions}>
          <TVButton
            label={saving ? 'Saving…' : 'Save & Continue'}
            onPress={handleSave}
            variant="primary"
            hasTVPreferredFocus={false}
            style={styles.saveBtn}
          />
          <TVButton label="Back" onPress={() => setStep('type')} variant="ghost" />
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: Colors.primaryBg, justifyContent: 'center', alignItems: 'center'},
  content: {width: '100%', maxWidth: 640, paddingHorizontal: Layout.marginHorizontal},
  formScroll: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: Layout.marginHorizontal,
    paddingVertical: Layout.marginVertical,
  },
  heading: {color: Colors.textPrimary, fontSize: FontSize.headingLarge, fontWeight: '700', marginBottom: 8},
  subtitle: {color: Colors.textSecondary, fontSize: FontSize.sectionTitle, marginBottom: 40},
  actions: {width: '100%', gap: 16, marginBottom: 32},
  optionBtn: {width: '100%', justifyContent: 'flex-start', paddingHorizontal: 32, paddingVertical: 18},
  formActions: {flexDirection: 'row', gap: 16, marginTop: 8, alignItems: 'center'},
  saveBtn: {flex: 1},
})
