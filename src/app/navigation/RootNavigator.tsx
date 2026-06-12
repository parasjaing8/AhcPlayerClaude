import React from 'react'
import {NavigationContainer} from '@react-navigation/native'
import {createStackNavigator} from '@react-navigation/stack'
import type {RootStackParamList} from '@/types/navigation'

import HomeScreen from '@/screens/home/HomeScreen'
import MoviesScreen from '@/screens/movies/MoviesScreen'
import SeriesScreen from '@/screens/series/SeriesScreen'
import FamilyVideosScreen from '@/screens/familyVideos/FamilyVideosScreen'
import HistoryScreen from '@/screens/history/HistoryScreen'
import SearchScreen from '@/screens/search/SearchScreen'
import SettingsScreen from '@/screens/settings/SettingsScreen'
import SourceSetupScreen from '@/screens/sourceSetup/SourceSetupScreen'
import PlayerScreen from '@/screens/player/PlayerScreen'
import MovieDetailScreen from '@/screens/movies/MovieDetailScreen'
import SeriesDetailScreen from '@/screens/series/SeriesDetailScreen'

const Stack = createStackNavigator<RootStackParamList>()

export default function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: {backgroundColor: '#0B0B0F'},
          animation: 'slide_from_right',
        }}
        initialRouteName="SourceSetup">
        <Stack.Screen name="SourceSetup" component={SourceSetupScreen} />
        <Stack.Screen name="Main" component={HomeScreen} />
        <Stack.Screen name="Player" component={PlayerScreen} />
        <Stack.Screen name="MovieDetail" component={MovieDetailScreen} />
        <Stack.Screen name="SeriesDetail" component={SeriesDetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}
