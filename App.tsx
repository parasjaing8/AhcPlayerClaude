import React from 'react'
import {StatusBar} from 'react-native'
import {GestureHandlerRootView} from 'react-native-gesture-handler'
import {SafeAreaProvider} from 'react-native-safe-area-context'
import RootNavigator from '@/app/navigation/RootNavigator'

export default function App() {
  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <SafeAreaProvider>
        <StatusBar hidden />
        <RootNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
