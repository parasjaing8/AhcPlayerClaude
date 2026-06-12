import React, {useEffect, useState} from 'react'
import {StatusBar, View} from 'react-native'
import {GestureHandlerRootView} from 'react-native-gesture-handler'
import {SafeAreaProvider} from 'react-native-safe-area-context'
import RootNavigator from '@/app/navigation/RootNavigator'
import {initDb} from '@/db/database'

export default function App() {
  const [dbReady, setDbReady] = useState(false)

  useEffect(() => {
    initDb()
      .then(() => setDbReady(true))
      .catch(e => {
        console.error('DB init failed:', e)
        setDbReady(true) // still render app so user sees something
      })
  }, [])

  if (!dbReady) return <View style={{flex: 1, backgroundColor: '#0B0B0F'}} />

  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <SafeAreaProvider>
        <StatusBar hidden />
        <RootNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
