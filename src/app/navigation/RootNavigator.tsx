import React from 'react'
import {MMKV} from 'react-native-mmkv'
import {NavigationContainer} from '@react-navigation/native'
import {createStackNavigator} from '@react-navigation/stack'
import type {RootStackParamList} from '@/types/navigation'

import SourceSetupScreen from '@/screens/sourceSetup/SourceSetupScreen'
import MainScreen from '@/screens/main/MainScreen'
import PlayerScreen from '@/screens/player/PlayerScreen'
import MovieDetailScreen from '@/screens/movies/MovieDetailScreen'
import SeriesDetailScreen from '@/screens/series/SeriesDetailScreen'
import FamilyFolderScreen from '@/screens/familyVideos/FamilyFolderScreen'

const Stack = createStackNavigator<RootStackParamList>()
const _storage = new MMKV({id: 'source-store'})

export default function RootNavigator() {
  const isConfigured = _storage.getBoolean('configured') ?? false
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: {backgroundColor: '#0B0B0F'},
          animation: 'fade',
        }}
        initialRouteName={isConfigured ? 'Main' : 'SourceSetup'}>
        <Stack.Screen name="SourceSetup" component={SourceSetupScreen} />
        <Stack.Screen name="Main" component={MainScreen} />
        <Stack.Screen name="Player" component={PlayerScreen} />
        <Stack.Screen name="MovieDetail" component={MovieDetailScreen} />
        <Stack.Screen name="SeriesDetail" component={SeriesDetailScreen} />
        <Stack.Screen name="FamilyFolder" component={FamilyFolderScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}
